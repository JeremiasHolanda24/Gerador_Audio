import { useEffect, useRef, useState } from "react";
import {
  loadSavedPresetsFromStorage,
  loadSavedTracksFromStorage,
  persistPresets,
  persistTracks,
} from "../lib/trackStorage";
import { CustomSynthPreset, GeneratedTrack } from "../types/solaris";

/** Faixas e presets guardados no navegador. */
export function useLocalLibrary() {
  const [tracks, setTracks] = useState<GeneratedTrack[]>(() =>
    loadSavedTracksFromStorage()
  );
  const [customPresets, setCustomPresets] = useState<CustomSynthPreset[]>(() =>
    loadSavedPresetsFromStorage()
  );

  const tracksRef = useRef<GeneratedTrack[]>(tracks);
  tracksRef.current = tracks;
  const customPresetsRef = useRef<CustomSynthPreset[]>(customPresets);
  customPresetsRef.current = customPresets;

  useEffect(() => {
    persistTracks(tracks);
  }, [tracks]);

  useEffect(() => {
    persistPresets(customPresets);
  }, [customPresets]);

  return {
    tracks,
    setTracks,
    tracksRef,
    customPresets,
    setCustomPresets,
    customPresetsRef,
  };
}

export type LocalLibrary = ReturnType<typeof useLocalLibrary>;
