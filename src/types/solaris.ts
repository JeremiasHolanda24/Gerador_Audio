export type SynthTimbreId =
  | "analog-strings"
  | "fm-bells"
  | "space-organ"
  | "orbital-bass"
  | "epic-brass"
  | "vocal-choir"
  | "electric-rhodes"
  | "kalimba-harp";

export type ArpPatternMode = "ascending" | "pendulum" | "cosmic-scatter";

export type GuitarTone = "clean" | "crunch-rock";

export type ExportMode = "seamless-loop" | "cinematic";

export type AudioExportFormat = "mp3" | "flac" | "opus-webm" | "wav";

export type RhythmStyle =
  | "rock"
  | "electronic"
  | "lofi"
  | "orchestral"
  | "bossa"
  | "reggae"
  | "trap"
  | "ambient";

export type TimeSignatureId = "4/4" | "3/4" | "6/8" | "5/4";

export type MelodyEvolutionMode = "static" | "call-response" | "improvised";

export type StudioFinish = "clean-studio" | "deep-space" | "retro-lofi";

export type MasteringProfileId =
  | "clean"
  | "industrial-weight"
  | "cinema-epic"
  | "lofi-tape";

export type ArrangementStructure = "crescendo" | "steady" | "epic-finale";

export type MelodyDensity = "minimal" | "balanced" | "rich";

export type PreviewInstrumentId =
  | "piano"
  | "violin"
  | "acousticGuitar"
  | "guitar"
  | "bass"
  | "flute"
  | "drums"
  | "pad"
  | "sub"
  | "wind"
  | "sonar"
  | "arp";

export type ArrangementSectionId = "A" | "B" | "climax" | "bridge";

export type SectionTimelineMap = Record<
  ArrangementSectionId,
  PreviewInstrumentId[]
>;

export interface CustomDrumPattern {
  kick: boolean[];
  snare: boolean[];
  hat: boolean[];
}

export interface SynthParams {
  filterCutoff: number;
  reverbMix: number;
  synthPadMix: number;
  subDroneGain: number;
  cosmicWindGain: number;
  sonarPulseGain: number;
  arpeggioGain: number;
  guitarGain: number;
  acousticGuitarGain: number;
  pianoGain: number;
  violinGain: number;
  bassGain: number;
  fluteGain: number;
  drumsGain: number;
  rhythmStyle: RhythmStyle;
  studioFinish: StudioFinish;
  arrangementStructure?: ArrangementStructure;
  melodyDensity?: MelodyDensity;
  tempoBpm: number;
  progressionIndex: number;
  masterVolume: number;
  synthTimbre: SynthTimbreId;
  arpPatternMode: ArpPatternMode;
  melodySeed: number;
  mutedInstruments?: PreviewInstrumentId[];
  soloedInstruments?: PreviewInstrumentId[];
  sectionTimeline?: SectionTimelineMap;
  useCustomDrumPattern?: boolean;
  customDrumPattern?: CustomDrumPattern;
  useCustomMelodySteps?: boolean;
  customMelodySteps?: number[];
  useCustomBassSteps?: boolean;
  customBassSteps?: number[];
  swingAmount?: number;
  delayMix?: number;
  driveAmount?: number;
  lfoDepth?: number;
  lfoRateHz?: number;
  eqLowDb?: number;
  eqMidDb?: number;
  eqHighDb?: number;
  masteringProfile?: MasteringProfileId;
  transposeSemitones?: number;
  timeSignature?: TimeSignatureId;
  harmonicContrast?: boolean;
  drumFills?: boolean;
  melodyEvolution?: MelodyEvolutionMode;
  arpFollowChords?: boolean;
  bassGlide?: boolean;
  guitarTone?: GuitarTone;
}

export interface CustomSynthPreset {
  id: string;
  name: string;
  createdAt: string;
  params: SynthParams;
  syncedInCloud?: boolean;
}

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  bpm: number;
  atmosphere: string;
  synthCharacter: string;
  description: string;
  synthConfig: Partial<SynthParams>;
}

export interface GeneratedTrack {
  id: string;
  title: string;
  engineLabel: string;
  description: string;
  audioUrl: string;
  mimeType: string;
  durationSeconds: number;
  bpm: number;
  exportMode: ExportMode;
  timbre: SynthTimbreId;
  byteLength: number;
  format?: AudioExportFormat;
  fileExtension?: string;
  savingsPercent?: number;
  synthParams?: SynthParams;
  cachedInDb?: boolean;
  coverSeed?: number;
  syncedInCloud?: boolean;
  ownerId?: string;
  isFavorite?: boolean;
  createdAt: string;
}

export type ActiveThemeSource =
  | { kind: "synth" }
  | { kind: "track"; trackId: string };
