import { describe, expect, it } from "vitest";
import {
  encodePcmToWavArrayBuffer,
  quantizeFloatToPcm16,
} from "../src/audio/audioEncodingCore";
import { buildStandardMidiFileBytes } from "../src/audio/midiExporter";
import { renderPureJsPcmMix } from "../src/audio/pureJsTrackRenderer";
import { sanitizeEngineParams } from "../src/audio/solarisSynthEngine";
import { buildUncompressedZipBlob } from "../src/audio/zipBuilder";
import { DEFAULT_SYNTH_PARAMS } from "../src/data/presets";

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.slice(start, start + length));

describe("sanitizeEngineParams", () => {
  it("limita valores fora da faixa", () => {
    const p = sanitizeEngineParams({ filterCutoff: 99999, reverbMix: -3 });
    expect(p.filterCutoff).toBe(8000);
    expect(p.reverbMix).toBe(0);
  });

  it("usa o padrão quando o valor não é um número", () => {
    const p = sanitizeEngineParams({ pianoGain: Number.NaN });
    expect(p.pianoGain).toBe(DEFAULT_SYNTH_PARAMS.pianoGain);
  });
});

describe("renderização e exportação", () => {
  const params = sanitizeEngineParams(DEFAULT_SYNTH_PARAMS);
  const mix = renderPureJsPcmMix(params, 4, "cinematic", "wav");

  it("gera áudio estéreo audível", () => {
    expect(mix.left.length).toBe(mix.right.length);
    expect(mix.left.length).toBeGreaterThan(0);
    expect(mix.left.some((s) => Math.abs(s) > 0.01)).toBe(true);
    expect(mix.left.every(Number.isFinite)).toBe(true);
  });

  it("escreve um cabeçalho WAV válido", () => {
    const { leftPcm16, rightPcm16 } = quantizeFloatToPcm16(mix.left, mix.right);
    const wav = new Uint8Array(
      encodePcmToWavArrayBuffer(leftPcm16, rightPcm16, 44100)
    );
    expect(ascii(wav, 0, 4)).toBe("RIFF");
    expect(ascii(wav, 8, 4)).toBe("WAVE");
    expect(wav.length).toBe(44 + mix.left.length * 4);
  });

  it("gera um arquivo MIDI", () => {
    const midi = buildStandardMidiFileBytes(params, 8);
    expect(ascii(midi, 0, 4)).toBe("MThd");
  });

  it("monta um ZIP com os arquivos informados", async () => {
    const blob = buildUncompressedZipBlob([
      { filename: "a.txt", data: new TextEncoder().encode("oi") },
    ]);
    const zip = new Uint8Array(await blob.arrayBuffer());
    expect(ascii(zip, 0, 2)).toBe("PK");
    expect(ascii(zip, 30, 5)).toBe("a.txt");
  });
});
