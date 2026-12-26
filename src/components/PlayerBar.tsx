import { memo, useEffect, useState } from "react";
import {
  AudioLines,
  ListMusic,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
} from "lucide-react";
import { solarisSynth } from "../audio/solarisSynthEngine";
import { ActiveThemeSource, GeneratedTrack } from "../types/solaris";
import { AudioSpectrumCanvas } from "./AudioSpectrumCanvas";
import { WaveformScrubber } from "./WaveformScrubber";

interface PlayerBarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  activeSource: ActiveThemeSource;
  activeTrack: GeneratedTrack | null;
  tempoBpm: number;
  analyser: AnalyserNode | null;
  volume: number;
  onChangeVolume: (vol: number) => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  crossfadeEnabled: boolean;
  onToggleCrossfade: () => void;
  playlistAutoAdvance: boolean;
  onTogglePlaylistAutoAdvance: () => void;
  canStepTrack: boolean;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  waveformPeaks?: number[];
  onSeekTrack: (seconds: number) => void;
}

function formatClockTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const TrackProgressSection = memo(function TrackProgressSection({
  waveformPeaks,
  fallbackDuration,
  onSeekTrack,
}: {
  waveformPeaks?: number[];
  fallbackDuration: number;
  onSeekTrack: (seconds: number) => void;
}) {
  const [progress, setProgress] = useState<{
    currentSec: number;
    durationSec: number;
  }>(() => solarisSynth.getTrackProgressSnapshot());

  useEffect(() => {
    return solarisSynth.subscribeTrackProgress((currentSec, durationSec) => {
      setProgress((prev) =>
        Math.abs(prev.currentSec - currentSec) < 0.08 &&
        Math.abs(prev.durationSec - durationSec) < 0.01
          ? prev
          : { currentSec, durationSec }
      );
    });
  }, []);

  const effectiveDuration =
    progress.durationSec > 0 ? progress.durationSec : fallbackDuration;

  if (effectiveDuration <= 0) {
    return null;
  }

  return (
    <div className="hidden sm:flex items-center gap-2.5 flex-1 min-w-0">
      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
        {formatClockTime(progress.currentSec)}
      </span>
      <WaveformScrubber
        peaks={waveformPeaks}
        currentTime={progress.currentSec}
        duration={effectiveDuration}
        onSeek={onSeekTrack}
        height={34}
      />
      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
        {formatClockTime(effectiveDuration)}
      </span>
    </div>
  );
});

export const PlayerBar = memo(function PlayerBar({
  isPlaying,
  onTogglePlay,
  activeSource,
  activeTrack,
  tempoBpm,
  analyser,
  volume,
  onChangeVolume,
  isLooping,
  onToggleLoop,
  crossfadeEnabled,
  onToggleCrossfade,
  playlistAutoAdvance,
  onTogglePlaylistAutoAdvance,
  canStepTrack,
  onPrevTrack,
  onNextTrack,
  waveformPeaks,
  onSeekTrack,
}: PlayerBarProps) {
  const isTrackMode = activeSource.kind === "track" && activeTrack !== null;
  const activeTitle = isTrackMode
    ? activeTrack.title
    : "Sintetizador do Estúdio";
  const activeMeta = isTrackMode
    ? `${activeTrack.engineLabel} · ${activeTrack.bpm} BPM`
    : `Ao vivo · ${tempoBpm} BPM`;

  return (
    <aside
      aria-label="Reprodutor de música do estúdio"
      className="sticky bottom-0 z-30 border-t border-white/10 bg-[#07090E]/95 backdrop-blur-md"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          {isTrackMode && canStepTrack && (
            <button
              type="button"
              onClick={onPrevTrack}
              aria-label="Faixa anterior"
              title="Faixa anterior"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors shrink-0"
            >
              <SkipBack className="w-3.5 h-3.5 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausar música" : "Tocar música"}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          {isTrackMode && canStepTrack && (
            <button
              type="button"
              onClick={onNextTrack}
              aria-label="Próxima faixa"
              title="Próxima faixa"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1 sm:max-w-[220px]">
          <div className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
            {activeTitle}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
            {activeMeta}
          </div>
        </div>

        {isTrackMode ? (
          <TrackProgressSection
            waveformPeaks={waveformPeaks}
            fallbackDuration={activeTrack.durationSeconds}
            onSeekTrack={onSeekTrack}
          />
        ) : (
          <div className="hidden md:block flex-1 min-w-[140px] max-w-[360px]">
            <AudioSpectrumCanvas
              analyser={analyser}
              isPlaying={isPlaying}
              height={28}
            />
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {isTrackMode && canStepTrack && (
            <button
              type="button"
              onClick={onTogglePlaylistAutoAdvance}
              aria-pressed={playlistAutoAdvance}
              title={
                playlistAutoAdvance
                  ? "Fila contínua ligada: avança automaticamente para a próxima faixa"
                  : "Fila contínua desligada"
              }
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                playlistAutoAdvance
                  ? "border-amber-400/55 bg-amber-500/15 text-amber-200"
                  : "border-white/10 text-slate-400 hover:text-white"
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span>Fila Contínua</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCrossfade}
            aria-pressed={crossfadeEnabled}
            title={
              crossfadeEnabled
                ? "Transição suave (Crossfade) ligada ao trocar de música"
                : "Transição suave (Crossfade) desligada"
            }
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              crossfadeEnabled
                ? "border-amber-400/55 bg-amber-500/15 text-amber-200"
                : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <AudioLines className="w-3.5 h-3.5" />
            <span>Crossfade</span>
          </button>

          {isTrackMode && (
            <button
              type="button"
              onClick={onToggleLoop}
              aria-pressed={isLooping}
              title={
                isLooping
                  ? "Repetir esta música ligado"
                  : "Repetir esta música desligado"
              }
              className={`p-2 rounded-lg border transition-colors shrink-0 ${
                isLooping
                  ? "border-sky-400/60 bg-sky-500/15 text-sky-300"
                  : "border-white/10 text-slate-400 hover:text-white"
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 w-24">
            <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="Volume principal"
              className="w-full solaris-slider"
            />
          </div>
        </div>
      </div>
    </aside>
  );
});
