import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeWaveformPeaks,
  packageRenderedTrackBuffer,
  renderSynthTrackBuffer,
  sanitizeEngineParams,
  solarisSynth,
} from "../audio/solarisSynthEngine";
import {
  deleteCachedTrackAudio,
  getCachedTrackAudio,
  putCachedTrackAudio,
} from "../audio/trackAudioCache";
import type { RemixDraftSeed } from "../components/FreeThemeGenerator";
import { DEFAULT_SYNTH_PARAMS } from "../data/presets";
import {
  getTrackRecipe,
  inferLegacyFormat,
  parseFiniteNumber,
} from "../lib/trackStorage";
import { resolveQueue, stepQueue } from "../lib/playQueue";
import {
  ActiveThemeSource,
  GeneratedTrack,
  PreviewInstrumentId,
  SynthParams,
} from "../types/solaris";
import type { CloudLibrary } from "./useCloudLibrary";
import type { LocalLibrary } from "./useLocalLibrary";

/** Reprodução das faixas salvas e do sintetizador ao vivo. */
export function useStudioPlayer(
  { tracks, setTracks, tracksRef }: LocalLibrary,
  {
    userRef,
    setCloudSyncError,
    saveTrackToCloud,
    deleteTrackFromCloud,
  }: CloudLibrary
) {
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<ActiveThemeSource>({
    kind: "synth",
  });
  const [isThemePlaying, setIsThemePlaying] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [crossfadeEnabled, setCrossfadeEnabled] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(DEFAULT_SYNTH_PARAMS.masterVolume);
  const [synthParams, setSynthParams] = useState<SynthParams>(
    DEFAULT_SYNTH_PARAMS
  );
  const [activeAnalyser, setActiveAnalyser] = useState<AnalyserNode | null>(
    null
  );
  const [activeWaveformPeaks, setActiveWaveformPeaks] = useState<
    number[] | undefined
  >(undefined);
  const [remixDraft, setRemixDraft] = useState<RemixDraftSeed | null>(null);

  const [playlistAutoAdvance, setPlaylistAutoAdvance] =
    useState<boolean>(false);
  const [playQueue, setPlayQueue] = useState<string[]>([]);

  const trackBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());
  const waveformPeaksMapRef = useRef<Map<string, number[]>>(new Map());

  const synthParamsRef = useRef<SynthParams>(synthParams);
  synthParamsRef.current = synthParams;
  const activeSourceRef = useRef<ActiveThemeSource>(activeSource);
  activeSourceRef.current = activeSource;
  const isThemePlayingRef = useRef<boolean>(isThemePlaying);
  isThemePlayingRef.current = isThemePlaying;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;
  const crossfadeEnabledRef = useRef<boolean>(crossfadeEnabled);
  crossfadeEnabledRef.current = crossfadeEnabled;
  const loadingTrackIdRef = useRef<string | null>(loadingTrackId);
  loadingTrackIdRef.current = loadingTrackId;

  const activeGeneratedTrack =
    activeSource.kind === "track"
      ? tracks.find((t) => t.id === activeSource.trackId) ?? null
      : null;

  const currentTrackId =
    activeSource.kind === "track" ? activeSource.trackId : null;
  const queue = resolveQueue(
    playQueue,
    tracks.map((t) => t.id),
    currentTrackId
  );
  const canStepTrack = queue.length > 1;
  // A fila contínua tem prioridade sobre a repetição da faixa.
  const loopCurrent = isLooping && !(playlistAutoAdvance && canStepTrack);

  const queueRef = useRef<string[]>(queue);
  queueRef.current = queue;
  const loopCurrentRef = useRef<boolean>(loopCurrent);
  loopCurrentRef.current = loopCurrent;
  const playlistAutoAdvanceRef = useRef<boolean>(playlistAutoAdvance);
  playlistAutoAdvanceRef.current = playlistAutoAdvance;
  const advanceRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    solarisSynth.setTrackVolume(volume);
    solarisSynth.setTrackLoop(loopCurrent);
  }, [volume, loopCurrent]);

  useEffect(() => {
    return () => {
      solarisSynth.stop();
      solarisSynth.stopTrackBuffer();
    };
  }, []);

  const trackDuckTimerRef = useRef<number | null>(null);
  const backgroundCacheTimerRef = useRef<number | null>(null);
  const backgroundReadyTimerRef = useRef<number | null>(null);
  const playRequestSeqRef = useRef<number>(0);

  const clearTrackDuckTimer = useCallback(() => {
    if (trackDuckTimerRef.current !== null) {
      window.clearTimeout(trackDuckTimerRef.current);
      trackDuckTimerRef.current = null;
    }
  }, []);

  const clearBackgroundTimers = useCallback(() => {
    if (backgroundCacheTimerRef.current !== null) {
      window.clearTimeout(backgroundCacheTimerRef.current);
      backgroundCacheTimerRef.current = null;
    }
    if (backgroundReadyTimerRef.current !== null) {
      window.clearTimeout(backgroundReadyTimerRef.current);
      backgroundReadyTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTrackDuckTimer();
      clearBackgroundTimers();
    };
  }, [clearTrackDuckTimer, clearBackgroundTimers]);

  const stopAllAudio = useCallback(() => {
    playRequestSeqRef.current++;
    clearTrackDuckTimer();
    solarisSynth.stopPreview();
    solarisSynth.stop();
    solarisSynth.pauseTrackBuffer();
    setIsThemePlaying(false);
  }, [clearTrackDuckTimer]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAllAudio();
      }
    };

    const handleLeaveScreen = () => {
      stopAllAudio();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleLeaveScreen);
    window.addEventListener("beforeunload", handleLeaveScreen);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleLeaveScreen);
      window.removeEventListener("beforeunload", handleLeaveScreen);
    };
  }, [stopAllAudio]);

  const playSynthTheme = useCallback(() => {
    playRequestSeqRef.current++;
    clearTrackDuckTimer();
    solarisSynth.unlockAudio();
    solarisSynth.stopPreview();
    solarisSynth.pauseTrackBuffer();
    solarisSynth.start({
      ...synthParamsRef.current,
      masterVolume: volumeRef.current,
    });
    setActiveSource({ kind: "synth" });
    setActiveAnalyser(solarisSynth.getAnalyser());
    setIsThemePlaying(true);
    setPlaybackError(null);
  }, [clearTrackDuckTimer]);

  const ensureTrackBufferForPlay = useCallback(
    async (
      trackId: string,
      explicitTrack?: GeneratedTrack
    ): Promise<{ track: GeneratedTrack; buffer: AudioBuffer } | null> => {
      const target =
        explicitTrack ?? tracksRef.current.find((t) => t.id === trackId) ?? null;
      if (!target) {
        setPlaybackError("Faixa não encontrada na galeria.");
        return null;
      }

      const existingBuffer = trackBuffersRef.current.get(target.id);
      if (existingBuffer) {
        return { track: target, buffer: existingBuffer };
      }

      if (loadingTrackIdRef.current) return null;

      loadingTrackIdRef.current = target.id;
      setLoadingTrackId(target.id);
      setPlaybackError(null);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      try {
        // 1) Try IndexedDB cache first for instant load across reloads
        const cached = await getCachedTrackAudio(target.id);
        if (cached) {
          try {
            const decoded = await solarisSynth.decodeAudioBlobToBuffer(
              cached.blob
            );
            if (!decoded || decoded.length === 0 || decoded.duration < 0.5) {
              throw new Error("EMPTY_DECODED_BUFFER");
            }
            trackBuffersRef.current.set(target.id, decoded);
            const cachedUrl = target.audioUrl || URL.createObjectURL(cached.blob);
            const updatedFromCache: GeneratedTrack = {
              ...target,
              audioUrl: cachedUrl,
              mimeType: cached.mimeType,
              byteLength: cached.byteLength,
              fileExtension: cached.fileExtension,
              savingsPercent: cached.savingsPercent,
              engineLabel: cached.engineLabel,
              cachedInDb: true,
              durationSeconds: cached.actualDurationSeconds || decoded.duration,
            };
            setTracks((prev) =>
              prev.map((item) =>
                item.id === updatedFromCache.id ? updatedFromCache : item
              )
            );
            return { track: updatedFromCache, buffer: decoded };
          } catch {
            // Fall through to re-synthesize if stored blob codec isn't decodable
          }
        }

        // 2) Render fresh AudioBuffer deterministically (proportional timeout inside engine)
        const { recipe, safeDuration, exportMode, desiredFormat } =
          getTrackRecipe(target);

        const rendered = await renderSynthTrackBuffer(
          recipe,
          safeDuration,
          exportMode,
          desiredFormat
        );

        trackBuffersRef.current.set(target.id, rendered.audioBuffer);

        const updated: GeneratedTrack = {
          ...target,
          synthParams: recipe,
          durationSeconds: rendered.actualDurationSeconds || safeDuration,
        };
        setTracks((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return { track: updated, buffer: rendered.audioBuffer };
      } catch (err) {
        setPlaybackError(
          err instanceof Error
            ? `Não foi possível preparar "${target.title}": ${err.message}`
            : `Falha ao renderizar "${target.title}".`
        );
        return null;
      } finally {
        loadingTrackIdRef.current = null;
        setLoadingTrackId(null);
      }
    },
    []
  );

  const ensureTrackAudioReady = useCallback(
    async (
      trackId: string,
      explicitTrack?: GeneratedTrack,
      silentBackground = false
    ): Promise<GeneratedTrack | null> => {
      const target =
        explicitTrack ?? tracksRef.current.find((t) => t.id === trackId) ?? null;
      if (!target) return null;
      if (target.audioUrl && trackBuffersRef.current.has(target.id)) {
        return target;
      }
      if (!silentBackground && loadingTrackIdRef.current) return null;

      if (!silentBackground) {
        loadingTrackIdRef.current = target.id;
        setLoadingTrackId(target.id);
        setPlaybackError(null);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }

      try {
        const cached = await getCachedTrackAudio(target.id);
        if (cached) {
          const cachedUrl = target.audioUrl || URL.createObjectURL(cached.blob);
          const updatedFromCache: GeneratedTrack = {
            ...target,
            audioUrl: cachedUrl,
            mimeType: cached.mimeType,
            byteLength: cached.byteLength,
            fileExtension: cached.fileExtension,
            savingsPercent: cached.savingsPercent,
            engineLabel: cached.engineLabel,
            format: cached.format,
            cachedInDb: true,
            durationSeconds:
              cached.actualDurationSeconds || target.durationSeconds,
          };
          setTracks((prev) =>
            prev.map((item) =>
              item.id === updatedFromCache.id ? updatedFromCache : item
            )
          );
          return updatedFromCache;
        }

        const { recipe, safeDuration, exportMode, desiredFormat } =
          getTrackRecipe(target);

        let buffer = trackBuffersRef.current.get(target.id) ?? null;
        if (!buffer) {
          const bufRes = await renderSynthTrackBuffer(
            recipe,
            safeDuration,
            exportMode,
            desiredFormat
          );
          buffer = bufRes.audioBuffer;
          trackBuffersRef.current.set(target.id, buffer);
        }

        const packaged = await packageRenderedTrackBuffer(
          buffer,
          exportMode,
          desiredFormat
        );

        const persisted = await putCachedTrackAudio({
          id: target.id,
          blob: packaged.blob,
          mimeType: packaged.mimeType,
          fileExtension: packaged.fileExtension,
          byteLength: packaged.byteLength,
          savingsPercent: packaged.savingsPercent,
          engineLabel: packaged.engineLabel,
          actualDurationSeconds: packaged.actualDurationSeconds || safeDuration,
          format: packaged.format,
          updatedAt: Date.now(),
        });

        const updated: GeneratedTrack = {
          ...target,
          synthParams: recipe,
          audioUrl: packaged.audioUrl,
          mimeType: packaged.mimeType,
          byteLength: packaged.byteLength,
          format: packaged.format,
          fileExtension: packaged.fileExtension,
          savingsPercent: packaged.savingsPercent,
          engineLabel: packaged.engineLabel,
          cachedInDb: persisted,
          durationSeconds: packaged.actualDurationSeconds || safeDuration,
        };
        setTracks((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return updated;
      } catch (err) {
        if (!silentBackground) {
          setPlaybackError(
            err instanceof Error
              ? `Erro ao preparar arquivo de "${target.title}": ${err.message}`
              : `Erro ao preparar download de "${target.title}".`
          );
        }
        return null;
      } finally {
        if (!silentBackground) {
          loadingTrackIdRef.current = null;
          setLoadingTrackId(null);
        }
      }
    },
    []
  );

  const playGeneratedTrack = useCallback(
    async (
      trackId: string,
      explicitTrack?: GeneratedTrack,
      options?: { resumeOffset?: boolean }
    ) => {
      const requestSeq = ++playRequestSeqRef.current;
      clearTrackDuckTimer();
      solarisSynth.unlockAudio();
      solarisSynth.stopPreview();

      const prepared = await ensureTrackBufferForPlay(trackId, explicitTrack);
      if (!prepared || playRequestSeqRef.current !== requestSeq) return;

      const { track: ready, buffer } = prepared;

      const startOffset =
        options?.resumeOffset &&
        activeSourceRef.current.kind === "track" &&
        activeSourceRef.current.trackId === ready.id
          ? solarisSynth.getTrackOffsetSeconds()
          : 0;

      let peaks = waveformPeaksMapRef.current.get(ready.id);
      if (!peaks) {
        peaks = computeWaveformPeaks(buffer, 96);
        waveformPeaksMapRef.current.set(ready.id, peaks);
      }

      solarisSynth.stop();
      setActiveSource({ kind: "track", trackId: ready.id });
      setActiveWaveformPeaks(peaks);

      solarisSynth.playTrackBuffer(buffer, {
        offsetSeconds: startOffset,
        loop: loopCurrentRef.current,
        volume: volumeRef.current,
        crossfadeSeconds: crossfadeEnabledRef.current ? 1.6 : 0,
        onEnded: () => {
          setIsThemePlaying(false);
          advanceRef.current();
        },
      });

      setActiveAnalyser(solarisSynth.getAnalyser());
      setIsThemePlaying(true);

      if (!ready.audioUrl || !ready.cachedInDb) {
        if (backgroundReadyTimerRef.current !== null) {
          window.clearTimeout(backgroundReadyTimerRef.current);
        }
        backgroundReadyTimerRef.current = window.setTimeout(() => {
          backgroundReadyTimerRef.current = null;
          if (playRequestSeqRef.current === requestSeq) {
            void ensureTrackAudioReady(ready.id, ready, true);
          }
        }, 450);
      }
    },
    [clearTrackDuckTimer, ensureTrackBufferForPlay, ensureTrackAudioReady]
  );

  advanceRef.current = () => {
    const current = activeSourceRef.current;
    if (!playlistAutoAdvanceRef.current || current.kind !== "track") return;
    const nextId = stepQueue(queueRef.current, current.trackId, 1, false);
    if (nextId) void playGeneratedTrack(nextId);
  };

  const stepTrack = useCallback(
    (step: 1 | -1) => {
      const current = activeSourceRef.current;
      if (current.kind !== "track") return;
      const nextId = stepQueue(queueRef.current, current.trackId, step, true);
      if (nextId) void playGeneratedTrack(nextId);
    },
    [playGeneratedTrack]
  );
  const handlePrevTrack = useCallback(() => stepTrack(-1), [stepTrack]);
  const handleNextTrack = useCallback(() => stepTrack(1), [stepTrack]);

  const handleStartSequence = useCallback(
    (trackIds: string[]) => {
      if (trackIds.length === 0) return;
      setPlayQueue(trackIds);
      setPlaylistAutoAdvance(true);
      // Atualiza já, pois a primeira faixa começa antes da próxima renderização
      loopCurrentRef.current = isLooping && trackIds.length < 2;
      void playGeneratedTrack(trackIds[0]);
    },
    [isLooping, playGeneratedTrack]
  );

  const handleTogglePlaylistAutoAdvance = useCallback(() => {
    setPlaylistAutoAdvance((prev) => !prev);
  }, []);

  const handleToggleThemePlay = useCallback(() => {
    if (isThemePlayingRef.current) {
      stopAllAudio();
      return;
    }

    if (activeSourceRef.current.kind === "track") {
      void playGeneratedTrack(activeSourceRef.current.trackId, undefined, {
        resumeOffset: true,
      });
    } else {
      playSynthTheme();
    }
  }, [stopAllAudio, playGeneratedTrack, playSynthTheme]);

  const handleSeekTrack = useCallback((seconds: number) => {
    solarisSynth.seekTrackBuffer(seconds);
  }, []);

  const handleChangeVolume = useCallback((nextVol: number) => {
    volumeRef.current = nextVol;
    setVolume(nextVol);
    setSynthParams((prev) => ({ ...prev, masterVolume: nextVol }));
    solarisSynth.updateParams({ masterVolume: nextVol });
    solarisSynth.setTrackVolume(nextVol);
  }, []);

  const handleChangeSynthParams = useCallback((next: Partial<SynthParams>) => {
    const merged = { ...synthParamsRef.current, ...next };
    synthParamsRef.current = merged;
    setSynthParams(merged);
    solarisSynth.updateParams(next);

    if (activeSourceRef.current.kind === "track" && isThemePlayingRef.current) {
      solarisSynth.pauseTrackBuffer();
      solarisSynth.start({ ...merged, masterVolume: volumeRef.current });
      setActiveSource({ kind: "synth" });
      setActiveAnalyser(solarisSynth.getAnalyser());
      setIsThemePlaying(true);
    }
  }, []);

  const handleApplyPromptAndPlay = useCallback((patch: Partial<SynthParams>) => {
    playRequestSeqRef.current++;
    clearTrackDuckTimer();
    const merged = {
      ...synthParamsRef.current,
      ...patch,
      masterVolume: volumeRef.current,
    };
    synthParamsRef.current = merged;
    setSynthParams(merged);
    solarisSynth.unlockAudio();
    solarisSynth.stopPreview();
    solarisSynth.pauseTrackBuffer();
    solarisSynth.start(merged);
    setActiveSource({ kind: "synth" });
    setActiveAnalyser(solarisSynth.getAnalyser());
    setIsThemePlaying(true);
    setPlaybackError(null);
  }, [clearTrackDuckTimer]);

  const handleStopPreview = useCallback(() => {
    solarisSynth.stopPreview();
    clearTrackDuckTimer();
    solarisSynth.setTrackVolume(volumeRef.current);
  }, [clearTrackDuckTimer]);

  const handlePreviewInstrument = useCallback((instrument: PreviewInstrumentId) => {
    if (solarisSynth.isTrackPlaying()) {
      solarisSynth.setTrackVolume(volumeRef.current * 0.1);
      if (trackDuckTimerRef.current !== null) {
        window.clearTimeout(trackDuckTimerRef.current);
      }
      trackDuckTimerRef.current = window.setTimeout(() => {
        trackDuckTimerRef.current = null;
        solarisSynth.setTrackVolume(volumeRef.current);
      }, 2350);
    }
    void solarisSynth.previewInstrument(instrument).then(() => {
      const nextAnalyser = solarisSynth.getAnalyser();
      setActiveAnalyser((prev) => (prev === nextAnalyser ? prev : nextAnalyser));
    });
  }, []);

  const handleToggleSynthPlayFromConsole = useCallback(() => {
    if (activeSourceRef.current.kind === "synth" && isThemePlayingRef.current) {
      stopAllAudio();
    } else {
      playSynthTheme();
    }
  }, [stopAllAudio, playSynthTheme]);

  const handleResetSynthParams = useCallback(() => {
    const reset = { ...DEFAULT_SYNTH_PARAMS, masterVolume: volumeRef.current };
    synthParamsRef.current = reset;
    setSynthParams(reset);
    solarisSynth.updateParams(reset);
  }, []);

  const handleTrackGenerated = useCallback(
    (track: GeneratedTrack, audioBuffer?: AudioBuffer, audioBlob?: Blob) => {
      if (audioBuffer) {
        trackBuffersRef.current.set(track.id, audioBuffer);
        waveformPeaksMapRef.current.set(
          track.id,
          computeWaveformPeaks(audioBuffer, 96)
        );
      }

      const signedUser = userRef.current;
      const trackToSave: GeneratedTrack = {
        ...track,
        syncedInCloud: Boolean(signedUser?.emailVerified),
        ownerId: signedUser?.uid ?? track.ownerId,
      };

      setTracks((prev) => [trackToSave, ...prev]);
      void playGeneratedTrack(trackToSave.id, trackToSave);

      if (signedUser?.emailVerified) {
        void saveTrackToCloud(signedUser.uid, trackToSave).catch(() => {
          setTracks((prev) =>
            prev.map((item) =>
              item.id === trackToSave.id
                ? { ...item, syncedInCloud: false }
                : item
            )
          );
          setCloudSyncError(
            "Faixa salva no navegador, mas houve erro ao sincronizar na nuvem."
          );
        });
      }

      if (audioBlob) {
        if (backgroundCacheTimerRef.current !== null) {
          window.clearTimeout(backgroundCacheTimerRef.current);
        }
        backgroundCacheTimerRef.current = window.setTimeout(() => {
          backgroundCacheTimerRef.current = null;
          void putCachedTrackAudio({
            id: trackToSave.id,
            blob: audioBlob,
            mimeType: trackToSave.mimeType,
            fileExtension: trackToSave.fileExtension ?? "mp3",
            byteLength: trackToSave.byteLength,
            savingsPercent: trackToSave.savingsPercent ?? 0,
            engineLabel: trackToSave.engineLabel,
            actualDurationSeconds: trackToSave.durationSeconds,
            format: trackToSave.format ?? "mp3",
            updatedAt: Date.now(),
          });
        }, 320);
      }
    },
    [playGeneratedTrack, saveTrackToCloud, setTracks]
  );

  const handleGalleryPlay = useCallback(
    (trackId: string) => {
      if (
        activeSourceRef.current.kind === "track" &&
        activeSourceRef.current.trackId === trackId &&
        isThemePlayingRef.current
      ) {
        stopAllAudio();
      } else {
        void playGeneratedTrack(trackId);
      }
    },
    [stopAllAudio, playGeneratedTrack]
  );

  const handleEditTrackInSynth = useCallback((trackId: string) => {
    const target = tracksRef.current.find((t) => t.id === trackId);
    if (!target) return;

    playRequestSeqRef.current++;
    clearTrackDuckTimer();
    solarisSynth.unlockAudio();
    solarisSynth.stopPreview();
    solarisSynth.pauseTrackBuffer();

    const restoredParams: SynthParams = {
      ...sanitizeEngineParams(
        target.synthParams,
        parseFiniteNumber(target.bpm, DEFAULT_SYNTH_PARAMS.tempoBpm),
        target.timbre
      ),
      masterVolume: volumeRef.current,
    };

    synthParamsRef.current = restoredParams;
    setSynthParams(restoredParams);
    solarisSynth.start(restoredParams);
    setActiveSource({ kind: "synth" });
    setActiveAnalyser(solarisSynth.getAnalyser());
    setIsThemePlaying(true);
    setPlaybackError(null);

    const baseTitle = target.title.replace(/\s*\(Remix\)$/i, "").trim();
    setRemixDraft({
      title: `${baseTitle || "Música do Estúdio"} (Remix)`,
      description: target.description,
      exportMode: target.exportMode === "cinematic" ? "cinematic" : "seamless-loop",
      exportFormat: inferLegacyFormat(
        target.format,
        target.fileExtension,
        target.mimeType
      ),
      sourceTitle: target.title,
      coverSeed: target.coverSeed,
      nonce: Date.now(),
    });

    document
      .getElementById("sintetizador")
      ?.scrollIntoView({ behavior: "smooth" });
  }, [clearTrackDuckTimer]);

  const handleDeleteTrack = useCallback(
    (trackId: string) => {
      trackBuffersRef.current.delete(trackId);
      waveformPeaksMapRef.current.delete(trackId);
      void deleteCachedTrackAudio(trackId);

      void deleteTrackFromCloud(trackId).catch(() => undefined);

      if (
        activeSourceRef.current.kind === "track" &&
        activeSourceRef.current.trackId === trackId
      ) {
        stopAllAudio();
        solarisSynth.stopTrackBuffer();
        setActiveSource({ kind: "synth" });
        setActiveWaveformPeaks(undefined);
      }
      setTracks((prev) => {
        const target = prev.find((t) => t.id === trackId);
        if (target?.audioUrl && target.audioUrl.startsWith("blob:")) {
          URL.revokeObjectURL(target.audioUrl);
        }
        return prev.filter((t) => t.id !== trackId);
      });
    },
    [stopAllAudio, deleteTrackFromCloud, setTracks]
  );

  const handleToggleLoop = useCallback(() => {
    setIsLooping((prev) => !prev);
  }, []);

  const handleToggleCrossfade = useCallback(() => {
    setCrossfadeEnabled((prev) => !prev);
  }, []);

  const handleJumpToSynth = useCallback(() => {
    document
      .getElementById("sintetizador")
      ?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleBeforeGenerate = useCallback(() => {
    solarisSynth.unlockAudio();
  }, []);

  const handleDismissPlaybackError = useCallback(() => {
    setPlaybackError(null);
  }, []);

  return {
    activeSource,
    isThemePlaying,
    isLooping,
    crossfadeEnabled,
    volume,
    synthParams,
    activeAnalyser,
    activeWaveformPeaks,
    remixDraft,
    playlistAutoAdvance,
    canStepTrack,
    loadingTrackId,
    playbackError,
    setPlaybackError,
    activeGeneratedTrack,
    ensureTrackAudioReady,
    handleToggleThemePlay,
    handleSeekTrack,
    handleChangeVolume,
    handleChangeSynthParams,
    handleApplyPromptAndPlay,
    handleStopPreview,
    handlePreviewInstrument,
    handleToggleSynthPlayFromConsole,
    handleResetSynthParams,
    handleTrackGenerated,
    handleGalleryPlay,
    handleEditTrackInSynth,
    handleDeleteTrack,
    handleToggleLoop,
    handleToggleCrossfade,
    handleJumpToSynth,
    handleBeforeGenerate,
    handleDismissPlaybackError,
    handlePrevTrack,
    handleNextTrack,
    handleStartSequence,
    handleTogglePlaylistAutoAdvance,
  };
}
