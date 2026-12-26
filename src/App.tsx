import { AppHeader } from "./components/AppHeader";
import { FreeThemeGenerator } from "./components/FreeThemeGenerator";
import { PlayerBar } from "./components/PlayerBar";
import { SoundtrackGallery } from "./components/SoundtrackGallery";
import { SynthConsole } from "./components/SynthConsole";
import { useCloudLibrary } from "./hooks/useCloudLibrary";
import { useLocalLibrary } from "./hooks/useLocalLibrary";
import { useStudioPlayer } from "./hooks/useStudioPlayer";
import { useTrackDownloads } from "./hooks/useTrackDownloads";

export default function App() {
  const library = useLocalLibrary();
  const cloud = useCloudLibrary(library);
  const player = useStudioPlayer(library, cloud);
  const downloads = useTrackDownloads({
    tracksRef: library.tracksRef,
    ensureTrackAudioReady: player.ensureTrackAudioReady,
    setPlaybackError: player.setPlaybackError,
  });

  const { tracks, customPresets } = library;
  const {
    user,
    authReady,
    handleToggleFavorite,
    handleRenameTrack,
    isSyncingCloud,
    cloudSyncError,
    handleDismissCloudError,
    handleSignInGoogle,
    handleSignOutGoogle,
    handleSyncCloudNow,
    handleSaveCustomPreset,
    handleDeleteCustomPreset,
  } = cloud;
  const {
    activeSource,
    isThemePlaying,
    isLooping,
    crossfadeEnabled,
    volume,
    synthParams,
    activeAnalyser,
    activeWaveformPeaks,
    playlistAutoAdvance,
    canStepTrack,
    handlePrevTrack,
    handleNextTrack,
    handleStartSequence,
    handleTogglePlaylistAutoAdvance,
    remixDraft,
    loadingTrackId,
    playbackError,
    activeGeneratedTrack,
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
  } = player;
  const {
    downloadingStemsId,
    stemsProgressText,
    handleDownloadTrack,
    handleDownloadStems,
    handleDownloadMidi,
  } = downloads;

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      <AppHeader
        isThemePlaying={isThemePlaying}
        onToggleThemePlay={handleToggleThemePlay}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <FreeThemeGenerator
          synthParams={synthParams}
          isSynthActiveAndPlaying={
            activeSource.kind === "synth" && isThemePlaying
          }
          remixDraft={remixDraft}
          onToggleSynthPlay={handleToggleSynthPlayFromConsole}
          onJumpToSynth={handleJumpToSynth}
          onApplyPresetToSynth={handleChangeSynthParams}
          onApplyPromptAndPlay={handleApplyPromptAndPlay}
          onBeforeGenerate={handleBeforeGenerate}
          onTrackGenerated={handleTrackGenerated}
        />

        <SynthConsole
          params={synthParams}
          onChangeParams={handleChangeSynthParams}
          onPreviewInstrument={handlePreviewInstrument}
          onStopPreview={handleStopPreview}
          isSynthActiveAndPlaying={
            activeSource.kind === "synth" && isThemePlaying
          }
          onToggleSynthPlay={handleToggleSynthPlayFromConsole}
          onResetParams={handleResetSynthParams}
          customPresets={customPresets}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          isSignedIn={Boolean(user)}
        />

        <SoundtrackGallery
          tracks={tracks}
          activeSource={activeSource}
          isThemePlaying={isThemePlaying}
          loadingTrackId={loadingTrackId}
          downloadingStemsId={downloadingStemsId}
          stemsProgressText={stemsProgressText}
          playbackError={playbackError}
          authReady={authReady}
          user={user}
          isSyncingCloud={isSyncingCloud}
          cloudSyncError={cloudSyncError}
          onDismissCloudError={handleDismissCloudError}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOutGoogle={() => void handleSignOutGoogle()}
          onSyncCloudNow={handleSyncCloudNow}
          onDismissError={handleDismissPlaybackError}
          onPlayTrack={handleGalleryPlay}
          onEditInSynth={handleEditTrackInSynth}
          onDownloadTrack={handleDownloadTrack}
          onDownloadMidi={handleDownloadMidi}
          onDownloadStems={handleDownloadStems}
          onDeleteTrack={handleDeleteTrack}
          playlistAutoAdvance={playlistAutoAdvance}
          onToggleFavorite={handleToggleFavorite}
          onRenameTrack={handleRenameTrack}
          onStartSequence={handleStartSequence}
        />
      </main>

      <footer className="border-t border-white/10 py-5 px-6">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Estúdio Musical · Síntese e Exportação no Navegador</span>
          <span>MP3 · FLAC · Opus · WAV · MIDI · Stems (.zip)</span>
        </div>
      </footer>

      <PlayerBar
        isPlaying={isThemePlaying}
        onTogglePlay={handleToggleThemePlay}
        activeSource={activeSource}
        activeTrack={activeGeneratedTrack}
        tempoBpm={synthParams.tempoBpm}
        analyser={activeAnalyser}
        volume={volume}
        onChangeVolume={handleChangeVolume}
        isLooping={isLooping}
        onToggleLoop={handleToggleLoop}
        crossfadeEnabled={crossfadeEnabled}
        onToggleCrossfade={handleToggleCrossfade}
        waveformPeaks={activeWaveformPeaks}
        playlistAutoAdvance={playlistAutoAdvance}
        onTogglePlaylistAutoAdvance={handleTogglePlaylistAutoAdvance}
        canStepTrack={canStepTrack}
        onPrevTrack={handlePrevTrack}
        onNextTrack={handleNextTrack}
        onSeekTrack={handleSeekTrack}
      />
    </div>
  );
}
