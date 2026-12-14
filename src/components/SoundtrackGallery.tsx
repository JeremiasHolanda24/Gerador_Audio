import { memo } from "react";
import type { User } from "firebase/auth";
import {
  Cloud,
  Disc3,
  Download,
  FileMusic,
  FolderArchive,
  Loader2,
  LogIn,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { SYNTH_TIMBRES } from "../data/presets";
import { ActiveThemeSource, GeneratedTrack } from "../types/solaris";
import { TrackCoverArt } from "./TrackCoverArt";

interface SoundtrackGalleryProps {
  tracks: GeneratedTrack[];
  activeSource: ActiveThemeSource;
  isThemePlaying: boolean;
  loadingTrackId: string | null;
  downloadingStemsId: string | null;
  stemsProgressText: string | null;
  playbackError: string | null;
  authReady: boolean;
  user: User | null;
  isSyncingCloud: boolean;
  cloudSyncError: string | null;
  onDismissCloudError: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSyncCloudNow: () => void;
  onDismissError: () => void;
  onPlayTrack: (trackId: string) => void;
  onEditInSynth: (trackId: string) => void;
  onDownloadTrack: (trackId: string) => void;
  onDownloadMidi: (trackId: string) => void;
  onDownloadStems: (trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
}

export const SoundtrackGallery = memo(function SoundtrackGallery({
  tracks,
  activeSource,
  isThemePlaying,
  loadingTrackId,
  downloadingStemsId,
  stemsProgressText,
  playbackError,
  authReady,
  user,
  isSyncingCloud,
  cloudSyncError,
  onDismissCloudError,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncCloudNow,
  onDismissError,
  onPlayTrack,
  onEditInSynth,
  onDownloadTrack,
  onDownloadMidi,
  onDownloadStems,
  onDeleteTrack,
}: SoundtrackGalleryProps) {
  const formatBytes = (bytes: number): string => {
    if (!bytes) return "Áudio otimizado";
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(2)} MB`;
    return `${Math.round(bytes / 1024)} KB`;
  };

  return (
    <section
      id="galeria-sonora"
      className="rounded-xl border border-white/10 bg-[#0E131E] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Histórico Local e Nuvem
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
            Galeria de Músicas Criadas
          </h2>
          <p className="text-sm text-slate-300">
            Suas faixas ficam salvas para reprodução imediata, exportação em
            áudio, partitura MIDI (.mid) ou instrumentos separados (Stems .zip).
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
          {tracks.length}{" "}
          {tracks.length === 1 ? "faixa salva" : "faixas salvas"}
        </div>
      </div>

      {/* Google Account Cloud Sync Strip */}
      <div className="rounded-lg border border-white/10 bg-[#07090E]/75 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Cloud
            className={`w-4 h-4 shrink-0 ${
              user ? "text-sky-400" : "text-slate-400"
            }`}
          />
          {!authReady ? (
            <span className="text-xs text-slate-400">
              Verificando conta na nuvem...
            </span>
          ) : user ? (
            <div className="min-w-0 text-xs text-slate-200 truncate">
              <span className="font-semibold text-slate-100">
                {user.displayName || user.email || "Conta Google"}
              </span>
              <span className="text-slate-500 mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="text-sky-300">Conectado à nuvem</span>
            </div>
          ) : (
            <span className="text-xs text-slate-300 leading-relaxed">
              Sincronize suas músicas e presets entre dispositivos com sua conta
              Google.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {authReady && !user && (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar com Google</span>
            </button>
          )}
          {authReady && user && (
            <>
              <button
                type="button"
                disabled={isSyncingCloud}
                onClick={onSyncCloudNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {isSyncingCloud ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sincronizando...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sincronizar Agora</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onSignOutGoogle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-slate-300 hover:text-white hover:border-white/30 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </>
          )}
        </div>
      </div>

      {cloudSyncError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-400/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-200 flex items-center justify-between gap-3"
        >
          <span>{cloudSyncError}</span>
          <button
            type="button"
            onClick={onDismissCloudError}
            aria-label="Fechar aviso de sincronização"
            className="p-1 rounded text-amber-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {playbackError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{playbackError}</span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Fechar aviso de erro"
            className="p-1 rounded text-rose-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {tracks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/15 bg-[#07090E]/50 px-6 py-12 text-center space-y-2">
          <Disc3 className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-medium text-slate-200">
            Nenhuma música salva ainda
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Use o criador acima para gerar sua primeira música em MP3, FLAC, Opus
            ou WAV — ela ficará salva aqui com reprodução imediata.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {tracks.map((track) => {
            const isSelected =
              activeSource.kind === "track" &&
              activeSource.trackId === track.id;
            const isPlayingThis = isSelected && isThemePlaying;
            const isPreparing = loadingTrackId === track.id;
            const isExportingStems = downloadingStemsId === track.id;
            const timbreName =
              SYNTH_TIMBRES.find((t) => t.id === track.timbre)?.name ??
              "Cordas Analógicas";

            return (
              <div
                key={track.id}
                className="py-5 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-white/10 bg-[#131A29] shrink-0">
                    <TrackCoverArt
                      title={track.title}
                      timbre={track.timbre}
                      bpm={track.bpm}
                      coverSeed={track.coverSeed}
                      progressionIndex={track.synthParams?.progressionIndex}
                      size="sm"
                      className="w-full h-full"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-semibold text-slate-100 truncate">
                      {track.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                      <span>{track.engineLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{timbreName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{track.durationSeconds}s</span>
                      <span aria-hidden="true">·</span>
                      <span>{track.bpm} BPM</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {formatBytes(track.byteLength)}
                        {track.savingsPercent && track.savingsPercent > 0
                          ? ` (-${track.savingsPercent}%)`
                          : ""}
                      </span>
                      {track.cachedInDb && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">Em cache</span>
                        </>
                      )}
                      {track.syncedInCloud && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300">Na nuvem</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{track.createdAt}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 max-w-2xl leading-relaxed">
                      {track.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isPreparing}
                    onClick={() => onPlayTrack(track.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                      isPlayingThis
                        ? "bg-amber-500 text-slate-950"
                        : "bg-white/10 hover:bg-white/15 text-slate-100"
                    }`}
                  >
                    {isPreparing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Preparando...</span>
                      </>
                    ) : isPlayingThis ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Ouvir</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditInSynth(track.id)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-sky-400/35 text-sky-200 hover:bg-sky-500/15 hover:border-sky-400/60 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Editar no Sintetizador</span>
                  </button>

                  <button
                    type="button"
                    disabled={isPreparing}
                    onClick={() => onDownloadTrack(track.id)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 text-slate-200 hover:border-white/30 disabled:opacity-50 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      Baixar {(track.fileExtension ?? "mp3").toUpperCase()}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadMidi(track.id)}
                    title="Exportar partitura e notas desta faixa em arquivo MIDI (.mid)"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-slate-200 hover:border-sky-400/50 hover:text-sky-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileMusic className="w-3.5 h-3.5" />
                    <span>MIDI (.mid)</span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(downloadingStemsId)}
                    onClick={() => onDownloadStems(track.id)}
                    title="Baixar cada instrumento separado em um arquivo .zip"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500/35 text-amber-200 hover:bg-amber-500/15 disabled:opacity-50 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {isExportingStems ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{stemsProgressText || "Gerando Stems..."}</span>
                      </>
                    ) : (
                      <>
                        <FolderArchive className="w-3.5 h-3.5" />
                        <span>Stems (.zip)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTrack(track.id)}
                    aria-label={`Remover faixa ${track.title}`}
                    title="Remover do histórico"
                    className="inline-flex items-center justify-center p-2 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 hover:border-rose-400/40 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
