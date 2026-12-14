import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Dices,
  FileMusic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { downloadMidiTrackFile } from "../audio/midiExporter";
import {
  ARP_PATTERN_MODES,
  buildDefaultBassStepIndices,
  buildDefaultDrumPattern,
  buildDefaultMelodyStepIndices,
  buildDefaultSectionTimeline,
  buildMelodySequence,
  CHORD_PROGRESSIONS,
  DEFAULT_SYNTH_PARAMS,
  MELODY_DENSITIES,
  RHYTHM_STYLES,
  SECTION_TIMELINE_META,
  STUDIO_FINISHES,
  SYNTH_TIMBRES,
  THEME_PRESETS,
  TIMELINE_INSTRUMENT_IDS,
} from "../data/presets";
import {
  ArrangementSectionId,
  CustomDrumPattern,
  CustomSynthPreset,
  PreviewInstrumentId,
  SectionTimelineMap,
  SynthParams,
} from "../types/solaris";

const STORAGE_KEY = "solaris_custom_presets_v1";

const TIMELINE_LABELS: Record<PreviewInstrumentId, string> = {
  piano: "Piano",
  violin: "Violino",
  acousticGuitar: "Violão",
  flute: "Flauta",
  guitar: "Guitarra",
  bass: "Baixo",
  drums: "Bateria",
  pad: "Base Synth",
  arp: "Arpejo",
  sub: "Subgrave",
  wind: "Brisa",
  sonar: "Ecos",
};

interface SynthConsoleProps {
  params: SynthParams;
  onChangeParams: (next: Partial<SynthParams>) => void;
  onPreviewInstrument: (instrument: PreviewInstrumentId) => void;
  onStopPreview: () => void;
  isSynthActiveAndPlaying: boolean;
  onToggleSynthPlay: () => void;
  onResetParams: () => void;
  customPresets?: CustomSynthPreset[];
  onSaveCustomPreset?: (preset: CustomSynthPreset) => void;
  onDeleteCustomPreset?: (id: string) => void;
  isSignedIn?: boolean;
}

interface BeginnerInstrumentCard {
  key: keyof Pick<
    SynthParams,
    | "pianoGain"
    | "violinGain"
    | "acousticGuitarGain"
    | "fluteGain"
    | "guitarGain"
    | "bassGain"
    | "drumsGain"
    | "synthPadMix"
  >;
  previewKey: PreviewInstrumentId;
  label: string;
  role: string;
  defaultOnValue: number;
  accentClass: string;
}

const BEGINNER_INSTRUMENTS: BeginnerInstrumentCard[] = [
  {
    key: "pianoGain",
    previewKey: "piano",
    label: "Piano",
    role: "Faz os acordes principais que dão emoção à música.",
    defaultOnValue: 0.56,
    accentClass: "text-amber-400",
  },
  {
    key: "violinGain",
    previewKey: "violin",
    label: "Violino",
    role: "Toca notas longas e expressivas com som de arco.",
    defaultOnValue: 0.5,
    accentClass: "text-amber-400",
  },
  {
    key: "fluteGain",
    previewKey: "flute",
    label: "Flauta Etérea",
    role: "Melodia aérea e suave com vibrato expressivo.",
    defaultOnValue: 0.46,
    accentClass: "text-amber-400",
  },
  {
    key: "acousticGuitarGain",
    previewKey: "acousticGuitar",
    label: "Violão",
    role: "Dedilhado leve e acolhedor no meio da harmonia.",
    defaultOnValue: 0.52,
    accentClass: "text-amber-400",
  },
  {
    key: "guitarGain",
    previewKey: "guitar",
    label: "Guitarra Limpa",
    role: "Power chords e riffs elétricos limpos, zero distorção.",
    defaultOnValue: 0.6,
    accentClass: "text-sky-400",
  },
  {
    key: "bassGain",
    previewKey: "bass",
    label: "Baixo Elétrico",
    role: "Linha de groove encorpada que sustenta o ritmo.",
    defaultOnValue: 0.56,
    accentClass: "text-sky-400",
  },
  {
    key: "drumsGain",
    previewKey: "drums",
    label: "Bateria Dinâmica",
    role: "Muda conforme o estilo escolhido (Rock, Eletrônica, Lo-Fi...).",
    defaultOnValue: 0.64,
    accentClass: "text-sky-400",
  },
  {
    key: "synthPadMix",
    previewKey: "pad",
    label: "Base de Sintetizador",
    role: "Camada contínua de acordes que preenche a harmonia.",
    defaultOnValue: 0.72,
    accentClass: "text-sky-400",
  },
];

function describeTempo(bpm: number): string {
  if (bpm <= 60) return "Bem lenta e calma";
  if (bpm <= 74) return "Ritmo suave";
  if (bpm <= 88) return "Ritmo equilibrado";
  if (bpm <= 106) return "Animada";
  return "Bem rápida e frenética";
}

function describeBrightness(hz: number): string {
  if (hz < 700) return "Bem suave e abafado";
  if (hz < 1400) return "Aveludado";
  if (hz < 2400) return "Equilibrado";
  return "Brilhante e aberto";
}

function describeSpace(reverb: number): string {
  if (reverb < 0.25) return "Som seco e próximo";
  if (reverb < 0.6) return "Eco moderado";
  return "Sala ampla com cauda longa";
}

export const SynthConsole = memo(function SynthConsole({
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

  return (
    <section
      id="sintetizador"
      className="rounded-xl border border-white/10 bg-[#0E131E] p-6 sm:p-8 space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-white/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
            Passo 2 · Escolha os Instrumentos e o Ritmo
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 text-balance">
            {studioMode === "easy"
              ? "Monte sua Música sem Complicação"
              : "Escultura Sonora, Instrumentos e Melodia"}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {studioMode === "easy"
              ? "Clique em Testar Som para ouvir qualquer instrumento sozinho, ligue os que gostar e aperte Ouvir Agora para escutar tudo junto."
              : "Controle cada instrumento em tempo real — guitarra limpa, baixo elétrico, flauta etérea, violão, piano, violino, bateria multi-estilo e sintetizadores."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Alternar entre modo fácil e avançado"
            className="inline-flex items-center p-1 rounded-lg bg-[#07090E] border border-white/10"
          >
            <button
              type="button"
              onClick={() => setStudioMode("easy")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioMode === "easy"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Modo Fácil</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("advanced")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioMode === "advanced"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Modo Avançado</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrão</span>
          </button>

          <button
            type="button"
            onClick={onToggleSynthPlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            {isSynthActiveAndPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pausar Som</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Ouvir Agora</span>
              </>
            )}
          </button>
        </div>
      </div>

      {studioMode === "easy" ? (
        <div className="space-y-6">
          {/* Quick action helper strip */}
          <div className="rounded-lg border border-white/10 bg-[#07090E]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-300 leading-relaxed">
              Use <span className="text-sky-300 font-medium">Testar Som</span>{" "}
              para ouvir um instrumento sozinho antes de misturar com a banda.
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onChangeParams({
                    arpPatternMode: "cosmic-scatter",
                    melodySeed: params.melodySeed + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Trocar Melodia</span>
              </button>
              <button
                type="button"
                onClick={handleSurpriseCombination}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-200 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Mistura Surpresa</span>
              </button>
            </div>
          </div>

          {/* Beginner instrument cards */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-300">
                1. Teste e escolha os instrumentos da música (use <span className="text-sky-300">S</span> para Solo ou <span className="text-rose-300">M</span> para Silenciar)
              </div>
              {hasSoloOrMute && (
                <button
                  type="button"
                  onClick={clearSoloMute}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-colors"
                >
                  Limpar Solo / Silenciados
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {BEGINNER_INSTRUMENTS.map((inst) => {
                const value = params[inst.key];
                const isOn = value > 0.02;
                const isAuditioning = auditioningId === inst.previewKey;
                const isSoloed = soloedList.includes(inst.previewKey);
                const isMuted = mutedList.includes(inst.previewKey);
                const silencedByOtherSolo = hasAnySolo && !isSoloed;
                const effectivelyAudible = isOn && !isMuted && !silencedByOtherSolo;

                return (
                  <div
                    key={inst.key}
                    className={`rounded-lg border p-4 space-y-3 transition-colors ${
                      isSoloed
                        ? "bg-[#131A29] border-sky-400/75"
                        : effectivelyAudible
                          ? "bg-[#131A29] border-amber-400/45"
                          : "bg-[#07090E]/60 border-white/10 opacity-75"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-100">
                          {inst.label}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {inst.role}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = isOn ? 0 : inst.defaultOnValue;
                          onChangeParams({ [inst.key]: nextVal });
                          if (!isOn && !isSynthActiveAndPlaying) {
                            triggerAudition(inst.previewKey);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isOn
                            ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                            : "bg-white/10 text-slate-300 hover:bg-white/15"
                        }`}
                      >
                        {isOn ? "Ligado" : "Desligado"}
                      </button>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          {isMuted
                            ? "Silenciado"
                            : silencedByOtherSolo
                              ? "Em espera (Solo ativo)"
                              : "Volume"}
                        </span>
                        <span
                          className={`font-mono tabular-nums ${
                            effectivelyAudible ? inst.accentClass : "text-slate-500"
                          }`}
                        >
                          {Math.round(value * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={value}
                        onChange={(e) =>
                          onChangeParams({
                            [inst.key]: Number(e.target.value),
                          })
                        }
                        aria-label={`Volume de ${inst.label}`}
                        className="w-full solaris-slider"
                      />

                      <div className="pt-1 flex items-center gap-2">
                        {renderSoloMuteControls(inst.previewKey, inst.label)}
                        <button
                          type="button"
                          onClick={() => triggerAudition(inst.previewKey)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                            isAuditioning
                              ? "bg-sky-500/20 border-sky-400 text-sky-200"
                              : "bg-[#07090E]/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          <Volume2
                            className={`w-3.5 h-3.5 ${isAuditioning ? "animate-pulse" : ""}`}
                          />
                          <span>
                            {isAuditioning ? "Parar" : "Testar Som"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rhythm, Scale (8 tones), Density & Finish */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-300">
              2. Escolha o estilo da batida, o tom harmônico e a densidade das notas
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
                <div className="text-xs font-medium text-slate-200">
                  Estilo da Bateria / Ritmo
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RHYTHM_STYLES.map((style) => {
                    const active = params.rhythmStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => {
                          onChangeParams({ rhythmStyle: style.id });
                          if (!isSynthActiveAndPlaying) {
                            triggerAudition("drums", true);
                          }
                        }}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? "bg-[#131A29] border-sky-400/75 text-slate-100"
                            : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <div className="text-xs font-semibold">{style.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {style.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
                <div className="text-xs font-medium text-slate-200">
                  Densidade das Notas & Acabamento
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {MELODY_DENSITIES.map((dens) => {
                    const active = (params.melodyDensity ?? "balanced") === dens.id;
                    return (
                      <button
                        key={dens.id}
                        type="button"
                        onClick={() => onChangeParams({ melodyDensity: dens.id })}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? "bg-[#131A29] border-amber-400/75 text-slate-100"
                            : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <div className="text-xs font-semibold">{dens.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {dens.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {STUDIO_FINISHES.map((finish) => {
                    const active = params.studioFinish === finish.id;
                    return (
                      <button
                        key={finish.id}
                        type="button"
                        onClick={() =>
                          onChangeParams({ studioFinish: finish.id })
                        }
                        className={`text-left p-2 rounded-lg border transition-colors ${
                          active
                            ? "bg-[#131A29] border-sky-400/75 text-slate-100"
                            : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <div className="text-xs font-semibold">
                          {finish.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
              <div className="text-xs font-medium text-slate-200">
                Tom e Escala da Música (8 Progressões Harmônicas)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {CHORD_PROGRESSIONS.map((prog, index) => {
                  const active = params.progressionIndex === index;
                  return (
                    <button
                      key={prog.name}
                      type="button"
                      onClick={() => onChangeParams({ progressionIndex: index })}
                      className={`text-left p-2.5 rounded-lg border transition-colors ${
                        active
                          ? "bg-[#131A29] border-amber-400/75 text-slate-100"
                          : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{prog.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                        {prog.keyLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-300">
              3. Ajuste a sensação geral da música
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="easy-tempo"
                    className="text-slate-200 font-medium"
                  >
                    Velocidade da Música
                  </label>
                  <span className="font-mono tabular-nums text-amber-400">
                    {describeTempo(params.tempoBpm)}
                  </span>
                </div>
                <input
                  id="easy-tempo"
                  type="range"
                  min={48}
                  max={140}
                  step={1}
                  value={params.tempoBpm}
                  onChange={(e) =>
                    onChangeParams({ tempoBpm: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Esquerda deixa mais relaxante; direita deixa com mais energia.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="easy-brightness"
                    className="text-slate-200 font-medium"
                  >
                    Suavidade ou Brilho
                  </label>
                  <span className="font-mono tabular-nums text-amber-400">
                    {describeBrightness(params.filterCutoff)}
                  </span>
                </div>
                <input
                  id="easy-brightness"
                  type="range"
                  min={180}
                  max={4200}
                  step={10}
                  value={params.filterCutoff}
                  onChange={(e) =>
                    onChangeParams({ filterCutoff: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Controla se o som fica mais fechado e suave ou bem brilhante.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="easy-space"
                    className="text-slate-200 font-medium"
                  >
                    Tamanho do Espaço (Eco)
                  </label>
                  <span className="font-mono tabular-nums text-sky-400">
                    {describeSpace(params.reverbMix)}
                  </span>
                </div>
                <input
                  id="easy-space"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.reverbMix}
                  onChange={(e) =>
                    onChangeParams({ reverbMix: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Aumente para deixar os instrumentos com mais profundidade e eco.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Timbre & Chord Progression Selection */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Timbre Principal do Sintetizador
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SYNTH_TIMBRES.map((timbre) => {
                  const active = params.synthTimbre === timbre.id;
                  return (
                    <button
                      key={timbre.id}
                      type="button"
                      onClick={() => {
                        onChangeParams({ synthTimbre: timbre.id });
                        if (!isSynthActiveAndPlaying) {
                          triggerAudition("pad", true);
                        }
                      }}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? "bg-[#131A29] border-amber-400/75"
                          : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-100">
                        {timbre.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {timbre.detail}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Progressão Harmônica (8 Escalas)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHORD_PROGRESSIONS.map((prog, index) => {
                  const active = params.progressionIndex === index;
                  return (
                    <button
                      key={prog.name}
                      type="button"
                      onClick={() => onChangeParams({ progressionIndex: index })}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? "bg-[#131A29] border-sky-400/70"
                          : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {prog.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                        {prog.keyLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Melody, Density & Arpeggio Generator */}
          <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-300">
                  Desenho Melódico e Densidade Musical
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {ARP_PATTERN_MODES.map((mode) => {
                    const active = params.arpPatternMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onChangeParams({ arpPatternMode: mode.id })}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                          active
                            ? "bg-sky-500/20 text-sky-300 border-sky-400/60"
                            : "bg-[#0E131E] text-slate-300 border-white/10 hover:border-white/25"
                        }`}
                      >
                        {mode.name}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      onChangeParams({
                        arpPatternMode: "cosmic-scatter",
                        melodySeed: params.melodySeed + 1,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Sortear Nova Melodia</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {MELODY_DENSITIES.map((dens) => {
                  const active = (params.melodyDensity ?? "balanced") === dens.id;
                  return (
                    <button
                      key={dens.id}
                      type="button"
                      onClick={() => onChangeParams({ melodyDensity: dens.id })}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                        active
                          ? "bg-amber-500/20 text-amber-300 border-amber-400/60"
                          : "bg-[#0E131E] text-slate-300 border-white/10 hover:border-white/25"
                      }`}
                    >
                      Densidade: {dens.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1 lg:text-right">
              <div className="text-xs text-slate-400">
                {params.useCustomMelodySteps
                  ? "Melodia Manual (16 passos)"
                  : "Sequência Ativa (8 notas)"}
              </div>
              <div className="text-xs font-mono tabular-nums text-amber-300">
                {params.useCustomMelodySteps
                  ? currentMelodySteps
                      .map((idx) =>
                        idx >= 0
                          ? currentScalePool[idx % currentScalePool.length]?.label ?? "—"
                          : "—"
                      )
                      .join(" · ")
                  : motifNotes.map((n) => n.label).join(" · ")}
              </div>
            </div>
          </div>

          {/* Section Arrangement Timeline + Step Sequencer + MIDI Export */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Section Arrangement Timeline */}
            <div className="xl:col-span-6 rounded-lg border border-white/10 bg-[#07090E]/65 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Linha do Tempo por Parte da Música
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Escolha exatamente quais instrumentos entram em cada parte da faixa.
                  </p>
                </div>
                <span
                  className={`text-[11px] font-mono ${
                    params.sectionTimeline ? "text-amber-300" : "text-slate-400"
                  }`}
                >
                  {params.sectionTimeline ? "Timeline ativa" : "Modo automático"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      sectionTimeline: buildDefaultSectionTimeline("progressive"),
                    })
                  }
                  className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-amber-400/50 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Entrada Gradual
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      sectionTimeline: buildDefaultSectionTimeline("acoustic-intro"),
                    })
                  }
                  className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-amber-400/50 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Intro Acústica
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      sectionTimeline: buildDefaultSectionTimeline("full"),
                    })
                  }
                  className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-sky-400/50 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Banda Completa
                </button>
                {params.sectionTimeline && (
                  <button
                    type="button"
                    onClick={() => onChangeParams({ sectionTimeline: undefined })}
                    className="px-2.5 py-1 rounded-md border border-rose-400/30 text-[11px] text-rose-300 hover:bg-rose-500/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    Desligar Timeline
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="text-left font-medium py-1.5 pr-2">
                        Instrumento
                      </th>
                      {SECTION_TIMELINE_META.map((sec) => (
                        <th
                          key={sec.id}
                          title={sec.hint}
                          className="text-center font-medium py-1.5 px-1 whitespace-nowrap"
                        >
                          {sec.label.split(" ")[0]} {sec.label.split(" ")[1]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {TIMELINE_INSTRUMENT_IDS.map((instId) => (
                      <tr key={instId}>
                        <td className="py-1.5 pr-2 text-slate-300 font-medium whitespace-nowrap">
                          {TIMELINE_LABELS[instId]}
                        </td>
                        {SECTION_TIMELINE_META.map((sec) => {
                          const enabled = activeTimeline[sec.id].includes(instId);
                          return (
                            <td key={sec.id} className="py-1 px-1 text-center">
                              <button
                                type="button"
                                aria-pressed={enabled}
                                aria-label={`${TIMELINE_LABELS[instId]} em ${sec.label}`}
                                onClick={() => toggleTimelineCell(sec.id, instId)}
                                className={`w-full h-6 rounded border text-[10px] font-mono transition-colors ${
                                  enabled
                                    ? params.sectionTimeline
                                      ? "bg-amber-500/80 border-amber-400 text-slate-950 font-bold"
                                      : "bg-sky-500/35 border-sky-400/50 text-sky-100"
                                    : "bg-[#0E131E]/70 border-white/10 text-slate-600 hover:border-white/25"
                                }`}
                              >
                                {enabled ? "ON" : "—"}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Drum, Melody & Bass 16-Step Sequencer + Swing + MIDI Export */}
            <div className="xl:col-span-6 rounded-lg border border-white/10 bg-[#07090E]/65 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Sequenciador 16 Passos, Groove (Swing) e MIDI (.mid)
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Edite a batida, a melodia e o baixo em 16 tempos (semicolcheias) com suporte total a arquivos .mid.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadMidiTrackFile(params, "arranjo-estudio", 30)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <FileMusic className="w-3.5 h-3.5" />
                  <span>Exportar MIDI (.mid)</span>
                </button>
              </div>

              {/* Swing / Groove Control */}
              <div className="rounded-lg border border-white/10 bg-[#0B0F18] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="flex items-center justify-between sm:w-44 shrink-0 text-[11px]">
                  <label
                    htmlFor="seq-swing"
                    className="font-medium text-slate-200"
                  >
                    Swing / Groove
                  </label>
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round((params.swingAmount ?? 0.08) * 100)}%
                  </span>
                </div>
                <input
                  id="seq-swing"
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.01}
                  value={params.swingAmount ?? 0.08}
                  onChange={(e) =>
                    onChangeParams({ swingAmount: Number(e.target.value) })
                  }
                  aria-label="Groove e Swing das semicolcheias"
                  className="w-full solaris-slider"
                />
              </div>

              {/* 16-Step Drum Grid */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-300">
                    Grade de Bateria (16 passos)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeParams({
                          useCustomDrumPattern: !params.useCustomDrumPattern,
                          customDrumPattern: currentDrumPattern,
                        })
                      }
                      className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        params.useCustomDrumPattern
                          ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                          : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                      }`}
                    >
                      {params.useCustomDrumPattern
                        ? "Grade Manual Ativa"
                        : "Ativar Grade Manual"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeParams({
                          useCustomDrumPattern: true,
                          customDrumPattern: buildDefaultDrumPattern(
                            params.rhythmStyle
                          ),
                        })
                      }
                      className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                    >
                      Copiar do Estilo
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[440px] space-y-1.5">
                    {(
                      [
                        { key: "hat", label: "Chimbal" },
                        { key: "snare", label: "Caixa" },
                        { key: "kick", label: "Bumbo" },
                      ] as const
                    ).map((lane) => (
                      <div
                        key={lane.key}
                        className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1"
                      >
                        <span className="text-[11px] text-slate-400 font-medium truncate">
                          {lane.label}
                        </span>
                        {currentDrumPattern[lane.key].map((active, stepIdx) => (
                          <button
                            key={stepIdx}
                            type="button"
                            aria-pressed={active}
                            aria-label={`${lane.label} passo ${stepIdx + 1}`}
                            onClick={() => toggleDrumStep(lane.key, stepIdx)}
                            className={`h-6 rounded border text-[10px] font-mono tabular-nums transition-colors ${
                              active
                                ? lane.key === "kick"
                                  ? "bg-amber-500 border-amber-400 text-slate-950 font-bold"
                                  : lane.key === "snare"
                                    ? "bg-sky-400 border-sky-300 text-slate-950 font-bold"
                                    : "bg-emerald-400/80 border-emerald-300 text-slate-950 font-bold"
                                : stepIdx % 4 === 0
                                  ? "bg-[#111827] border-white/20 text-slate-400 hover:border-white/35"
                                  : "bg-[#0B0F18] border-white/10 text-slate-600 hover:border-white/25"
                            }`}
                          >
                            {stepIdx + 1}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 16-Step Melody / Bassline Switchable Grid */}
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div
                    role="tablist"
                    aria-label="Alternar editor entre Melodia e Linha de Baixo"
                    className="inline-flex items-center p-0.5 rounded-lg bg-[#0B0F18] border border-white/10"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={sequencerTab === "melody"}
                      onClick={() => setSequencerTab("melody")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sequencerTab === "melody"
                          ? "bg-amber-500 text-slate-950 font-semibold"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Melodia{params.useCustomMelodySteps ? " · Manual" : ""}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={sequencerTab === "bass"}
                      onClick={() => setSequencerTab("bass")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sequencerTab === "bass"
                          ? "bg-sky-400 text-slate-950 font-semibold"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Baixo{params.useCustomBassSteps ? " · Manual" : ""}
                    </button>
                  </div>

                  {sequencerTab === "melody" ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({
                            useCustomMelodySteps: !params.useCustomMelodySteps,
                            customMelodySteps: currentMelodySteps,
                          })
                        }
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          params.useCustomMelodySteps
                            ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                            : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                        }`}
                      >
                        {params.useCustomMelodySteps
                          ? "Melodia Manual Ativa"
                          : "Ativar Melodia Manual"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({
                            useCustomMelodySteps: false,
                            customMelodySteps: buildDefaultMelodyStepIndices(
                              params.progressionIndex,
                              params.arpPatternMode,
                              params.melodySeed
                            ),
                          })
                        }
                        className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                      >
                        Usar Automática
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({
                            useCustomBassSteps: !params.useCustomBassSteps,
                            customBassSteps: currentBassSteps,
                          })
                        }
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          params.useCustomBassSteps
                            ? "bg-sky-500/20 border-sky-400/60 text-sky-200"
                            : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                        }`}
                      >
                        {params.useCustomBassSteps
                          ? "Baixo Manual Ativo"
                          : "Ativar Baixo Manual"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({
                            useCustomBassSteps: true,
                            customBassSteps: buildDefaultBassStepIndices(
                              params.rhythmStyle,
                              params.melodySeed
                            ),
                          })
                        }
                        className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                      >
                        Copiar do Estilo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({
                            useCustomBassSteps: false,
                          })
                        }
                        className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        Automático
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[440px] space-y-1">
                    <div className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1 pb-0.5">
                      <span className="text-[10px] text-slate-500">Tempo</span>
                      {Array.from({ length: 16 }, (_, stepIdx) => (
                        <span
                          key={stepIdx}
                          className={`text-center text-[10px] font-mono tabular-nums ${
                            stepIdx % 4 === 0
                              ? "text-slate-300 font-semibold"
                              : "text-slate-600"
                          }`}
                        >
                          {stepIdx + 1}
                        </span>
                      ))}
                    </div>

                    {[...currentScalePool]
                      .map((n, origIdx) => ({ note: n, origIdx }))
                      .reverse()
                      .map(({ note, origIdx }) => {
                        const steps =
                          sequencerTab === "melody"
                            ? currentMelodySteps
                            : currentBassSteps;
                        return (
                          <div
                            key={`${note.label}-${origIdx}`}
                            className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1"
                          >
                            <span className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                              {sequencerTab === "bass"
                                ? `${origIdx + 1}ª ${note.label.replace(/\d+$/, "")}`
                                : note.label}
                            </span>
                            {steps.map((selectedIdx, stepIdx) => {
                              const isSelected = selectedIdx === origIdx;
                              return (
                                <button
                                  key={stepIdx}
                                  type="button"
                                  aria-pressed={isSelected}
                                  aria-label={`${
                                    sequencerTab === "melody"
                                      ? "Melodia"
                                      : "Baixo"
                                  } nota ${note.label} no passo ${stepIdx + 1}`}
                                  onClick={() =>
                                    sequencerTab === "melody"
                                      ? toggleMelodyCell(stepIdx, origIdx)
                                      : toggleBassCell(stepIdx, origIdx)
                                  }
                                  className={`h-5 rounded border transition-colors ${
                                    isSelected
                                      ? sequencerTab === "melody"
                                        ? "bg-amber-500 border-amber-300"
                                        : "bg-sky-400 border-sky-200"
                                      : stepIdx % 4 === 0
                                        ? "bg-[#111827] border-white/20 hover:border-sky-400/50"
                                        : "bg-[#0E131E]/80 border-white/10 hover:border-sky-400/40"
                                  }`}
                                />
                              );
                            })}
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Rhythm Style & Studio Finish Selectors in Advanced Mode */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Estilo de Ritmo & Bateria
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RHYTHM_STYLES.map((style) => {
                  const active = params.rhythmStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => {
                        onChangeParams({ rhythmStyle: style.id });
                        if (!isSynthActiveAndPlaying) {
                          triggerAudition("drums", true);
                        }
                      }}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? "bg-[#131A29] border-sky-400/75"
                          : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-100">
                        {style.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {style.detail}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Acabamento Sonoro de Masterização
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {STUDIO_FINISHES.map((finish) => {
                  const active = params.studioFinish === finish.id;
                  return (
                    <button
                      key={finish.id}
                      type="button"
                      onClick={() => onChangeParams({ studioFinish: finish.id })}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? "bg-[#131A29] border-amber-400/75"
                          : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-100">
                        {finish.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {finish.detail}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* All Instrument & Synth Parameter Sliders */}
          {hasSoloOrMute && (
            <div className="rounded-lg border border-sky-400/35 bg-sky-950/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-200">
              <span>
                {hasAnySolo
                  ? `Solo ativo (${soloedList.length})`
                  : `${mutedList.length} instrumento(s) silenciado(s)`}
              </span>
              <button
                type="button"
                onClick={clearSoloMute}
                className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-100 text-[11px] font-medium transition-colors"
              >
                Limpar Solo / Silenciados
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-piano"
                  className="text-slate-300 font-medium"
                >
                  Piano Expressivo
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("piano", "Piano", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.pianoGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-piano"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.pianoGain}
                onChange={(e) =>
                  onChangeParams({ pianoGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Acordes de piano com harmônicos suaves.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-violin"
                  className="text-slate-300 font-medium"
                >
                  Violino Solo
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("violin", "Violino", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.violinGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-violin"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.violinGain}
                onChange={(e) =>
                  onChangeParams({ violinGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Frases sustentadas com arco e vibrato.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-acoustic"
                  className="text-slate-300 font-medium"
                >
                  Violão Acústico
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("acousticGuitar", "Violão", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.acousticGuitarGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-acoustic"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.acousticGuitarGain}
                onChange={(e) =>
                  onChangeParams({ acousticGuitarGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Dedilhado orgânico quente e natural.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-guitar"
                  className="text-slate-300 font-medium"
                >
                  Guitarra Limpa
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("guitar", "Guitarra Limpa", "sky")}
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round(params.guitarGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-guitar"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.guitarGain}
                onChange={(e) =>
                  onChangeParams({ guitarGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Power chords, palm-mute e riff elétrico 100% limpo.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-bass"
                  className="text-slate-300 font-medium"
                >
                  Baixo Elétrico
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("bass", "Baixo Elétrico", "sky")}
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round(params.bassGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-bass"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.bassGain}
                onChange={(e) =>
                  onChangeParams({ bassGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Grave encorpado e groove sincronizado com a bateria.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-flute"
                  className="text-slate-300 font-medium"
                >
                  Flauta Etérea
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("flute", "Flauta Etérea", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.fluteGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-flute"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.fluteGain}
                onChange={(e) =>
                  onChangeParams({ fluteGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Melodia cristalina com vibrato suave de sopro.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-drums"
                  className="text-slate-300 font-medium"
                >
                  Bateria Dinâmica
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("drums", "Bateria", "sky")}
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round(params.drumsGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-drums"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.drumsGain}
                onChange={(e) =>
                  onChangeParams({ drumsGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Volume do kit escolhido (Rock, Eletrônica, Lo-Fi ou Orquestral).
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="synth-cutoff"
                  className="text-slate-300 font-medium"
                >
                  Corte do Filtro
                </label>
                <span className="font-mono tabular-nums text-amber-400">
                  {Math.round(params.filterCutoff)} Hz
                </span>
              </div>
              <input
                id="synth-cutoff"
                type="range"
                min={180}
                max={4200}
                step={10}
                value={params.filterCutoff}
                onChange={(e) =>
                  onChangeParams({ filterCutoff: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Brilho e abertura harmônica dos sintetizadores.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="synth-reverb"
                  className="text-slate-300 font-medium"
                >
                  Reverberação / Ambiência
                </label>
                <span className="font-mono tabular-nums text-amber-400">
                  {Math.round(params.reverbMix * 100)}%
                </span>
              </div>
              <input
                id="synth-reverb"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.reverbMix}
                onChange={(e) =>
                  onChangeParams({ reverbMix: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Profundidade e cauda acústica da sala.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-pad"
                  className="text-slate-300 font-medium"
                >
                  Camada de Sintetizador
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("pad", "Sintetizador", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.synthPadMix * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-pad"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.synthPadMix}
                onChange={(e) =>
                  onChangeParams({ synthPadMix: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Volume dos acordes polifônicos de 5 vozes.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-sub"
                  className="text-slate-300 font-medium"
                >
                  Subgrave Contínuo
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("sub", "Subgrave", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.subDroneGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-sub"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.subDroneGain}
                onChange={(e) =>
                  onChangeParams({ subDroneGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Base subgrave contínua ancorada na tônica.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-wind"
                  className="text-slate-300 font-medium"
                >
                  Brisa Atmosférica Estéreo
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("wind", "Brisa Atmosférica", "sky")}
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round(params.cosmicWindGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-wind"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.cosmicWindGain}
                onChange={(e) =>
                  onChangeParams({ cosmicWindGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Textura ambiente filtrada com varredura estéreo.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-sonar"
                  className="text-slate-300 font-medium"
                >
                  Ecos Harmônicos L/R
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("sonar", "Ecos Harmônicos", "sky")}
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round(params.sonarPulseGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-sonar"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.sonarPulseGain}
                onChange={(e) =>
                  onChangeParams({ sonarPulseGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Ecos distantes alternando nos canais L/R.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="synth-arp"
                  className="text-slate-300 font-medium"
                >
                  Arpejo Melódico
                </label>
                <div className="flex items-center gap-2">
                  {renderAdvAuditionBtn("arp", "Arpejo Melódico", "amber")}
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round(params.arpeggioGain * 100)}%
                  </span>
                </div>
              </div>
              <input
                id="synth-arp"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.arpeggioGain}
                onChange={(e) =>
                  onChangeParams({ arpeggioGain: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Notas cristalinas com eco em atraso estéreo.
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="synth-bpm"
                  className="text-slate-300 font-medium"
                >
                  Andamento do Pulso
                </label>
                <span className="font-mono tabular-nums text-amber-400">
                  {params.tempoBpm} BPM
                </span>
              </div>
              <input
                id="synth-bpm"
                type="range"
                min={48}
                max={140}
                step={1}
                value={params.tempoBpm}
                onChange={(e) =>
                  onChangeParams({ tempoBpm: Number(e.target.value) })
                }
                className="w-full solaris-slider"
              />
              <p className="text-xs text-slate-500">
                Cadência das mudanças harmônicas e arpejo.
              </p>
            </div>
          </div>

          {/* Creative Studio Effects (Delay, Drive & LFO Modulation) */}
          <div className="border-t border-white/10 pt-6 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 font-mono">
                Efeitos Criativos de Estúdio
              </h3>
              <span className="text-xs text-slate-400">
                Eco estéreo sincronizado, saturação analógica e modulação LFO no filtro
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="fx-delay"
                    className="text-slate-200 font-medium"
                  >
                    Eco / Delay Estéreo
                  </label>
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round((params.delayMix ?? 0.46) * 100)}%
                  </span>
                </div>
                <input
                  id="fx-delay"
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.01}
                  value={params.delayMix ?? 0.46}
                  onChange={(e) =>
                    onChangeParams({ delayMix: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Repetições L/R sincronizadas ao BPM em colcheia pontuada.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="fx-drive"
                    className="text-slate-200 font-medium"
                  >
                    Drive / Saturação
                  </label>
                  <span className="font-mono tabular-nums text-amber-400">
                    {Math.round((params.driveAmount ?? 0) * 100)}%
                  </span>
                </div>
                <input
                  id="fx-drive"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.driveAmount ?? 0}
                  onChange={(e) =>
                    onChangeParams({ driveAmount: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Calor analógico de válvulas ou peso industrial controlado.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="fx-lfo-depth"
                    className="text-slate-200 font-medium"
                  >
                    Profundidade LFO
                  </label>
                  <span className="font-mono tabular-nums text-sky-400">
                    {Math.round((params.lfoDepth ?? 0.28) * 100)}%
                  </span>
                </div>
                <input
                  id="fx-lfo-depth"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.lfoDepth ?? 0.28}
                  onChange={(e) =>
                    onChangeParams({ lfoDepth: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Intensidade da varredura automática no filtro dos sintetizadores.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="fx-lfo-rate"
                    className="text-slate-200 font-medium"
                  >
                    Velocidade LFO
                  </label>
                  <span className="font-mono tabular-nums text-amber-400">
                    {(params.lfoRateHz ?? 0.15).toFixed(2)} Hz
                  </span>
                </div>
                <input
                  id="fx-lfo-rate"
                  type="range"
                  min={0.08}
                  max={8}
                  step={0.02}
                  value={params.lfoRateHz ?? 0.15}
                  onChange={(e) =>
                    onChangeParams({ lfoRateHz: Number(e.target.value) })
                  }
                  className="w-full solaris-slider"
                />
                <p className="text-xs text-slate-500">
                  Oscilação lenta (ambiente) ou rápida (efeito pulsante).
                </p>
              </div>
            </div>
          </div>

          {/* Saved Custom Presets (localStorage + Cloud) */}
          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {isSignedIn
                    ? "Presets Personalizados (Salvos no Navegador e Nuvem)"
                    : "Presets Personalizados (Salvos no Navegador)"}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Salve suas combinações favoritas de instrumentos, timbre e
                  melodia para reutilizar depois.
                </p>
              </div>

              <form onSubmit={handleSavePreset} className="flex items-center gap-2">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Nome do preset..."
                  aria-label="Nome do preset personalizado"
                  className="w-48 sm:w-56 rounded-lg bg-[#07090E] border border-white/15 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!presetName.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Salvar Preset</span>
                </button>
              </form>
            </div>

            {customPresets.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {customPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#07090E]/70 px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChangeParams({
                          ...DEFAULT_SYNTH_PARAMS,
                          ...preset.params,
                        })
                      }
                      className="text-left min-w-0 flex-1 hover:text-amber-300 transition-colors"
                    >
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {preset.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                        {preset.params.tempoBpm} BPM · {preset.createdAt}
                        {preset.syncedInCloud ? " · Nuvem" : ""}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePreset(preset.id)}
                      aria-label={`Remover preset ${preset.name}`}
                      className="p-1.5 rounded text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Referência padrão: {DEFAULT_SYNTH_PARAMS.filterCutoff} Hz ·{" "}
              {DEFAULT_SYNTH_PARAMS.tempoBpm} BPM ·{" "}
              {Math.round(DEFAULT_SYNTH_PARAMS.reverbMix * 100)}% Reverberação
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
