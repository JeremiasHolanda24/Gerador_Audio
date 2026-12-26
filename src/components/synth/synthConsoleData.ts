import { CustomSynthPreset, PreviewInstrumentId, SynthParams } from "../../types/solaris";

export const STORAGE_KEY = "solaris_custom_presets_v1";

export const TIMELINE_LABELS: Record<PreviewInstrumentId, string> = {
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

export interface SynthConsoleProps {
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

export interface BeginnerInstrumentCard {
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

export const BEGINNER_INSTRUMENTS: BeginnerInstrumentCard[] = [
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

export function describeTempo(bpm: number): string {
  if (bpm <= 60) return "Bem lenta e calma";
  if (bpm <= 74) return "Ritmo suave";
  if (bpm <= 88) return "Ritmo equilibrado";
  if (bpm <= 106) return "Animada";
  return "Bem rápida e frenética";
}

export function describeBrightness(hz: number): string {
  if (hz < 700) return "Bem suave e abafado";
  if (hz < 1400) return "Aveludado";
  if (hz < 2400) return "Equilibrado";
  return "Brilhante e aberto";
}

export function describeSpace(reverb: number): string {
  if (reverb < 0.25) return "Som seco e próximo";
  if (reverb < 0.6) return "Eco moderado";
  return "Sala ampla com cauda longa";
}
