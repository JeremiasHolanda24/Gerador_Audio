/// <reference lib="webworker" />

import { AudioExportFormat, ExportMode, SynthParams } from "../types/solaris";
import {
  encodePcmToFlacArrayBuffer,
  encodePcmToWavArrayBuffer,
  optimizeRawAudio,
  quantizeFloatToPcm16,
} from "./audioEncodingCore";
import { encodePcmToMp3ArrayBuffer } from "./mp3Encoding";
import { renderPureJsPcmMix } from "./pureJsTrackRenderer";

export type WorkerEncodeTask =
  | "ping"
  | "mp3"
  | "flac"
  | "wav"
  | "optimize-float"
  | "flac-from-float"
  | "render-pcm"
  | "render-and-encode";

export interface AudioExportWorkerRequest {
  id: number;
  task: WorkerEncodeTask;
  leftBuffer: ArrayBuffer;
  rightBuffer: ArrayBuffer;
  sampleRate: number;
  exportMode: ExportMode;
  exportFormat?: AudioExportFormat;
  synthParams?: SynthParams;
  targetDurationSeconds?: number;
  omitFloatBuffers?: boolean;
}

export type AudioExportWorkerResponse =
  | {
      id: number;
      ok: true;
      task: WorkerEncodeTask;
      frameCount: number;
      sampleRate: number;
      actualDurationSeconds?: number;
      encodedBuffer?: ArrayBuffer;
      leftFloatBuffer?: ArrayBuffer;
      rightFloatBuffer?: ArrayBuffer;
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (ev: MessageEvent<AudioExportWorkerRequest>) => {
  const {
    id,
    task,
    leftBuffer,
    rightBuffer,
    sampleRate,
    exportMode,
    exportFormat,
    synthParams,
    targetDurationSeconds,
    omitFloatBuffers,
  } = ev.data;

  try {
    if (task === "ping") {
      const response: AudioExportWorkerResponse = {
        id,
        ok: true,
        task: "ping",
        frameCount: 0,
        sampleRate,
      };
      ctx.postMessage(response);
      return;
    }

    if (task === "render-pcm") {
      if (!synthParams) {
        throw new Error("Parâmetros de síntese ausentes");
      }
      const rendered = renderPureJsPcmMix(
        synthParams,
        targetDurationSeconds ?? 30,
        exportMode,
        exportFormat ?? "mp3"
      );
      const outLeft = rendered.left.buffer as ArrayBuffer;
      const outRight = rendered.right.buffer as ArrayBuffer;
      const response: AudioExportWorkerResponse = {
        id,
        ok: true,
        task,
        frameCount: rendered.left.length,
        sampleRate: rendered.sampleRate,
        actualDurationSeconds: rendered.actualDurationSeconds,
        leftFloatBuffer: outLeft,
        rightFloatBuffer: outRight,
      };
      ctx.postMessage(response, [outLeft, outRight]);
      return;
    }

    if (task === "render-and-encode") {
      if (!synthParams) {
        throw new Error("Parâmetros de síntese ausentes");
      }
      const targetFormat =
        exportFormat === "mp3" || exportFormat === "wav" || exportFormat === "flac"
          ? exportFormat
          : "mp3";
      const rendered = renderPureJsPcmMix(
        synthParams,
        targetDurationSeconds ?? 30,
        exportMode,
        targetFormat
      );
      const needFloat = !omitFloatBuffers;
      const optimized = optimizeRawAudio(
        rendered.left,
        rendered.right,
        rendered.sampleRate,
        exportMode,
        {
          needFloat,
          needPcm16: true,
        }
      );
      const encodedBuffer =
        targetFormat === "wav"
          ? encodePcmToWavArrayBuffer(
              optimized.leftPcm16,
              optimized.rightPcm16,
              optimized.sampleRate
            )
          : targetFormat === "mp3"
            ? encodePcmToMp3ArrayBuffer(
                optimized.leftPcm16,
                optimized.rightPcm16,
                optimized.sampleRate
              )
            : encodePcmToFlacArrayBuffer(
                optimized.leftPcm16,
                optimized.rightPcm16,
                optimized.sampleRate
              );
      if (needFloat) {
        const outLeft = optimized.leftFloat.buffer as ArrayBuffer;
        const outRight = optimized.rightFloat.buffer as ArrayBuffer;
        const response: AudioExportWorkerResponse = {
          id,
          ok: true,
          task,
          frameCount: optimized.frameCount,
          sampleRate: optimized.sampleRate,
          actualDurationSeconds:
            Math.round((optimized.frameCount / optimized.sampleRate) * 10) / 10,
          encodedBuffer,
          leftFloatBuffer: outLeft,
          rightFloatBuffer: outRight,
        };
        ctx.postMessage(response, [encodedBuffer, outLeft, outRight]);
      } else {
        const response: AudioExportWorkerResponse = {
          id,
          ok: true,
          task,
          frameCount: optimized.frameCount,
          sampleRate: optimized.sampleRate,
          actualDurationSeconds:
            Math.round((optimized.frameCount / optimized.sampleRate) * 10) / 10,
          encodedBuffer,
        };
        ctx.postMessage(response, [encodedBuffer]);
      }
      return;
    }

    const rawL = new Float32Array(leftBuffer);
    const rawR = new Float32Array(rightBuffer);

    if (task === "optimize-float") {
      const optimized = optimizeRawAudio(rawL, rawR, sampleRate, exportMode, {
        needFloat: true,
        needPcm16: false,
      });
      const outLeft = optimized.leftFloat.buffer;
      const outRight = optimized.rightFloat.buffer;
      const response: AudioExportWorkerResponse = {
        id,
        ok: true,
        task,
        frameCount: optimized.frameCount,
        sampleRate: optimized.sampleRate,
        leftFloatBuffer: outLeft,
        rightFloatBuffer: outRight,
      };
      ctx.postMessage(response, [outLeft, outRight]);
      return;
    }

    if (task === "flac-from-float") {
      const { leftPcm16, rightPcm16 } = quantizeFloatToPcm16(rawL, rawR);
      const encodedBuffer = encodePcmToFlacArrayBuffer(
        leftPcm16,
        rightPcm16,
        sampleRate
      );
      const response: AudioExportWorkerResponse = {
        id,
        ok: true,
        task,
        frameCount: rawL.length,
        sampleRate,
        encodedBuffer,
      };
      ctx.postMessage(response, [encodedBuffer]);
      return;
    }

    const optimized = optimizeRawAudio(rawL, rawR, sampleRate, exportMode, {
      needFloat: false,
      needPcm16: true,
    });

    const encodedBuffer =
      task === "wav"
        ? encodePcmToWavArrayBuffer(
            optimized.leftPcm16,
            optimized.rightPcm16,
            optimized.sampleRate
          )
        : task === "mp3"
          ? encodePcmToMp3ArrayBuffer(
              optimized.leftPcm16,
              optimized.rightPcm16,
              optimized.sampleRate
            )
          : encodePcmToFlacArrayBuffer(
              optimized.leftPcm16,
              optimized.rightPcm16,
              optimized.sampleRate
            );

    const response: AudioExportWorkerResponse = {
      id,
      ok: true,
      task,
      frameCount: optimized.frameCount,
      sampleRate: optimized.sampleRate,
      encodedBuffer,
    };
    ctx.postMessage(response, [encodedBuffer]);
  } catch (err) {
    const response: AudioExportWorkerResponse = {
      id,
      ok: false,
      error: err instanceof Error ? err.message : "Erro interno no worker de áudio",
    };
    ctx.postMessage(response);
  }
};
