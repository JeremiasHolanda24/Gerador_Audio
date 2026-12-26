import { useCallback, useState } from "react";
import { downloadMidiTrackFile } from "../audio/midiExporter";
import { renderTrackStemsZip } from "../audio/solarisSynthEngine";
import { getTrackRecipe, toSafeFilename } from "../lib/trackStorage";
import { AudioExportFormat, GeneratedTrack } from "../types/solaris";

interface Options {
  tracksRef: { current: GeneratedTrack[] };
  ensureTrackAudioReady: (trackId: string) => Promise<GeneratedTrack | null>;
  setPlaybackError: (message: string | null) => void;
}

/** Download da faixa final, dos stems (.zip) e do MIDI. */
export function useTrackDownloads({
  tracksRef,
  ensureTrackAudioReady,
  setPlaybackError,
}: Options) {
  const [downloadingStemsId, setDownloadingStemsId] = useState<string | null>(
    null
  );
  const [stemsProgressText, setStemsProgressText] = useState<string | null>(
    null
  );

  const handleDownloadTrack = useCallback(
    async (trackId: string) => {
      const ready = await ensureTrackAudioReady(trackId);
      if (!ready || !ready.audioUrl) return;
      const safeFilename = toSafeFilename(ready.title, "musica-estudio");
      const anchor = document.createElement("a");
      anchor.href = ready.audioUrl;
      anchor.download = `${safeFilename}.${ready.fileExtension ?? "mp3"}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    },
    [ensureTrackAudioReady]
  );

  const handleDownloadStems = useCallback(async (trackId: string) => {
    const target = tracksRef.current.find((t) => t.id === trackId);
    if (!target || downloadingStemsId) return;

    setDownloadingStemsId(trackId);
    setStemsProgressText("Preparando instrumentos...");
    setPlaybackError(null);

    try {
      const { recipe, safeDuration, exportMode, desiredFormat } =
        getTrackRecipe(target);
      const stemFormat: AudioExportFormat =
        desiredFormat === "opus-webm" ? "mp3" : desiredFormat;

      const result = await renderTrackStemsZip(
        recipe,
        safeDuration,
        exportMode,
        stemFormat,
        (completed, total, label) => {
          setStemsProgressText(`${label} (${completed}/${total})`);
        }
      );

      const safeFilename = toSafeFilename(target.title, "musica-stems");

      const zipUrl = URL.createObjectURL(result.blob);
      const anchor = document.createElement("a");
      anchor.href = zipUrl;
      anchor.download = `${safeFilename}-stems.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(zipUrl), 1500);
    } catch (err) {
      setPlaybackError(
        err instanceof Error
          ? `Não foi possível gerar o pacote de instrumentos: ${err.message}`
          : "Erro ao exportar instrumentos separados (.zip)."
      );
    } finally {
      setDownloadingStemsId(null);
      setStemsProgressText(null);
    }
  }, [downloadingStemsId]);

  const handleDownloadMidi = useCallback((trackId: string) => {
    const target = tracksRef.current.find((t) => t.id === trackId);
    if (!target) return;
    const { recipe, safeDuration } = getTrackRecipe(target);
    downloadMidiTrackFile(recipe, target.title, safeDuration);
  }, []);

  return {
    downloadingStemsId,
    stemsProgressText,
    handleDownloadTrack,
    handleDownloadStems,
    handleDownloadMidi,
  };
}
