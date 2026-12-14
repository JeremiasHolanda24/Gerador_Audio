import {
  ArrangementSectionId,
  ArrangementStructure,
  ArpPatternMode,
  CustomDrumPattern,
  MelodyDensity,
  PreviewInstrumentId,
  RhythmStyle,
  SectionTimelineMap,
  StudioFinish,
  SynthParams,
  SynthTimbreId,
  ThemePreset,
} from "../types/solaris";

export const STUDIO_ALBUM_COVER =
  "/src/assets/images/solaris_album_cover_1796645935885.jpg";

export const DEFAULT_SYNTH_PARAMS: SynthParams = {
  filterCutoff: 1150,
  reverbMix: 0.62,
  synthPadMix: 0.72,
  subDroneGain: 0.52,
  cosmicWindGain: 0.42,
  sonarPulseGain: 0.38,
  arpeggioGain: 0.46,
  guitarGain: 0.45,
  acousticGuitarGain: 0.42,
  pianoGain: 0.5,
  violinGain: 0.44,
  bassGain: 0.48,
  fluteGain: 0.34,
  drumsGain: 0.42,
  rhythmStyle: "rock",
  studioFinish: "clean-studio",
  arrangementStructure: "crescendo",
  melodyDensity: "balanced",
  tempoBpm: 72,
  progressionIndex: 0,
  masterVolume: 0.75,
  synthTimbre: "analog-strings",
  arpPatternMode: "pendulum",
  melodySeed: 1,
  swingAmount: 0.08,
  delayMix: 0.46,
  driveAmount: 0,
  lfoDepth: 0.28,
  lfoRateHz: 0.15,
  mutedInstruments: [],
  soloedInstruments: [],
};

export const SYNTH_TIMBRES: Array<{
  id: SynthTimbreId;
  name: string;
  detail: string;
}> = [
  {
    id: "analog-strings",
    name: "Cordas Analógicas",
    detail: "Osciladores quentes com coro estéreo",
  },
  {
    id: "fm-bells",
    name: "Sinos FM Cristalinos",
    detail: "Harmônicos vítreos e brilho metálico",
  },
  {
    id: "space-organ",
    name: "Órgão Harmônico",
    detail: "Registros encorpados de oitava e quinta",
  },
  {
    id: "orbital-bass",
    name: "Grave Profundo",
    detail: "Corpo grave denso com ressonância quente",
  },
];

export const ARP_PATTERN_MODES: Array<{
  id: ArpPatternMode;
  name: string;
}> = [
  { id: "ascending", name: "Ascendente" },
  { id: "pendulum", name: "Pendular" },
  { id: "cosmic-scatter", name: "Melodia Livre" },
];

export const MELODY_DENSITIES: Array<{
  id: MelodyDensity;
  name: string;
  detail: string;
}> = [
  {
    id: "minimal",
    name: "Minimalista",
    detail: "Menos notas e mais espaço para respirar",
  },
  {
    id: "balanced",
    name: "Equilibrada",
    detail: "Fluxo natural entre melodia e ritmo",
  },
  {
    id: "rich",
    name: "Rica / Intensa",
    detail: "Mais notas, camadas e preenchimentos",
  },
];

export const RHYTHM_STYLES: Array<{
  id: RhythmStyle;
  name: string;
  detail: string;
}> = [
  {
    id: "rock",
    name: "Rock Limpo",
    detail: "Bumbo marcante, caixa estalada e pratos",
  },
  {
    id: "electronic",
    name: "Eletrônica / Synthwave",
    detail: "Pulso 4x4 dançante, palma/caixa e chimbal rápido",
  },
  {
    id: "lofi",
    name: "Lo-Fi Relaxante",
    detail: "Batida macia, aro suave e balanço calmo",
  },
  {
    id: "orchestral",
    name: "Épica / Orquestral",
    detail: "Tímpanos profundos e pratos cinematográficos",
  },
];

export const STUDIO_FINISHES: Array<{
  id: StudioFinish;
  name: string;
  detail: string;
}> = [
  {
    id: "clean-studio",
    name: "Estúdio Limpo",
    detail: "Som cristalino, definido e sem sobras",
  },
  {
    id: "deep-space",
    name: "Ambiência Ampla",
    detail: "Eco largo e brilho envolvente",
  },
  {
    id: "retro-lofi",
    name: "Retrô Lo-Fi (Fita)",
    detail: "Aveludado e quente como fita cassete",
  },
];

export const ARRANGEMENT_STRUCTURES: Array<{
  id: ArrangementStructure;
  name: string;
  detail: string;
}> = [
  {
    id: "crescendo",
    name: "Crescente",
    detail: "Começa suave, cresce aos poucos e respira",
  },
  {
    id: "steady",
    name: "Constante",
    detail: "Banda completa e energia firme do começo ao fim",
  },
  {
    id: "epic-finale",
    name: "Final Épico",
    detail: "Construção dramática com clímax intenso no final",
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "aurora-contemplativa",
    name: "Aurora Contemplativa",
    subtitle: "Clima equilibrado · 72 BPM",
    bpm: 72,
    atmosphere: "Atmosfera envolvente e harmonia suave",
    synthCharacter: "Piano, violino, violão, guitarra limpa e bateria em harmonia",
    description:
      "Arranjo equilibrado unindo sintetizadores suaves, piano expressivo, violino com vibrato, violão dedilhado, guitarra limpa e bateria marcante.",
    synthConfig: {
      progressionIndex: 0,
      tempoBpm: 72,
      filterCutoff: 1150,
      reverbMix: 0.64,
      synthPadMix: 0.7,
      subDroneGain: 0.5,
      cosmicWindGain: 0.4,
      sonarPulseGain: 0.36,
      arpeggioGain: 0.42,
      guitarGain: 0.45,
      acousticGuitarGain: 0.42,
      pianoGain: 0.5,
      violinGain: 0.44,
      bassGain: 0.48,
      fluteGain: 0.32,
      drumsGain: 0.46,
      rhythmStyle: "rock",
      studioFinish: "deep-space",
      melodyDensity: "balanced",
      synthTimbre: "analog-strings",
      arpPatternMode: "pendulum",
    },
  },
  {
    id: "horizonte-sonhador",
    name: "Horizonte Sonhador",
    subtitle: "Ambiência etérea · 64 BPM",
    bpm: 64,
    atmosphere: "Reverberação ampla e clima suspenso",
    synthCharacter: "Violino solista, flauta suave, violão e baixo profundo",
    description:
      "Atmosfera hipnótica e suspensa em Fá maior, destacando violino expressivo, flauta etérea, dedilhado de violão e subgraves profundos.",
    synthConfig: {
      progressionIndex: 1,
      tempoBpm: 64,
      filterCutoff: 780,
      reverbMix: 0.82,
      synthPadMix: 0.64,
      subDroneGain: 0.74,
      cosmicWindGain: 0.62,
      sonarPulseGain: 0.5,
      arpeggioGain: 0.25,
      guitarGain: 0.32,
      acousticGuitarGain: 0.52,
      pianoGain: 0.42,
      violinGain: 0.62,
      bassGain: 0.56,
      fluteGain: 0.54,
      drumsGain: 0.28,
      rhythmStyle: "orchestral",
      studioFinish: "deep-space",
      melodyDensity: "minimal",
      synthTimbre: "orbital-bass",
      arpPatternMode: "cosmic-scatter",
    },
  },
  {
    id: "energia-cinematica",
    name: "Energia Rock & Synth",
    subtitle: "Ritmo cinematográfico · 96 BPM",
    bpm: 96,
    atmosphere: "Dinâmica forte e ritmo pulsante",
    synthCharacter: "Guitarra limpa, baixo elétrico, bateria rock e piano",
    description:
      "Variação energética em Dó Lídio com power chords de guitarra limpa, baixo elétrico, bateria rock com pratos, piano e violino épico.",
    synthConfig: {
      progressionIndex: 2,
      tempoBpm: 96,
      filterCutoff: 2150,
      reverbMix: 0.54,
      synthPadMix: 0.76,
      subDroneGain: 0.6,
      cosmicWindGain: 0.3,
      sonarPulseGain: 0.28,
      arpeggioGain: 0.56,
      guitarGain: 0.72,
      acousticGuitarGain: 0.28,
      pianoGain: 0.64,
      violinGain: 0.56,
      bassGain: 0.68,
      fluteGain: 0.2,
      drumsGain: 0.78,
      rhythmStyle: "rock",
      studioFinish: "clean-studio",
      melodyDensity: "rich",
      synthTimbre: "space-organ",
      arpPatternMode: "ascending",
    },
  },
  {
    id: "acustico-relaxante",
    name: "Acústico & Lo-Fi Suave",
    subtitle: "Minimalismo calmo · 58 BPM",
    bpm: 58,
    atmosphere: "Textura acolhedora e batida macia",
    synthCharacter: "Piano intimista, violão acústico, flauta e sinos suaves",
    description:
      "Tema minimalista e introspectivo em Dó Menor Lo-Fi combinando piano intimista, violão dedilhado suave, flauta e batida relaxante.",
    synthConfig: {
      progressionIndex: 7,
      tempoBpm: 58,
      filterCutoff: 960,
      reverbMix: 0.74,
      synthPadMix: 0.5,
      subDroneGain: 0.36,
      cosmicWindGain: 0.32,
      sonarPulseGain: 0.4,
      arpeggioGain: 0.34,
      guitarGain: 0.18,
      acousticGuitarGain: 0.68,
      pianoGain: 0.72,
      violinGain: 0.36,
      bassGain: 0.42,
      fluteGain: 0.46,
      drumsGain: 0.28,
      rhythmStyle: "lofi",
      studioFinish: "retro-lofi",
      melodyDensity: "minimal",
      synthTimbre: "fm-bells",
      arpPatternMode: "cosmic-scatter",
    },
  },
  {
    id: "automacao-industrial",
    name: "Automação Industrial",
    subtitle: "Estilo Factorio · 78 BPM",
    bpm: 78,
    atmosphere: "Espacial mecânico e hipnótico",
    synthCharacter:
      "Grave profundo, arpejo mecânico, guitarra limpa, ecos e batida pulsante",
    description:
      "Inspirado em trilhas espaciais e industriais como Factorio (Solaris/Automation), em Ré Dórico com subgrave denso, arpejo pendular constante e percussão mecânica.",
    synthConfig: {
      progressionIndex: 3,
      tempoBpm: 78,
      filterCutoff: 1120,
      reverbMix: 0.74,
      synthPadMix: 0.72,
      subDroneGain: 0.78,
      cosmicWindGain: 0.56,
      sonarPulseGain: 0.68,
      arpeggioGain: 0.66,
      guitarGain: 0.52,
      acousticGuitarGain: 0.14,
      pianoGain: 0.42,
      violinGain: 0.26,
      bassGain: 0.68,
      fluteGain: 0.1,
      drumsGain: 0.48,
      rhythmStyle: "electronic",
      studioFinish: "deep-space",
      arrangementStructure: "crescendo",
      melodyDensity: "balanced",
      synthTimbre: "orbital-bass",
      arpPatternMode: "pendulum",
      swingAmount: 0.04,
      delayMix: 0.58,
      driveAmount: 0.22,
      lfoDepth: 0.42,
      lfoRateHz: 0.18,
      useCustomDrumPattern: true,
      customDrumPattern: {
        kick: [
          true, false, false, false, false, false, false, false,
          true, false, false, false, true, false, false, false,
        ],
        snare: [
          false, false, false, false, true, false, false, false,
          false, false, false, false, true, false, false, false,
        ],
        hat: [
          true, false, false, false, true, false, true, false,
          true, false, false, false, true, false, false, true,
        ],
      },
      sectionTimeline: {
        A: ["pad", "sub", "wind", "sonar", "arp"],
        B: ["pad", "sub", "wind", "sonar", "arp", "bass", "guitar", "drums"],
        climax: [
          "pad",
          "sub",
          "wind",
          "sonar",
          "arp",
          "bass",
          "guitar",
          "piano",
          "violin",
          "drums",
        ],
        bridge: ["pad", "sub", "wind", "sonar", "piano", "guitar"],
      },
    },
  },
  {
    id: "fabrica-noturna",
    name: "Fábrica Noturna (Tensa)",
    subtitle: "Industrial sombrio · 88 BPM",
    bpm: 88,
    atmosphere: "Sombrio metálico com tensão contínua",
    synthCharacter:
      "Sinos FM metálicos, subgrave pesado, guitarra limpa e groove eletrônico",
    description:
      "Variação industrial sombria em Si Menor com harmônicos metálicos FM, baixo elétrico firme, vento atmosférico e pulsos mecânicos progressivos.",
    synthConfig: {
      progressionIndex: 6,
      tempoBpm: 88,
      filterCutoff: 1560,
      reverbMix: 0.68,
      synthPadMix: 0.68,
      subDroneGain: 0.76,
      cosmicWindGain: 0.62,
      sonarPulseGain: 0.72,
      arpeggioGain: 0.74,
      guitarGain: 0.62,
      acousticGuitarGain: 0.08,
      pianoGain: 0.36,
      violinGain: 0.32,
      bassGain: 0.74,
      fluteGain: 0.08,
      drumsGain: 0.58,
      rhythmStyle: "electronic",
      studioFinish: "deep-space",
      arrangementStructure: "steady",
      melodyDensity: "balanced",
      synthTimbre: "fm-bells",
      arpPatternMode: "cosmic-scatter",
      swingAmount: 0.06,
      delayMix: 0.54,
      driveAmount: 0.34,
      lfoDepth: 0.48,
      lfoRateHz: 0.28,
      useCustomDrumPattern: true,
      customDrumPattern: {
        kick: [
          true, false, false, false, true, false, false, false,
          false, false, true, false, false, false, true, false,
        ],
        snare: [
          false, false, false, false, true, false, false, true,
          false, false, false, false, true, false, false, false,
        ],
        hat: [
          true, false, true, false, false, true, true, false,
          true, false, true, false, false, true, true, false,
        ],
      },
      sectionTimeline: {
        A: ["pad", "sub", "wind", "sonar", "arp", "bass"],
        B: ["pad", "sub", "wind", "sonar", "arp", "bass", "guitar", "drums"],
        climax: [
          "pad",
          "sub",
          "wind",
          "sonar",
          "arp",
          "bass",
          "guitar",
          "piano",
          "violin",
          "drums",
        ],
        bridge: ["pad", "sub", "wind", "sonar", "bass"],
      },
    },
  },
];

export interface ChordProgression {
  name: string;
  keyLabel: string;
  chords: number[][];
  scalePool: Array<{ freq: number; label: string }>;
}

export const CHORD_PROGRESSIONS: ChordProgression[] = [
  {
    name: "Lá Menor Contemplativo",
    keyLabel: "Am9 · Fmaj7 · Cmaj9 · Em7",
    chords: [
      [110.0, 164.81, 220.0, 246.94, 261.63],
      [87.31, 130.81, 174.61, 220.0, 261.63],
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [82.41, 123.47, 164.81, 196.0, 246.94],
    ],
    scalePool: [
      { freq: 440.0, label: "A4" },
      { freq: 493.88, label: "B4" },
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
      { freq: 783.99, label: "G5" },
      { freq: 880.0, label: "A5" },
      { freq: 987.77, label: "B5" },
    ],
  },
  {
    name: "Fá Maior Sonhador",
    keyLabel: "Fmaj9 · Dm9 · Bbmaj7 · Csus4",
    chords: [
      [87.31, 130.81, 174.61, 220.0, 261.63],
      [73.42, 110.0, 146.83, 174.61, 220.0],
      [116.54, 174.61, 220.0, 261.63, 293.66],
      [130.81, 174.61, 196.0, 261.63, 293.66],
    ],
    scalePool: [
      { freq: 349.23, label: "F4" },
      { freq: 392.0, label: "G4" },
      { freq: 440.0, label: "A4" },
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
      { freq: 698.46, label: "F5" },
      { freq: 783.99, label: "G5" },
    ],
  },
  {
    name: "Dó Lídio Épico",
    keyLabel: "Cmaj7#11 · D/C · Bm7 · Em9",
    chords: [
      [130.81, 196.0, 246.94, 329.63, 369.99],
      [130.81, 146.83, 220.0, 293.66, 369.99],
      [123.47, 185.0, 246.94, 293.66, 369.99],
      [82.41, 123.47, 164.81, 246.94, 329.63],
    ],
    scalePool: [
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
      { freq: 739.99, label: "F#5" },
      { freq: 783.99, label: "G5" },
      { freq: 880.0, label: "A5" },
      { freq: 987.77, label: "B5" },
      { freq: 1046.5, label: "C6" },
    ],
  },
  {
    name: "Ré Dórico Misterioso",
    keyLabel: "Dm9 · G13 · Am7 · Cmaj7",
    chords: [
      [73.42, 110.0, 146.83, 174.61, 220.0],
      [98.0, 146.83, 196.0, 246.94, 293.66],
      [110.0, 164.81, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    scalePool: [
      { freq: 293.66, label: "D4" },
      { freq: 349.23, label: "F4" },
      { freq: 392.0, label: "G4" },
      { freq: 440.0, label: "A4" },
      { freq: 493.88, label: "B4" },
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
    ],
  },
  {
    name: "Mi Menor Rock & Synth",
    keyLabel: "Em9 · Cmaj7 · G · D/F#",
    chords: [
      [82.41, 123.47, 164.81, 196.0, 246.94],
      [130.81, 164.81, 196.0, 246.94, 293.66],
      [98.0, 146.83, 196.0, 246.94, 293.66],
      [92.5, 146.83, 185.0, 220.0, 293.66],
    ],
    scalePool: [
      { freq: 329.63, label: "E4" },
      { freq: 369.99, label: "F#4" },
      { freq: 392.0, label: "G4" },
      { freq: 440.0, label: "A4" },
      { freq: 493.88, label: "B4" },
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
    ],
  },
  {
    name: "Sol Maior Luminoso",
    keyLabel: "Gmaj9 · D/F# · Em7 · Cadd9",
    chords: [
      [98.0, 146.83, 196.0, 246.94, 293.66],
      [92.5, 146.83, 185.0, 220.0, 293.66],
      [82.41, 123.47, 164.81, 196.0, 246.94],
      [130.81, 164.81, 196.0, 246.94, 293.66],
    ],
    scalePool: [
      { freq: 392.0, label: "G4" },
      { freq: 440.0, label: "A4" },
      { freq: 493.88, label: "B4" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
      { freq: 739.99, label: "F#5" },
      { freq: 783.99, label: "G5" },
      { freq: 880.0, label: "A5" },
    ],
  },
  {
    name: "Si Menor Tenso / Ação",
    keyLabel: "Bm7 · Gmaj7 · Em9 · F#m7",
    chords: [
      [123.47, 185.0, 246.94, 293.66, 369.99],
      [98.0, 146.83, 196.0, 246.94, 293.66],
      [82.41, 123.47, 164.81, 196.0, 246.94],
      [92.5, 138.59, 185.0, 220.0, 277.18],
    ],
    scalePool: [
      { freq: 493.88, label: "B4" },
      { freq: 554.37, label: "C#5" },
      { freq: 587.33, label: "D5" },
      { freq: 659.25, label: "E5" },
      { freq: 739.99, label: "F#5" },
      { freq: 783.99, label: "G5" },
      { freq: 880.0, label: "A5" },
      { freq: 987.77, label: "B5" },
    ],
  },
  {
    name: "Dó Menor Lo-Fi / Nostálgico",
    keyLabel: "Cm9 · Abmaj7 · Fm9 · G7sus4",
    chords: [
      [130.81, 196.0, 233.08, 293.66, 349.23],
      [103.83, 155.56, 196.0, 246.94, 311.13],
      [87.31, 130.81, 174.61, 207.65, 261.63],
      [98.0, 146.83, 196.0, 261.63, 293.66],
    ],
    scalePool: [
      { freq: 261.63, label: "C4" },
      { freq: 311.13, label: "Eb4" },
      { freq: 349.23, label: "F4" },
      { freq: 392.0, label: "G4" },
      { freq: 466.16, label: "Bb4" },
      { freq: 523.25, label: "C5" },
      { freq: 587.33, label: "D5" },
      { freq: 622.25, label: "Eb5" },
    ],
  },
];

export function buildMelodySequence(
  progressionIndex: number,
  mode: ArpPatternMode,
  seed: number
): Array<{ freq: number; label: string }> {
  const safeProgIdx = Number.isFinite(progressionIndex)
    ? ((Math.floor(progressionIndex) % CHORD_PROGRESSIONS.length) +
        CHORD_PROGRESSIONS.length) %
      CHORD_PROGRESSIONS.length
    : 0;
  const safeSeed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) : 1;
  const prog = CHORD_PROGRESSIONS[safeProgIdx];
  const pool = prog.scalePool;

  // Deterministic PRNG based on seed so live synth and offline export match identically
  let state = (safeSeed * 1664525 + 1013904223) >>> 0;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  if (mode === "ascending") {
    const startOffset = safeSeed % 3;
    return Array.from(
      { length: 8 },
      (_, idx) => pool[(idx + startOffset) % pool.length]
    );
  }

  if (mode === "pendulum") {
    const offset = safeSeed % 2;
    const indices = [0, 2, 4, 6, 7, 5, 3, 1].map(
      (n) => (n + offset) % pool.length
    );
    return indices.map((i) => pool[i]);
  }

  // cosmic-scatter: melodic motif with rests/octave leaps via weighted indices
  const motif: Array<{ freq: number; label: string }> = [];
  let cursor = Math.floor(nextRand() * 3);
  for (let i = 0; i < 8; i++) {
    motif.push(pool[cursor % pool.length]);
    const step = Math.floor(nextRand() * 4) - 1;
    cursor = Math.max(0, Math.min(pool.length - 1, cursor + step + (i % 2)));
  }
  return motif;
}

export const SECTION_TIMELINE_META: Array<{
  id: ArrangementSectionId;
  label: string;
  hint: string;
}> = [
  { id: "A", label: "1. Introdução", hint: "Abertura suave" },
  { id: "B", label: "2. Verso / Corpo", hint: "Entrada da base" },
  { id: "climax", label: "3. Refrão", hint: "Energia máxima" },
  { id: "bridge", label: "4. Respiro / Final", hint: "Pausa ou desfecho" },
];

export const TIMELINE_INSTRUMENT_IDS: PreviewInstrumentId[] = [
  "piano",
  "violin",
  "acousticGuitar",
  "flute",
  "guitar",
  "bass",
  "drums",
  "pad",
  "arp",
];

export function buildDefaultSectionTimeline(
  preset: "progressive" | "full" | "acoustic-intro" = "progressive"
): SectionTimelineMap {
  if (preset === "full") {
    const all: PreviewInstrumentId[] = [
      "piano",
      "violin",
      "acousticGuitar",
      "flute",
      "guitar",
      "bass",
      "drums",
      "pad",
      "sub",
      "wind",
      "sonar",
      "arp",
    ];
    return {
      A: [...all],
      B: [...all],
      climax: [...all],
      bridge: [...all],
    };
  }
  if (preset === "acoustic-intro") {
    return {
      A: ["piano", "acousticGuitar", "pad", "wind"],
      B: ["piano", "acousticGuitar", "violin", "bass", "drums", "pad", "arp"],
      climax: [
        "piano",
        "violin",
        "acousticGuitar",
        "flute",
        "guitar",
        "bass",
        "drums",
        "pad",
        "sub",
        "sonar",
        "arp",
      ],
      bridge: ["piano", "flute", "acousticGuitar", "pad", "sonar"],
    };
  }
  return {
    A: ["piano", "acousticGuitar", "pad", "sub", "wind", "arp"],
    B: [
      "piano",
      "violin",
      "acousticGuitar",
      "bass",
      "drums",
      "pad",
      "sub",
      "arp",
    ],
    climax: [
      "piano",
      "violin",
      "acousticGuitar",
      "flute",
      "guitar",
      "bass",
      "drums",
      "pad",
      "sub",
      "wind",
      "sonar",
      "arp",
    ],
    bridge: ["piano", "violin", "flute", "acousticGuitar", "pad", "sonar"],
  };
}

export function buildDefaultDrumPattern(
  style: RhythmStyle = "rock"
): CustomDrumPattern {
  if (style === "electronic") {
    return {
      kick: [
        true, false, false, false, true, false, false, false,
        true, false, false, false, true, false, false, false,
      ],
      snare: [
        false, false, false, false, true, false, false, false,
        false, false, false, false, true, false, false, false,
      ],
      hat: [
        true, false, true, false, true, false, true, false,
        true, false, true, false, true, false, true, true,
      ],
    };
  }
  if (style === "lofi") {
    return {
      kick: [
        true, false, false, false, false, false, true, false,
        false, false, true, false, false, false, false, false,
      ],
      snare: [
        false, false, false, false, true, false, false, false,
        false, false, false, false, true, false, false, true,
      ],
      hat: [
        true, false, false, false, true, false, false, false,
        true, false, false, false, true, false, true, false,
      ],
    };
  }
  if (style === "orchestral") {
    return {
      kick: [
        true, false, false, false, false, false, false, false,
        true, false, false, false, true, false, false, false,
      ],
      snare: [
        false, false, false, false, true, false, false, false,
        false, false, false, false, true, false, true, false,
      ],
      hat: [
        true, false, false, false, false, false, false, false,
        false, false, false, false, false, false, false, false,
      ],
    };
  }
  return {
    kick: [
      true, false, false, false, false, false, true, false,
      true, false, false, false, false, false, true, false,
    ],
    snare: [
      false, false, false, false, true, false, false, false,
      false, false, false, false, true, false, false, false,
    ],
    hat: [
      true, false, true, false, true, false, true, false,
      true, false, true, false, true, false, true, false,
    ],
  };
}

export function buildDefaultMelodyStepIndices(
  progressionIndex: number,
  mode: ArpPatternMode,
  seed: number
): number[] {
  const safeProgIdx = Number.isFinite(progressionIndex)
    ? ((Math.floor(progressionIndex) % CHORD_PROGRESSIONS.length) +
        CHORD_PROGRESSIONS.length) %
      CHORD_PROGRESSIONS.length
    : 0;
  const pool = CHORD_PROGRESSIONS[safeProgIdx].scalePool;
  const seq = buildMelodySequence(safeProgIdx, mode, seed);
  const indices8 = seq.map((item) => {
    const found = pool.findIndex((n) => n.label === item.label);
    return found >= 0 ? found : 0;
  });
  const out = new Array<number>(16).fill(-1);
  for (let i = 0; i < 8; i++) {
    out[i * 2] = indices8[i] ?? 0;
  }
  return out;
}

export function buildDefaultBassStepIndices(
  style: RhythmStyle = "rock",
  seed = 1
): number[] {
  const variant = Math.abs(Math.floor(seed)) % 2;
  if (style === "electronic") {
    return [
      0, -1, 0, -1, 4, -1, 0, -1,
      0, -1, 2, -1, 4, -1, variant === 0 ? 5 : 6, -1,
    ];
  }
  if (style === "lofi") {
    return [
      0, -1, -1, -1, -1, -1, 2, -1,
      0, -1, -1, -1, 4, -1, -1, -1,
    ];
  }
  if (style === "orchestral") {
    return [
      0, -1, -1, -1, -1, -1, -1, -1,
      0, -1, -1, -1, 4, -1, -1, -1,
    ];
  }
  return [
    0, -1, -1, -1, -1, -1, 2, -1,
    0, -1, -1, -1, 4, -1, variant === 0 ? 0 : 2, -1,
  ];
}
