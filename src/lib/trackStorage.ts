import { sanitizeEngineParams } from "../audio/solarisSynthEngine";
import { DEFAULT_SYNTH_PARAMS } from "../data/presets";
import {
  AudioExportFormat,
  CustomSynthPreset,
  ExportMode,
  GeneratedTrack,
} from "../types/solaris";

const TRACKS_STORAGE_KEY = "solaris_saved_tracks_v1";
const PRESETS_STORAGE_KEY = "solaris_custom_presets_v1";

export function inferLegacyFormat(
  format?: unknown,
  fileExtension?: unknown,
  mimeType?: unknown
): AudioExportFormat {
  if (
    format === "mp3" ||
    format === "flac" ||
    format === "opus-webm" ||
    format === "wav"
  ) {
    return format;
  }
  if (fileExtension === "mp3" || mimeType === "audio/mpeg") return "mp3";
  if (fileExtension === "wav" || mimeType === "audio/wav") return "wav";
  if (fileExtension === "webm" || mimeType === "audio/webm") return "opus-webm";
  return "flac";
}

export function parseFiniteNumber(value: unknown, fallback: number): number {
  const num =
    typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof num === "number" && Number.isFinite(num) ? num : fallback;
}

export function loadSavedTracksFromStorage(): GeneratedTrack[] {
  try {
    const raw = window.localStorage.getItem(TRACKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is GeneratedTrack =>
          Boolean(item) &&
          typeof item === "object" &&
          (typeof (item as GeneratedTrack).id === "string" ||
            typeof (item as GeneratedTrack).id === "number")
      )
      .slice(0, 16)
      .map((t) => {
        const sanitizedParams = sanitizeEngineParams(
          t.synthParams,
          parseFiniteNumber(t.bpm, DEFAULT_SYNTH_PARAMS.tempoBpm),
          t.timbre
        );
        const rawDuration = parseFiniteNumber(t.durationSeconds, 30);
        const safeDuration = Math.min(180, Math.max(4, rawDuration));
        const inferredFormat = inferLegacyFormat(
          t.format,
          t.fileExtension,
          t.mimeType
        );
        return {
          ...t,
          id: String(t.id),
          title:
            typeof t.title === "string" && t.title.trim()
              ? t.title
              : "Música do Estúdio",
          engineLabel:
            typeof t.engineLabel === "string" && t.engineLabel.trim()
              ? t.engineLabel
              : "Loop Contínuo · Áudio Otimizado",
          description: typeof t.description === "string" ? t.description : "",
          createdAt: typeof t.createdAt === "string" ? t.createdAt : "Salvo",
          audioUrl: "",
          durationSeconds: safeDuration,
          bpm: sanitizedParams.tempoBpm,
          timbre: sanitizedParams.synthTimbre,
          exportMode: t.exportMode === "cinematic" ? "cinematic" : "seamless-loop",
          format: inferredFormat,
          fileExtension:
            typeof t.fileExtension === "string" && t.fileExtension.trim()
              ? t.fileExtension
              : inferredFormat === "opus-webm"
                ? "webm"
                : inferredFormat,
          byteLength: parseFiniteNumber(t.byteLength, 0),
          synthParams: sanitizedParams,
          cachedInDb: Boolean(t.cachedInDb),
        };
      });
  } catch {
    return [];
  }
}

export function loadSavedPresetsFromStorage(): CustomSynthPreset[] {
  try {
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomSynthPreset =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as CustomSynthPreset).id === "string" &&
          typeof (item as CustomSynthPreset).name === "string"
      )
      .slice(0, 16)
      .map((p) => ({
        ...p,
        params: sanitizeEngineParams(p.params),
      }));
  } catch {
    return [];
  }
}

export function persistTracks(tracks: GeneratedTrack[]): void {
  try {
    const serializable = tracks.slice(0, 16).map((t) => ({
      ...t,
      audioUrl: "",
    }));
    window.localStorage.setItem(
      TRACKS_STORAGE_KEY,
      JSON.stringify(serializable)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function persistPresets(presets: CustomSynthPreset[]): void {
  try {
    window.localStorage.setItem(
      PRESETS_STORAGE_KEY,
      JSON.stringify(presets.slice(0, 16))
    );
  } catch {
    // ignore storage quota errors
  }
}

/** Parâmetros, duração, modo e formato de uma faixa salva, já validados. */
export function getTrackRecipe(track: GeneratedTrack) {
  return {
    recipe: sanitizeEngineParams(
      track.synthParams,
      parseFiniteNumber(track.bpm, DEFAULT_SYNTH_PARAMS.tempoBpm),
      track.timbre
    ),
    safeDuration: Math.min(
      180,
      Math.max(4, parseFiniteNumber(track.durationSeconds, 30))
    ),
    exportMode: (track.exportMode === "cinematic"
      ? "cinematic"
      : "seamless-loop") as ExportMode,
    desiredFormat: inferLegacyFormat(
      track.format,
      track.fileExtension,
      track.mimeType
    ),
  };
}

export function toSafeFilename(title: string, fallback: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "") || fallback
  );
}
