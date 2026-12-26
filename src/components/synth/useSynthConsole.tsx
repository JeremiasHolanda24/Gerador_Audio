import { useEffect, useMemo, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { buildDefaultBassStepIndices, buildDefaultDrumPattern, buildDefaultMelodyStepIndices, buildDefaultSectionTimeline, buildMelodySequence, CHORD_PROGRESSIONS, THEME_PRESETS } from "../../data/presets";
import { ArrangementSectionId, CustomDrumPattern, CustomSynthPreset, PreviewInstrumentId, SectionTimelineMap } from "../../types/solaris";
import { STORAGE_KEY, SynthConsoleProps } from "./synthConsoleData";

export function useSynthConsole({
  params,
  onChangeParams,
  onPreviewInstrument,
  onStopPreview,
  isSynthActiveAndPlaying,
  onToggleSynthPlay,
  onResetParams,
  customPresets: propCustomPresets,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  isSignedIn = false,
}: SynthConsoleProps) {
  const [studioMode, setStudioMode] = useState<"easy" | "advanced">("easy");
  const [sequencerTab, setSequencerTab] = useState<"melody" | "bass">("melody");
  const [presetName, setPresetName] = useState<string>("");
  const [localPresets, setLocalPresets] = useState<CustomSynthPreset[]>([]);
  const [auditioningId, setAuditioningId] =
    useState<PreviewInstrumentId | null>(null);
  const auditionTimerRef = useRef<number | null>(null);

  const customPresets = propCustomPresets ?? localPresets;

  useEffect(() => {
    if (!propCustomPresets) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CustomSynthPreset[];
          if (Array.isArray(parsed)) {
            setLocalPresets(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    return () => {
      if (auditionTimerRef.current !== null) {
        window.clearTimeout(auditionTimerRef.current);
      }
    };
  }, [propCustomPresets]);

  const triggerAudition = (
    instrument: PreviewInstrumentId,
    forceRestart = false
  ) => {
    if (!forceRestart && auditioningId === instrument) {
      if (auditionTimerRef.current !== null) {
        window.clearTimeout(auditionTimerRef.current);
        auditionTimerRef.current = null;
      }
      setAuditioningId(null);
      onStopPreview();
      return;
    }

    onPreviewInstrument(instrument);
    setAuditioningId(instrument);
    if (auditionTimerRef.current !== null) {
      window.clearTimeout(auditionTimerRef.current);
    }
    auditionTimerRef.current = window.setTimeout(() => {
      auditionTimerRef.current = null;
      setAuditioningId(null);
    }, 2300);
  };

  const soloedList = params.soloedInstruments ?? [];
  const mutedList = params.mutedInstruments ?? [];
  const hasAnySolo = soloedList.length > 0;
  const hasSoloOrMute = hasAnySolo || mutedList.length > 0;

  const toggleSoloInstrument = (instrument: PreviewInstrumentId) => {
    const exists = soloedList.includes(instrument);
    const nextSolo = exists
      ? soloedList.filter((id) => id !== instrument)
      : [...soloedList, instrument];
    const nextMuted = exists
      ? mutedList
      : mutedList.filter((id) => id !== instrument);
    onChangeParams({
      soloedInstruments: nextSolo,
      mutedInstruments: nextMuted,
    });
  };

  const toggleMuteInstrument = (instrument: PreviewInstrumentId) => {
    const exists = mutedList.includes(instrument);
    const nextMuted = exists
      ? mutedList.filter((id) => id !== instrument)
      : [...mutedList, instrument];
    const nextSolo = exists
      ? soloedList
      : soloedList.filter((id) => id !== instrument);
    onChangeParams({
      mutedInstruments: nextMuted,
      soloedInstruments: nextSolo,
    });
  };

  const clearSoloMute = () => {
    onChangeParams({ soloedInstruments: [], mutedInstruments: [] });
  };

  const renderSoloMuteControls = (
    instrument: PreviewInstrumentId,
    label: string
  ) => {
    const isSoloed = soloedList.includes(instrument);
    const isMuted = mutedList.includes(instrument);
    return (
      <div className="inline-flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => toggleSoloInstrument(instrument)}
          aria-pressed={isSoloed}
          title={isSoloed ? `Remover solo de ${label}` : `Ouvir só ${label} (Solo)`}
          className={`px-1.5 py-0.5 rounded text-[11px] font-bold border transition-colors ${
            isSoloed
              ? "bg-sky-400 border-sky-300 text-slate-950"
              : "bg-[#07090E]/80 border-white/15 text-slate-400 hover:text-sky-300 hover:border-sky-400/50"
          }`}
        >
          S
        </button>
        <button
          type="button"
          onClick={() => toggleMuteInstrument(instrument)}
          aria-pressed={isMuted}
          title={isMuted ? `Reativar ${label}` : `Silenciar ${label} (Mudo)`}
          className={`px-1.5 py-0.5 rounded text-[11px] font-bold border transition-colors ${
            isMuted
              ? "bg-rose-500/90 border-rose-400 text-white"
              : "bg-[#07090E]/80 border-white/15 text-slate-400 hover:text-rose-300 hover:border-rose-400/50"
          }`}
        >
          M
        </button>
      </div>
    );
  };

  const renderAdvAuditionBtn = (
    instrument: PreviewInstrumentId,
    title: string,
    accent: "amber" | "sky"
  ) => {
    const active = auditioningId === instrument;
    return (
      <div className="inline-flex items-center gap-1.5">
        {renderSoloMuteControls(instrument, title)}
        <button
          type="button"
          onClick={() => triggerAudition(instrument)}
          title={active ? `Parar prévia de ${title}` : `Testar ${title}`}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
            active
              ? accent === "sky"
                ? "bg-sky-500/25 border-sky-400 text-sky-200"
                : "bg-amber-500/25 border-amber-400 text-amber-200"
              : "bg-[#0E131E] border-white/10 text-slate-300 hover:border-white/30 hover:text-white"
          }`}
        >
          <Volume2 className={`w-3 h-3 ${active ? "animate-pulse" : ""}`} />
          <span>{active ? "Parar" : "Testar"}</span>
        </button>
      </div>
    );
  };

  const persistPresets = (next: CustomSynthPreset[]) => {
    setLocalPresets(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;

    const item: CustomSynthPreset = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      createdAt: new Date().toLocaleDateString("pt-BR"),
      params: { ...params },
    };

    if (onSaveCustomPreset) {
      onSaveCustomPreset(item);
    } else {
      persistPresets([item, ...localPresets].slice(0, 8));
    }
    setPresetName("");
  };

  const handleDeletePreset = (id: string) => {
    if (onDeleteCustomPreset) {
      onDeleteCustomPreset(id);
    } else {
      persistPresets(localPresets.filter((p) => p.id !== id));
    }
  };

  const activeTimeline: SectionTimelineMap =
    params.sectionTimeline ?? buildDefaultSectionTimeline("progressive");

  const toggleTimelineCell = (
    sectionId: ArrangementSectionId,
    instrument: PreviewInstrumentId
  ) => {
    const base: SectionTimelineMap = params.sectionTimeline
      ? {
          A: [...params.sectionTimeline.A],
          B: [...params.sectionTimeline.B],
          climax: [...params.sectionTimeline.climax],
          bridge: [...params.sectionTimeline.bridge],
        }
      : buildDefaultSectionTimeline("progressive");

    const list = base[sectionId];
    const has = list.includes(instrument);
    base[sectionId] = has
      ? list.filter((id) => id !== instrument)
      : [...list, instrument];
    onChangeParams({ sectionTimeline: base });
  };

  const expandBoolRowTo16 = (
    row: boolean[] | undefined,
    fallback: boolean[]
  ): boolean[] => {
    if (Array.isArray(row) && row.length === 16) return [...row];
    if (Array.isArray(row) && row.length === 8) {
      const out = new Array<boolean>(16).fill(false);
      for (let i = 0; i < 8; i++) out[i * 2] = Boolean(row[i]);
      return out;
    }
    return [...fallback];
  };

  const expandNoteRowTo16 = (
    row: number[] | undefined,
    fallback: number[]
  ): number[] => {
    if (Array.isArray(row) && row.length === 16) return [...row];
    if (Array.isArray(row) && row.length === 8) {
      const out = new Array<number>(16).fill(-1);
      for (let i = 0; i < 8; i++) out[i * 2] = row[i] ?? -1;
      return out;
    }
    return [...fallback];
  };

  const defaultDrumForStyle = buildDefaultDrumPattern(params.rhythmStyle);
  const currentDrumPattern: CustomDrumPattern = {
    kick: expandBoolRowTo16(
      params.customDrumPattern?.kick,
      defaultDrumForStyle.kick
    ),
    snare: expandBoolRowTo16(
      params.customDrumPattern?.snare,
      defaultDrumForStyle.snare
    ),
    hat: expandBoolRowTo16(
      params.customDrumPattern?.hat,
      defaultDrumForStyle.hat
    ),
  };

  const toggleDrumStep = (
    lane: keyof CustomDrumPattern,
    stepIdx: number
  ) => {
    const nextLane = [...currentDrumPattern[lane]];
    nextLane[stepIdx] = !nextLane[stepIdx];
    onChangeParams({
      useCustomDrumPattern: true,
      customDrumPattern: {
        ...currentDrumPattern,
        [lane]: nextLane,
      },
    });
  };

  const currentScalePool =
    CHORD_PROGRESSIONS[
      ((params.progressionIndex % CHORD_PROGRESSIONS.length) +
        CHORD_PROGRESSIONS.length) %
        CHORD_PROGRESSIONS.length
    ].scalePool;

  const currentMelodySteps: number[] = expandNoteRowTo16(
    params.customMelodySteps,
    buildDefaultMelodyStepIndices(
      params.progressionIndex,
      params.arpPatternMode,
      params.melodySeed
    )
  );

  const toggleMelodyCell = (stepIdx: number, noteIdx: number) => {
    const next = [...currentMelodySteps];
    next[stepIdx] = next[stepIdx] === noteIdx ? -1 : noteIdx;
    onChangeParams({
      useCustomMelodySteps: true,
      customMelodySteps: next,
    });
  };

  const currentBassSteps: number[] = expandNoteRowTo16(
    params.customBassSteps,
    buildDefaultBassStepIndices(params.rhythmStyle, params.melodySeed)
  );

  const toggleBassCell = (stepIdx: number, noteIdx: number) => {
    const next = [...currentBassSteps];
    next[stepIdx] = next[stepIdx] === noteIdx ? -1 : noteIdx;
    onChangeParams({
      useCustomBassSteps: true,
      customBassSteps: next,
    });
  };

  const handleSurpriseCombination = () => {
    const randomPreset =
      THEME_PRESETS[Math.floor(Math.random() * THEME_PRESETS.length)];
    onChangeParams({
      ...randomPreset.synthConfig,
      melodySeed: params.melodySeed + 1,
    });
  };

  const motifNotes = useMemo(
    () =>
      studioMode === "advanced"
        ? buildMelodySequence(
            params.progressionIndex,
            params.arpPatternMode,
            params.melodySeed
          )
        : [],
    [studioMode, params.progressionIndex, params.arpPatternMode, params.melodySeed]
  );

  return {
    params,
    onChangeParams,
    onPreviewInstrument,
    onStopPreview,
    isSynthActiveAndPlaying,
    onToggleSynthPlay,
    onResetParams,
    isSignedIn,
    studioMode,
    setStudioMode,
    sequencerTab,
    setSequencerTab,
    presetName,
    setPresetName,
    localPresets,
    setLocalPresets,
    auditioningId,
    setAuditioningId,
    auditionTimerRef,
    customPresets,
    triggerAudition,
    soloedList,
    mutedList,
    hasAnySolo,
    hasSoloOrMute,
    toggleSoloInstrument,
    toggleMuteInstrument,
    clearSoloMute,
    renderSoloMuteControls,
    renderAdvAuditionBtn,
    persistPresets,
    handleSavePreset,
    handleDeletePreset,
    activeTimeline,
    toggleTimelineCell,
    expandBoolRowTo16,
    expandNoteRowTo16,
    defaultDrumForStyle,
    currentDrumPattern,
    toggleDrumStep,
    currentScalePool,
    currentMelodySteps,
    toggleMelodyCell,
    currentBassSteps,
    toggleBassCell,
    handleSurpriseCombination,
    motifNotes,
  };
}

export type SynthController = ReturnType<typeof useSynthConsole>;
