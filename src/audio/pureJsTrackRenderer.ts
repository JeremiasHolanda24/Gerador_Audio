import {
  buildMelodySequence,
  CHORD_PROGRESSIONS,
  getChordForBar,
  getSectionPitchMultiplier,
  getTimeSignatureSpec,
  pickArpNoteFreq,
  pickEvolvingScaleNote,
} from "../data/presets";
import {
  ArrangementStructure,
  AudioExportFormat,
  ExportMode,
  GuitarTone,
  MasteringProfileId,
  MelodyDensity,
  PreviewInstrumentId,
  RhythmStyle,
  StudioFinish,
  SynthParams,
  SynthTimbreId,
} from "../types/solaris";
import { PureJsDrumHitId, synthesizePureJsDrumHitPcm } from "./pureJsDrumSynth";

export type { PureJsDrumHitId };
export { synthesizePureJsDrumHitPcm };

export type PureJsSection = "A" | "B" | "climax" | "bridge";

export interface PureJsPcmRenderResult {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  exportMode: ExportMode;
  exportFormat: AudioExportFormat;
  actualDurationSeconds: number;
}

const TABLE_SIZE = 2048;

function buildWavetable(harmonics: number[]): Float32Array {
  const table = new Float32Array(TABLE_SIZE);
  for (let i = 0; i < TABLE_SIZE; i++) {
    const phase = (i / TABLE_SIZE) * Math.PI * 2;
    let sum = 0;
    for (let h = 1; h < harmonics.length; h++) {
      if (harmonics[h] !== 0) {
        sum += harmonics[h] * Math.sin(phase * h);
      }
    }
    table[i] = sum;
  }
  let maxAbs = 0;
  for (let i = 0; i < TABLE_SIZE; i++) {
    const a = Math.abs(table[i]);
    if (a > maxAbs) maxAbs = a;
  }
  if (maxAbs > 1e-6) {
    const inv = 1 / maxAbs;
    for (let i = 0; i < TABLE_SIZE; i++) table[i] *= inv;
  }
  return table;
}

const WAVETABLES = (() => {
  const sawHarmonics = new Array<number>(17).fill(0);
  for (let k = 1; k <= 16; k++) {
    const w = Math.cos(((k - 1) * Math.PI) / 32);
    sawHarmonics[k] = (w * w) / k;
  }
  const triHarmonics = new Array<number>(12).fill(0);
  for (let k = 1; k <= 11; k += 2) {
    const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1;
    triHarmonics[k] = sign / (k * k);
  }
  return {
    sine: buildWavetable([0, 1]),
    triangle: buildWavetable(triHarmonics),
    warmSaw: buildWavetable(sawHarmonics),
    warmViolin: buildWavetable([
      0, 1.0, 0.72, 0.48, 0.28, 0.16, 0.11, 0.065, 0.035, 0.018,
    ]),
    acousticWood: buildWavetable([
      0, 1.0, 0.56, 0.27, 0.14, 0.075, 0.035, 0.015,
    ]),
    warmOrgan: buildWavetable([0, 1.0, 0.52, 0.34, 0.16, 0.07]),
    cleanGuitarOpen: buildWavetable([0, 1.0, 0.24, 0.08]),
    cleanGuitarMute: buildWavetable([0, 1.0, 0.14, 0.05]),
    cleanGuitarLead: buildWavetable([0, 1.0, 0.24, 0.14]),
    pianoTone: buildWavetable([0, 1.0, 0.48, 0.22, 0.11, 0.055, 0.025]),
    fluteTone: buildWavetable([0, 1.0, 0.13]),
    bassTone: buildWavetable([0, 1.0, 0.32, 0.08]),
    epicBrass: buildWavetable([0, 1.0, 0.88, 0.72, 0.54, 0.38, 0.24, 0.14, 0.07]),
    vocalChoir: buildWavetable([0, 1.0, 0.44, 0.56, 0.2, 0.34, 0.11, 0.05]),
    electricRhodes: buildWavetable([0, 1.0, 0.26, 0.09, 0.04, 0.02]),
    kalimbaHarp: buildWavetable([0, 1.0, 0.18, 0.05, 0.14, 0.03]),
  };
})();

function sampleTable(table: Float32Array, phaseNorm: number): number {
  const p =
    phaseNorm >= 0
      ? phaseNorm - Math.floor(phaseNorm)
      : ((phaseNorm % 1) + 1) % 1;
  const fIdx = p * TABLE_SIZE;
  const idx = Math.floor(fIdx);
  const i0 = idx & (TABLE_SIZE - 1);
  const i1 = (i0 + 1) & (TABLE_SIZE - 1);
  const frac = fIdx - idx;
  return table[i0] + frac * (table[i1] - table[i0]);
}

function getSection(
  barIndex: number,
  structure: ArrangementStructure = "crescendo"
): PureJsSection {
  if (structure === "steady") {
    return Math.floor(barIndex / 4) % 2 === 0 ? "B" : "A";
  }
  const cycle = Math.floor(barIndex / 4) % 4;
  if (structure === "epic-finale") {
    if (cycle === 1) return "bridge";
    if (cycle >= 2) return "climax";
    return "A";
  }
  if (cycle === 1) return "B";
  if (cycle === 2) return "climax";
  if (cycle === 3) return "bridge";
  return "A";
}

function isAudible(id: PreviewInstrumentId, params: SynthParams): boolean {
  const muted = params.mutedInstruments ?? [];
  if (muted.includes(id)) return false;
  const soloed = params.soloedInstruments ?? [];
  if (soloed.length > 0 && !soloed.includes(id)) return false;
  return true;
}

function isAudibleInSection(
  id: PreviewInstrumentId,
  section: PureJsSection,
  params: SynthParams
): boolean {
  if (!isAudible(id, params)) return false;
  const tl = params.sectionTimeline;
  if (!tl) return true;
  const allowed = tl[section];
  if (!Array.isArray(allowed)) return true;
  return allowed.includes(id);
}

function effGain(
  id: PreviewInstrumentId,
  rawGain: number,
  params: SynthParams
): number {
  return isAudible(id, params) && Number.isFinite(rawGain) ? rawGain : 0;
}

function normalizeRegister(freq: number, minHz: number, maxHz: number): number {
  if (!Number.isFinite(freq) || freq <= 0) return minHz;
  let f = freq;
  for (let guard = 0; guard < 16 && f < minHz; guard++) f *= 2;
  for (let guard = 0; guard < 16 && f > maxHz; guard++) f /= 2;
  return f;
}

function panGains(pan: number): [number, number] {
  const clamped = Math.max(-1, Math.min(1, pan));
  const angle = (clamped + 1) * (Math.PI * 0.25);
  return [Math.cos(angle), Math.sin(angle)];
}

function applyStereoBiquad(
  bufL: Float32Array,
  bufR: Float32Array,
  sampleRate: number,
  type: "lowshelf" | "peaking" | "highshelf",
  freqHz: number,
  q: number,
  gainDb: number
): void {
  if (!Number.isFinite(gainDb) || Math.abs(gainDb) <= 0.05) return;
  const clampedDb = Math.max(-12, Math.min(12, gainDb));
  const A = Math.pow(10, clampedDb / 40);
  const w0 = (2 * Math.PI * Math.min(sampleRate * 0.45, Math.max(20, freqHz))) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);

  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1;
  let a1 = 0;
  let a2 = 0;

  if (type === "peaking") {
    const alpha = sinW0 / (2 * Math.max(0.1, q));
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === "lowshelf") {
    const alpha = sinW0 * Math.SQRT1_2;
    const sqrtA2Alpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 - (A - 1) * cosW0 + sqrtA2Alpha);
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
    b2 = A * (A + 1 - (A - 1) * cosW0 - sqrtA2Alpha);
    a0 = A + 1 + (A - 1) * cosW0 + sqrtA2Alpha;
    a1 = -2 * (A - 1 + (A + 1) * cosW0);
    a2 = A + 1 + (A - 1) * cosW0 - sqrtA2Alpha;
  } else {
    const alpha = sinW0 * Math.SQRT1_2;
    const sqrtA2Alpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 + (A - 1) * cosW0 + sqrtA2Alpha);
    b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
    b2 = A * (A + 1 + (A - 1) * cosW0 - sqrtA2Alpha);
    a0 = A + 1 - (A - 1) * cosW0 + sqrtA2Alpha;
    a1 = 2 * (A - 1 - (A + 1) * cosW0);
    a2 = A + 1 - (A - 1) * cosW0 - sqrtA2Alpha;
  }

  const invA0 = 1 / a0;
  const b0n = b0 * invA0;
  const b1n = b1 * invA0;
  const b2n = b2 * invA0;
  const a1n = a1 * invA0;
  const a2n = a2 * invA0;

  let x1L = 0;
  let x2L = 0;
  let y1L = 0;
  let y2L = 0;
  let x1R = 0;
  let x2R = 0;
  let y1R = 0;
  let y2R = 0;

  const len = bufL.length;
  for (let i = 0; i < len; i++) {
    const xL = bufL[i];
    const yL = b0n * xL + b1n * x1L + b2n * x2L - a1n * y1L - a2n * y2L;
    x2L = x1L;
    x1L = xL;
    y2L = y1L;
    y1L = yL;
    bufL[i] = yL;

    const xR = bufR[i];
    const yR = b0n * xR + b1n * x1R + b2n * x2R - a1n * y1R - a2n * y2R;
    x2R = x1R;
    x1R = xR;
    y2R = y1R;
    y1R = yR;
    bufR[i] = yR;
  }
}

function addMonoToStereo(
  mono: Float32Array,
  startSample: number,
  gain: number,
  pan: number,
  outL: Float32Array,
  outR: Float32Array,
  delayL?: Float32Array,
  delayR?: Float32Array,
  reverbL?: Float32Array,
  reverbR?: Float32Array,
  reverbSendRatio = 1
): void {
  if (startSample >= outL.length || startSample < 0) return;
  const [pL, pR] = panGains(pan);
  const gL = gain * pL;
  const gR = gain * pR;
  const maxLen = Math.min(mono.length, outL.length - startSample);

  if (delayL && delayR && reverbL && reverbR) {
    const rL = gL * reverbSendRatio;
    const rR = gR * reverbSendRatio;
    for (let i = 0; i < maxLen; i++) {
      const s = mono[i];
      const idx = startSample + i;
      outL[idx] += s * gL;
      outR[idx] += s * gR;
      delayL[idx] += s * gL;
      delayR[idx] += s * gR;
      reverbL[idx] += s * rL;
      reverbR[idx] += s * rR;
    }
  } else if (reverbL && reverbR) {
    const rL = gL * reverbSendRatio;
    const rR = gR * reverbSendRatio;
    for (let i = 0; i < maxLen; i++) {
      const s = mono[i];
      const idx = startSample + i;
      outL[idx] += s * gL;
      outR[idx] += s * gR;
      reverbL[idx] += s * rL;
      reverbR[idx] += s * rR;
    }
  } else if (delayL && delayR) {
    for (let i = 0; i < maxLen; i++) {
      const s = mono[i];
      const idx = startSample + i;
      outL[idx] += s * gL;
      outR[idx] += s * gR;
      delayL[idx] += s * gL;
      delayR[idx] += s * gR;
    }
  } else {
    for (let i = 0; i < maxLen; i++) {
      const s = mono[i];
      const idx = startSample + i;
      outL[idx] += s * gL;
      outR[idx] += s * gR;
    }
  }
}

function getTimbreTable(
  timbre: SynthTimbreId,
  voiceIndex: number
): {
  primary: Float32Array;
  secondary: Float32Array;
  detuneSpread: number;
  subMult: number;
} {
  switch (timbre) {
    case "fm-bells":
      return {
        primary: WAVETABLES.sine,
        secondary: WAVETABLES.triangle,
        detuneSpread: 4,
        subMult: 2,
      };
    case "space-organ":
      return {
        primary: voiceIndex % 2 === 0 ? WAVETABLES.triangle : WAVETABLES.warmOrgan,
        secondary: WAVETABLES.sine,
        detuneSpread: 5,
        subMult: 1.5,
      };
    case "orbital-bass":
      return {
        primary: WAVETABLES.warmSaw,
        secondary: WAVETABLES.warmSaw,
        detuneSpread: 11,
        subMult: 0.5,
      };
    case "epic-brass":
      return {
        primary: WAVETABLES.epicBrass,
        secondary: WAVETABLES.warmSaw,
        detuneSpread: 7,
        subMult: 1,
      };
    case "vocal-choir":
      return {
        primary: WAVETABLES.vocalChoir,
        secondary: voiceIndex % 2 === 0 ? WAVETABLES.sine : WAVETABLES.triangle,
        detuneSpread: 12,
        subMult: 2,
      };
    case "electric-rhodes":
      return {
        primary: WAVETABLES.electricRhodes,
        secondary: WAVETABLES.sine,
        detuneSpread: 3,
        subMult: 3,
      };
    case "kalimba-harp":
      return {
        primary: WAVETABLES.kalimbaHarp,
        secondary: WAVETABLES.triangle,
        detuneSpread: 4,
        subMult: 2,
      };
    case "analog-strings":
    default:
      return {
        primary: voiceIndex % 2 === 0 ? WAVETABLES.warmSaw : WAVETABLES.triangle,
        secondary: WAVETABLES.triangle,
        detuneSpread: 8,
        subMult: 1,
      };
  }
}



export function renderPureJsPcmMix(
  params: SynthParams,
  targetDurationSeconds: number,
  exportMode: ExportMode,
  exportFormat: AudioExportFormat,
  getDrumHitPcm: (id: PureJsDrumHitId, sampleRate: number) => Float32Array = synthesizePureJsDrumHitPcm
): PureJsPcmRenderResult {
  const sampleRate = exportFormat === "opus-webm" ? 48000 : 44100;
  const density: MelodyDensity = params.melodyDensity ?? "balanced";
  const structure: ArrangementStructure =
    params.arrangementStructure ?? "crescendo";
  const safeDurationTarget = Math.min(
    180,
    Math.max(4, Number.isFinite(targetDurationSeconds) ? targetDurationSeconds : 30)
  );

  const safeTempo = Number.isFinite(params.tempoBpm) ? Math.max(40, params.tempoBpm) : 72;
  const meter = getTimeSignatureSpec(params.timeSignature);
  const beatSec = 60 / safeTempo;
  const barSec = beatSec * meter.beatsPerBar;
  const chordBarSec = barSec * meter.chordBars;
  const alignedDuration =
    exportMode === "seamless-loop"
      ? Math.max(
          chordBarSec * 2,
          Math.round(safeDurationTarget / chordBarSec) * chordBarSec
        )
      : safeDurationTarget;

  const tailSec = exportMode === "seamless-loop" ? 2.6 : 0;
  const totalRenderSec = alignedDuration + tailSec;
  const loopFrames = Math.max(
    sampleRate * 2,
    Math.min(sampleRate * 185, Math.floor(sampleRate * alignedDuration))
  );
  const totalFrames = Math.max(
    loopFrames,
    Math.min(sampleRate * 190, Math.floor(sampleRate * totalRenderSec))
  );

  const dryL = new Float32Array(totalFrames);
  const dryR = new Float32Array(totalFrames);

  const effPad = effGain("pad", params.synthPadMix, params);
  const effSub = effGain("sub", params.subDroneGain, params);
  const effWind = effGain("wind", params.cosmicWindGain, params);
  const effArp = effGain("arp", params.arpeggioGain, params);
  const effSonar = effGain("sonar", params.sonarPulseGain, params);
  const effGuitar = effGain("guitar", params.guitarGain, params);
  const effAcoustic = effGain("acousticGuitar", params.acousticGuitarGain, params);
  const effPiano = effGain("piano", params.pianoGain, params);
  const effViolin = effGain("violin", params.violinGain, params);
  const effBass = effGain("bass", params.bassGain, params);
  const effFlute = effGain("flute", params.fluteGain, params);
  const effDrums = effGain("drums", params.drumsGain, params);

  const hasPad = effPad > 0.01;
  const hasSub = effSub > 0.01;
  const hasWind = effWind > 0.01;
  const hasArp = effArp > 0.01;
  const hasSonar = effSonar > 0.01;
  const hasGuitar = effGuitar > 0.01;
  const hasAcoustic = effAcoustic > 0.01;
  const hasPiano = effPiano > 0.01;
  const hasViolin = effViolin > 0.01;
  const hasBass = effBass > 0.01;
  const hasFlute = effFlute > 0.01;
  const hasDrums = effDrums > 0.01;
  const hasReverb = params.reverbMix > 0.005;
  const delayMix = Math.max(0, Math.min(0.85, params.delayMix ?? 0.46));
  const driveAmt = Math.max(0, Math.min(1, params.driveAmount ?? 0));
  const lfoDepthAmt = Math.max(0, Math.min(1, params.lfoDepth ?? 0.28));
  const lfoRateRaw = Math.max(0.08, Math.min(8, params.lfoRateHz ?? 0.15));
  const swing = Math.max(0, Math.min(0.6, params.swingAmount ?? 0.08));
  const needsDelay =
    delayMix > 0.005 && (hasArp || hasSonar || hasGuitar || hasPiano || hasFlute);

  const reverbSendL = hasReverb ? new Float32Array(totalFrames) : undefined;
  const reverbSendR = hasReverb ? new Float32Array(totalFrames) : undefined;
  const delaySendL = needsDelay ? new Float32Array(totalFrames) : undefined;
  const delaySendR = needsDelay ? new Float32Array(totalFrames) : undefined;

  const safeProgIndex =
    (((Number.isFinite(params.progressionIndex) ? Math.floor(params.progressionIndex) : 0) %
      CHORD_PROGRESSIONS.length) +
      CHORD_PROGRESSIONS.length) %
    CHORD_PROGRESSIONS.length;
  const prog = CHORD_PROGRESSIONS[safeProgIndex];

  const bedOverlapSamples =
    exportMode === "seamless-loop"
      ? Math.min(totalFrames - loopFrames, Math.floor(0.12 * sampleRate))
      : 0;
  const bedEndFrame =
    exportMode === "seamless-loop"
      ? Math.min(totalFrames, loopFrames + bedOverlapSamples)
      : Math.min(totalFrames, Math.floor(alignedDuration * sampleRate));

  // 1) Pad + Sub synthesis (sample-accurate glide across chords + constant-energy loop crossfade)
  if (hasPad || hasSub) {
    const chordFrames = Math.max(1, Math.floor(chordBarSec * sampleRate));
    const voiceCount = prog.chords[0].length;
    const padPhasesA = new Float64Array(voiceCount);
    const padPhasesB = new Float64Array(voiceCount);
    const padFreqsA = new Float64Array(voiceCount);
    const padFreqsB = new Float64Array(voiceCount);
    const padTables = prog.chords[0].map((_, idx) =>
      getTimbreTable(params.synthTimbre, idx)
    );

    const firstChord = getChordForBar(prog, 0, getSection(0, structure), params);
    const detuneDown = padTables.map((t) => Math.pow(2, -t.detuneSpread / 1200));
    const detuneUp = padTables.map((t) => Math.pow(2, t.detuneSpread / 1200));
    const targetFreqsA = new Float64Array(voiceCount);
    const targetFreqsB = new Float64Array(voiceCount);

    for (let idx = 0; idx < voiceCount; idx++) {
      const baseF =
        params.synthTimbre === "orbital-bass" && idx < 2
          ? firstChord[idx] * 0.5
          : firstChord[idx];
      const fA = baseF * detuneDown[idx];
      const fB =
        (params.synthTimbre === "space-organ" ||
        params.synthTimbre === "vocal-choir" ||
        params.synthTimbre === "electric-rhodes" ||
        params.synthTimbre === "kalimba-harp"
          ? baseF * padTables[idx].subMult
          : baseF) * detuneUp[idx];
      padFreqsA[idx] = fA;
      padFreqsB[idx] = fB;
      targetFreqsA[idx] = fA;
      targetFreqsB[idx] = fB;
    }

    const subPhases = new Float64Array(3);
    const subFreqs = new Float64Array([
      firstChord[0] / 2,
      (firstChord[0] / 2) * 1.004,
      firstChord[0],
    ]);
    const targetSubFreqs = new Float64Array(subFreqs);
    let lastChordStep = -1;

    const glideAlpha = 1 - Math.exp(-1 / (0.85 * sampleRate));
    const secGlideAlpha = 1 - Math.exp(-1 / (0.12 * sampleRate));
    const barSamples = Math.max(1, Math.floor(barSec * sampleRate));
    let padSecMult = isAudibleInSection("pad", getSection(0, structure), params) ? 1 : 0;
    let subSecMult = isAudibleInSection("sub", getSection(0, structure), params) ? 1 : 0;
    const voiceAmp =
      (params.synthTimbre === "fm-bells" || params.synthTimbre === "kalimba-harp"
        ? 0.09
        : params.synthTimbre === "epic-brass"
          ? 0.13
          : 0.12) *
      effPad *
      0.24;

    let padLp = 0;
    const lpCutoff = Math.max(200, Math.min(5200, params.filterCutoff));
    let padLpAlpha = (2 * Math.PI * lpCutoff) / (2 * Math.PI * lpCutoff + sampleRate);
    const lfoSpan = lfoDepthAmt * Math.max(220, lpCutoff * 0.65);
    const effectiveLfoRate =
      exportMode === "seamless-loop"
        ? Math.max(1, Math.round(lfoRateRaw * alignedDuration)) / alignedDuration
        : lfoRateRaw;
    let subLp = 0;
    const subLpAlpha = (2 * Math.PI * 240) / (2 * Math.PI * 240 + sampleRate);

    // Stereo spread delay buffer (17ms max)
    const spreadDelayL = new Float32Array(Math.ceil(0.012 * sampleRate));
    const spreadDelayR = new Float32Array(Math.ceil(0.018 * sampleRate));
    let spreadIdxL = 0;
    let spreadIdxR = 0;

    const invSampleRate = 1 / sampleRate;
    const padPrimTables = padTables.map((t) => t.primary);
    const padSecTables = padTables.map((t) => t.secondary);
    const padSubMults = padTables.map((t) =>
      params.synthTimbre === "space-organ" ||
      params.synthTimbre === "vocal-choir" ||
      params.synthTimbre === "electric-rhodes" ||
      params.synthTimbre === "kalimba-harp"
        ? t.subMult
        : 1
    );
    const sineTable = WAVETABLES.sine;
    const triTable = WAVETABLES.triangle;
    const hasTimeline = Boolean(params.sectionTimeline);
    let padSecTarget = padSecMult;
    let subSecTarget = subSecMult;
    let nextSectionFrame = barSamples;
    let padSectionBar = 0;
    let nextChordFrame = 0;
    let chordStep = -1;
    const lfoStepRad = 2 * Math.PI * effectiveLfoRate * invSampleRate;

    for (let i = 0; i < bedEndFrame; i++) {
      if (lfoDepthAmt > 0.005 && (i & 31) === 0) {
        const modCutoff = Math.max(
          160,
          Math.min(
            5400,
            lpCutoff + Math.sin(lfoStepRad * i) * lfoSpan
          )
        );
        const modW = 2 * Math.PI * modCutoff;
        padLpAlpha = modW / (modW + sampleRate);
      }

      if (i >= nextChordFrame) {
        chordStep++;
        nextChordFrame += chordFrames;
        if (chordStep !== lastChordStep) {
          lastChordStep = chordStep;
          const barIdx = chordStep * meter.chordBars;
          const curSec = getSection(barIdx, structure);
          const chord = getChordForBar(prog, barIdx, curSec, params);
          for (let v = 0; v < voiceCount; v++) {
            const baseF =
              params.synthTimbre === "orbital-bass" && v < 2
                ? chord[v] * 0.5
                : chord[v];
            targetFreqsA[v] = baseF * detuneDown[v];
            targetFreqsB[v] = baseF * padSubMults[v] * detuneUp[v];
          }
          const rootSub = chord[0] * 0.5;
          targetSubFreqs[0] = rootSub;
          targetSubFreqs[1] = rootSub * 1.004;
          targetSubFreqs[2] = chord[0];
        }
      }

      if (hasTimeline) {
        if (i >= nextSectionFrame) {
          padSectionBar++;
          nextSectionFrame += barSamples;
          const curSection = getSection(padSectionBar, structure);
          padSecTarget = isAudibleInSection("pad", curSection, params) ? 1 : 0;
          subSecTarget = isAudibleInSection("sub", curSection, params) ? 1 : 0;
        }
        padSecMult += (padSecTarget - padSecMult) * secGlideAlpha;
        subSecMult += (subSecTarget - subSecMult) * secGlideAlpha;
      }

      let fadeMult = 1;
      if (bedOverlapSamples > 0) {
        if (i < bedOverlapSamples) {
          fadeMult = 0.5 - 0.5 * Math.cos((Math.PI * i) / bedOverlapSamples);
        } else if (i >= loopFrames) {
          fadeMult =
            1 -
            (0.5 - 0.5 * Math.cos((Math.PI * (i - loopFrames)) / bedOverlapSamples));
        }
      }

      if (hasPad) {
        let sum = 0;
        for (let v = 0; v < voiceCount; v++) {
          padFreqsA[v] += (targetFreqsA[v] - padFreqsA[v]) * glideAlpha;
          padFreqsB[v] += (targetFreqsB[v] - padFreqsB[v]) * glideAlpha;
          padPhasesA[v] += padFreqsA[v] * invSampleRate;
          padPhasesB[v] += padFreqsB[v] * invSampleRate;
          sum +=
            sampleTable(padPrimTables[v], padPhasesA[v]) +
            sampleTable(padSecTables[v], padPhasesB[v]);
        }

        const dryPad = sum * voiceAmp * fadeMult * padSecMult;
        padLp += padLpAlpha * (dryPad - padLp);

        const dL = spreadDelayL[spreadIdxL];
        const dR = spreadDelayR[spreadIdxR];
        spreadDelayL[spreadIdxL] = padLp;
        spreadDelayR[spreadIdxR] = padLp;
        spreadIdxL = spreadIdxL + 1 < spreadDelayL.length ? spreadIdxL + 1 : 0;
        spreadIdxR = spreadIdxR + 1 < spreadDelayR.length ? spreadIdxR + 1 : 0;

        const outPadL = padLp * 0.78 + dL * 0.25;
        const outPadR = padLp * 0.78 + dR * 0.25;
        dryL[i] += outPadL;
        dryR[i] += outPadR;
        if (reverbSendL && reverbSendR) {
          reverbSendL[i] += outPadL;
          reverbSendR[i] += outPadR;
        }
      }

      if (hasSub) {
        subFreqs[0] += (targetSubFreqs[0] - subFreqs[0]) * glideAlpha;
        subFreqs[1] += (targetSubFreqs[1] - subFreqs[1]) * glideAlpha;
        subFreqs[2] += (targetSubFreqs[2] - subFreqs[2]) * glideAlpha;

        subPhases[0] += subFreqs[0] * invSampleRate;
        subPhases[1] += subFreqs[1] * invSampleRate;
        subPhases[2] += subFreqs[2] * invSampleRate;

        const rawSub =
          (sampleTable(sineTable, subPhases[0]) * 0.42 +
            sampleTable(sineTable, subPhases[1]) * 0.42 +
            sampleTable(triTable, subPhases[2]) * 0.22) *
          effSub *
          0.26;
        subLp += subLpAlpha * (rawSub - subLp);
        const val = subLp * fadeMult * subSecMult;
        dryL[i] += val;
        dryR[i] += val;
        if (reverbSendL && reverbSendR) {
          reverbSendL[i] += val;
          reverbSendR[i] += val;
        }
      }
    }
  }

  // 2) Cosmic wind
  if (hasWind) {
    let rng = 0x243f6a88 | 0;
    let brown = 0;
    let bpLp = 0;
    let bpHp = 0;
    let prevIn = 0;
    const windGain = effWind * 0.18;
    const lpAlpha = (2 * Math.PI * 720) / (2 * Math.PI * 720 + sampleRate);
    const hpAlpha = 1 / (1 + (2 * Math.PI * 220) / sampleRate);
    const secGlideAlpha = 1 - Math.exp(-1 / (0.12 * sampleRate));
    const barSamples = Math.max(1, Math.floor(barSec * sampleRate));
    let windSecMult = isAudibleInSection("wind", getSection(0, structure), params) ? 1 : 0;

    const hasWindTimeline = Boolean(params.sectionTimeline);
    let windSecTarget = windSecMult;
    let nextWindBarFrame = barSamples;
    let windSectionBar = 0;
    const windPanStep = (2 * Math.PI * 0.045) / sampleRate;
    let windGainL = Math.SQRT1_2;
    let windGainR = Math.SQRT1_2;

    for (let i = 0; i < bedEndFrame; i++) {
      rng ^= rng << 13;
      rng ^= rng >>> 17;
      rng ^= rng << 5;
      const white = rng * 4.656612873077393e-10;
      brown = (brown + 0.025 * white) / 1.025;
      const sig = brown * 2.8;
      bpLp += lpAlpha * (sig - bpLp);
      bpHp = hpAlpha * (bpHp + bpLp - prevIn);
      prevIn = bpLp;

      if (hasWindTimeline) {
        if (i >= nextWindBarFrame) {
          windSectionBar++;
          nextWindBarFrame += barSamples;
          const curSection = getSection(windSectionBar, structure);
          windSecTarget = isAudibleInSection("wind", curSection, params) ? 1 : 0;
        }
        windSecMult += (windSecTarget - windSecMult) * secGlideAlpha;
      }

      let fadeMult = 1;
      if (bedOverlapSamples > 0) {
        if (i < bedOverlapSamples) {
          fadeMult = 0.5 - 0.5 * Math.cos((Math.PI * i) / bedOverlapSamples);
        } else if (i >= loopFrames) {
          fadeMult =
            1 -
            (0.5 - 0.5 * Math.cos((Math.PI * (i - loopFrames)) / bedOverlapSamples));
        }
      }
      if ((i & 31) === 0) {
        const pan = Math.sin(windPanStep * i) * 0.65;
        const [nextL, nextR] = panGains(pan);
        windGainL = nextL;
        windGainR = nextR;
      }
      const v = bpHp * windGain * fadeMult * windSecMult;
      dryL[i] += v * windGainL;
      dryR[i] += v * windGainR;
      if (reverbSendL && reverbSendR) {
        reverbSendL[i] += v * windGainL;
        reverbSendR[i] += v * windGainR;
      }
    }
  }

  // Note synthesis cache for fast polyphonic grid scheduling
  const noteCache = new Map<string, Float32Array>();
  const getCachedNote = (
    key: string,
    synth: () => Float32Array
  ): Float32Array => {
    const existing = noteCache.get(key);
    if (existing) return existing;
    const created = synth();
    noteCache.set(key, created);
    return created;
  };

  const renderArpNote = (freq: number, timbre: SynthTimbreId): Float32Array => {
    const fKey = Math.round(freq * 10);
    return getCachedNote(`arp:${timbre}:${fKey}`, () => {
      const len = Math.floor(sampleRate * 1.48);
      const buf = new Float32Array(len);
      const isBell = timbre === "fm-bells" || timbre === "electric-rhodes";
      const isPluck = timbre === "kalimba-harp";
      const isBrass = timbre === "epic-brass";
      const isChoir = timbre === "vocal-choir";
      const peak = isBell ? 0.27 : isPluck ? 0.3 : 0.22;
      const modMult = timbre === "fm-bells" ? 3.5 : isPluck ? 2.5 : 2.0;
      const modPeak = timbre === "fm-bells" ? 180 : timbre === "electric-rhodes" ? 65 : isPluck ? 48 : 35;
      let carrierPhase = 0;
      let modPhase = 0;
      const table = isBrass
        ? WAVETABLES.epicBrass
        : isChoir
          ? WAVETABLES.vocalChoir
          : timbre === "electric-rhodes"
            ? WAVETABLES.electricRhodes
            : isPluck
              ? WAVETABLES.kalimbaHarp
              : isBell
                ? WAVETABLES.sine
                : WAVETABLES.triangle;
      const atkSec = isPluck ? 0.008 : isBrass || isChoir ? 0.065 : 0.03;
      const decayFactor = isPluck ? 7.2 : 5.4;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const modIdx = t < 0.8 ? modPeak * Math.exp(-t * 6.5) : 1;
        modPhase += (freq * modMult) / sampleRate;
        const mod = Math.sin(modPhase * Math.PI * 2) * modIdx;
        carrierPhase += (freq + mod) / sampleRate;
        const env =
          t < atkSec
            ? (t / atkSec) * peak
            : peak * Math.exp(-((t - atkSec) * decayFactor) / Math.max(0.2, 1.45 - atkSec));
        buf[i] = sampleTable(table, carrierPhase) * env;
      }
      return buf;
    });
  };

  const activeGuitarTone: GuitarTone =
    params.guitarTone === "crunch-rock" ? "crunch-rock" : "clean";

  const renderGuitarHit = (
    rawFreq: number,
    kind: "power-chord" | "palm-mute" | "lead"
  ): Float32Array => {
    const rootFreq =
      kind === "lead"
        ? normalizeRegister(rawFreq, 240, 520)
        : normalizeRegister(rawFreq, 92, 185);
    const fKey = Math.round(rootFreq * 10);
    const isCrunch = activeGuitarTone === "crunch-rock";
    return getCachedNote(`gtr:${activeGuitarTone}:${kind}:${fKey}`, () => {
      const strings =
        kind === "power-chord"
          ? [
              { f: rootFreq, delay: 0, level: 0.28, dur: isCrunch ? 1.18 : 1.05, style: "open" as const },
              { f: rootFreq * 1.498, delay: 0.012, level: 0.22, dur: isCrunch ? 1.06 : 0.95, style: "open" as const },
              { f: rootFreq * 2, delay: 0.024, level: 0.16, dur: isCrunch ? 0.94 : 0.85, style: "open" as const },
            ]
          : kind === "palm-mute"
            ? [
                { f: rootFreq, delay: 0, level: isCrunch ? 0.29 : 0.25, dur: 0.24, style: "mute" as const },
                { f: rootFreq * 1.498, delay: 0.006, level: isCrunch ? 0.2 : 0.17, dur: 0.22, style: "mute" as const },
              ]
            : [{ f: rootFreq, delay: 0, level: 0.34, dur: isCrunch ? 1.16 : 1.08, style: "lead" as const }];

      const totalSec = kind === "palm-mute" ? 0.3 : isCrunch ? 1.22 : 1.12;
      const len = Math.floor(sampleRate * totalSec);
      const buf = new Float32Array(len);
      const peakCutoff =
        kind === "palm-mute"
          ? Math.min(isCrunch ? 1550 : 1150, rootFreq * (isCrunch ? 4.4 : 3.8))
          : kind === "lead"
            ? Math.min(isCrunch ? 3300 : 2900, rootFreq * 5.2)
            : Math.min(isCrunch ? 3100 : 2300, rootFreq * (isCrunch ? 5.2 : 4.5));
      const tailCutoff = Math.max(260, rootFreq * (isCrunch ? 1.85 : 1.45));
      const filterDecay = kind === "palm-mute" ? 0.2 : isCrunch ? 0.68 : 0.55;

      for (const s of strings) {
        const start = Math.floor(s.delay * sampleRate);
        const sLen = Math.min(len - start, Math.floor(s.dur * sampleRate));
        const tbl =
          s.style === "mute"
            ? WAVETABLES.cleanGuitarMute
            : s.style === "lead"
              ? WAVETABLES.cleanGuitarLead
              : WAVETABLES.cleanGuitarOpen;
        const atk = s.style === "mute" ? 0.006 : 0.01;
        let phase = 0;
        for (let i = 0; i < sLen; i++) {
          const t = i / sampleRate;
          phase += s.f / sampleRate;
          const env =
            t < atk
              ? (t / atk) * s.level
              : s.level * Math.exp(-((t - atk) * 4.5) / Math.max(0.05, s.dur - atk));
          let sample = sampleTable(tbl, phase);
          if (isCrunch && s.style !== "mute") {
            sample = sample * 0.72 + sampleTable(WAVETABLES.warmSaw, phase) * 0.28;
          }
          buf[start + i] += sample * env;
        }
      }

      let lp = 0;
      const cabAlpha = (2 * Math.PI * 3350) / (2 * Math.PI * 3350 + sampleRate);
      let cabLp = 0;
      const driveNorm = isCrunch ? 1 / Math.tanh(4.8) : 1;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const frac = Math.min(1, t / filterDecay);
        const cutoff =
          peakCutoff * Math.pow(tailCutoff / peakCutoff, frac);
        const alpha = (2 * Math.PI * cutoff) / (2 * Math.PI * cutoff + sampleRate);
        lp += alpha * (buf[i] - lp);
        if (isCrunch) {
          const pre = lp * 4.8;
          const sat = Math.tanh(pre + 0.14 * pre * pre) * driveNorm;
          cabLp += cabAlpha * (sat - cabLp);
          buf[i] = cabLp * 0.56;
        } else {
          buf[i] = lp * 0.85;
        }
      }
      return buf;
    });
  };

  const renderAcousticNote = (freq: number): Float32Array => {
    const fKey = Math.round(freq * 10);
    return getCachedNote(`ac:${fKey}`, () => {
      const dur = 1.9;
      const len = Math.floor(sampleRate * dur);
      const buf = new Float32Array(len);
      const peakCutoff = Math.min(2400, freq * 5.4);
      const tailCutoff = Math.max(300, freq * 1.45);
      let phase = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        phase += freq / sampleRate;
        const env =
          t < 0.008
            ? (t / 0.008) * 0.34
            : 0.34 * Math.exp(-((t - 0.008) * 4.2) / (dur - 0.008));
        const raw = sampleTable(WAVETABLES.acousticWood, phase) * env;
        const frac = Math.min(1, t / 0.34);
        const cutoff = peakCutoff * Math.pow(tailCutoff / peakCutoff, frac);
        const alpha = (2 * Math.PI * cutoff) / (2 * Math.PI * cutoff + sampleRate);
        lp += alpha * (raw - lp);
        buf[i] = lp;
      }
      return buf;
    });
  };

  const renderPianoNote = (freq: number): Float32Array => {
    const fKey = Math.round(freq * 10);
    return getCachedNote(`pn:${fKey}`, () => {
      const decaySec = Math.max(1.5, Math.min(2.6, 2.45 - (freq - 220) * 0.0012));
      const len = Math.floor(sampleRate * decaySec);
      const buf = new Float32Array(len);
      const lpAlpha = (2 * Math.PI * 3400) / (2 * Math.PI * 3400 + sampleRate);
      let pFund = 0;
      let pOct = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        pFund += freq / sampleRate;
        pOct += (freq * 2.0014) / sampleRate;
        const overtoneEnv = 0.24 * Math.exp(-t * 3.5);
        const env =
          t < 0.01
            ? (t / 0.01) * 0.25
            : 0.25 * Math.exp(-((t - 0.01) * 4.1) / (decaySec - 0.01));
        const raw =
          (sampleTable(WAVETABLES.pianoTone, pFund) +
            Math.sin(pOct * Math.PI * 2) * overtoneEnv) *
          env;
        lp += lpAlpha * (raw - lp);
        buf[i] = lp;
      }
      return buf;
    });
  };

  const renderBassNote = (
    rawFreq: number,
    durSec: number,
    prevRawFreq?: number
  ): Float32Array => {
    const freq = normalizeRegister(rawFreq, 46, 104);
    const startFreq =
      prevRawFreq && prevRawFreq > 0
        ? normalizeRegister(prevRawFreq, 46, 104)
        : freq;
    const hasGlide =
      Boolean(params.bassGlide) && Math.abs(freq - startFreq) > 1.2;
    const safeDur = Math.max(0.22, durSec);
    const dBucket = Math.round(safeDur * 10);
    const glideKey = hasGlide ? `:${Math.round(startFreq * 10)}` : "";
    return getCachedNote(`bs:${Math.round(freq * 10)}:${dBucket}${glideKey}`, () => {
      const len = Math.floor(sampleRate * safeDur);
      const buf = new Float32Array(len);
      const sweepDur = Math.min(0.36, safeDur);
      const glideDur = Math.min(0.085, safeDur * 0.35);
      let phase = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const curF =
          hasGlide && t < glideDur
            ? startFreq * Math.pow(freq / startFreq, t / glideDur)
            : freq;
        phase += curF / sampleRate;
        const env =
          t < 0.012
            ? (t / 0.012) * 0.48
            : 0.48 * Math.exp(-((t - 0.012) * 3.2) / Math.max(0.05, safeDur - 0.012));
        const raw = sampleTable(WAVETABLES.bassTone, phase) * env;
        const frac = Math.min(1, t / sweepDur);
        const cutoff = 680 * Math.pow(185 / 680, frac);
        const alpha = (2 * Math.PI * cutoff) / (2 * Math.PI * cutoff + sampleRate);
        lp += alpha * (raw - lp);
        buf[i] = lp;
      }
      return buf;
    });
  };

  const renderViolinNote = (freq: number, durSec: number): Float32Array => {
    const safeDur = Math.max(1.0, durSec);
    const dBucket = Math.round(safeDur * 8);
    return getCachedNote(`vl:${Math.round(freq * 10)}:${dBucket}`, () => {
      const len = Math.floor(sampleRate * safeDur);
      const buf = new Float32Array(len);
      const atkSec = Math.min(0.36, safeDur * 0.34);
      const relStart = Math.max(atkSec + 0.05, safeDur - 0.34);
      const lpAlpha = (2 * Math.PI * 2250) / (2 * Math.PI * 2250 + sampleRate);
      let pBow = 0;
      let pWarm = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const vibDepth = 0.4 + Math.min(1, t / Math.min(0.55, safeDur * 0.42)) * 4.4;
        const vib = Math.sin(2 * Math.PI * 5.2 * t) * vibDepth;
        const fSlide = t < 0.048 ? freq * (0.996 + (0.004 * t) / 0.048) : freq;
        pBow += (fSlide + vib) / sampleRate;
        pWarm += (freq * 1.0018 + vib) / sampleRate;
        let env = 0.18;
        if (t < atkSec) env = (t / atkSec) * 0.21;
        else if (t < relStart)
          env = 0.21 - ((t - atkSec) / (relStart - atkSec)) * 0.03;
        else env = 0.18 * Math.max(0, 1 - (t - relStart) / Math.max(0.05, safeDur - relStart));
        const raw =
          (sampleTable(WAVETABLES.warmViolin, pBow) +
            sampleTable(WAVETABLES.triangle, pWarm) * 0.52) *
          env;
        lp += lpAlpha * (raw - lp);
        buf[i] = lp;
      }
      return buf;
    });
  };

  const renderFluteNote = (rawFreq: number, durSec: number): Float32Array => {
    const fluteFreq = normalizeRegister(rawFreq, 392, 988);
    const safeDur = Math.max(0.35, durSec);
    const dBucket = Math.round(safeDur * 8);
    return getCachedNote(`fl:${Math.round(fluteFreq * 10)}:${dBucket}`, () => {
      const len = Math.floor(sampleRate * safeDur);
      const buf = new Float32Array(len);
      const lpAlpha = (2 * Math.PI * 3200) / (2 * Math.PI * 3200 + sampleRate);
      let phase = 0;
      let lp = 0;
      let rng = 0x4b1d2f91 | 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const vibDepth = 0.4 + Math.min(1, t / (safeDur * 0.4)) * 3.0;
        const vib = Math.sin(2 * Math.PI * 5.1 * t) * vibDepth;
        const fSlide =
          t < 0.038 ? fluteFreq * (0.986 + (0.014 * t) / 0.038) : fluteFreq;
        phase += (fSlide + vib) / sampleRate;

        let env = 0.24;
        if (t < 0.075) env = (t / 0.075) * 0.28;
        else if (t > safeDur * 0.68)
          env = 0.24 * Math.max(0, 1 - (t - safeDur * 0.68) / (safeDur * 0.32));

        let breath = 0;
        if (t < 0.2) {
          rng ^= rng << 13;
          rng ^= rng >>> 17;
          rng ^= rng << 5;
          const n = rng * 4.656612873077393e-10;
          const bEnv = t < 0.028 ? (t / 0.028) * 0.068 : 0.068 * Math.exp(-(t - 0.028) * 14);
          breath = n * bEnv;
        }

        const raw = sampleTable(WAVETABLES.fluteTone, phase) * env + breath;
        lp += lpAlpha * (raw - lp);
        buf[i] = lp;
      }
      return buf;
    });
  };

  const renderSonarPulse = (freq: number): Float32Array => {
    return getCachedNote(`sn:${Math.round(freq * 10)}`, () => {
      const len = Math.floor(sampleRate * 2.8);
      const buf = new Float32Array(len);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sampleRate;
        const f = freq * (1.5 - 0.01 * Math.min(1, t / 2.4));
        phase += f / sampleRate;
        const env =
          t < 0.06
            ? (t / 0.06) * 0.22
            : 0.22 * Math.exp(-((t - 0.06) * 5.4) / 2.74);
        buf[i] = Math.sin(phase * Math.PI * 2) * env;
      }
      return buf;
    });
  };

  // 3) Grid & Melodic Instruments
  const sixteenthSec = beatSec / 4;
  const eighthSec = beatSec / 2;
  const stopGridAt =
    exportMode === "cinematic"
      ? structure === "steady"
        ? alignedDuration - 1.2
        : structure === "epic-finale"
          ? alignedDuration - 3.2
          : alignedDuration - 2.4
      : alignedDuration;
  const loopTotalSteps =
    exportMode === "seamless-loop"
      ? Math.max(meter.stepsPerBar16 * 2, Math.round(alignedDuration / sixteenthSec))
      : Math.max(1, Math.floor((stopGridAt - 0.015) / sixteenthSec) + 1);
  const gridStartOffsetSec = 0.012;
  const drumFillsEnabled = params.drumFills !== false;

  if (hasArp) {
    const seq = buildMelodySequence(
      safeProgIndex,
      params.arpPatternMode,
      params.melodySeed
    );
    const arpGain = effArp * 0.28;
    let arpIdx = 0;

    const customMelody =
      params.useCustomMelodySteps &&
      Array.isArray(params.customMelodySteps) &&
      (params.customMelodySteps.length === 8 ||
        params.customMelodySteps.length === 16)
        ? params.customMelodySteps
        : null;

    for (let curStep = 0; curStep < loopTotalSteps; curStep++) {
      const step16 = curStep % meter.stepsPerBar16;
      const curStep8 = step16 >> 1;
      const barIndex = Math.floor(curStep / meter.stepsPerBar16);
      const swingOffsetSec =
        step16 % 2 === 1
          ? sixteenthSec * swing * 0.58
          : step16 % 4 === 2
            ? sixteenthSec * swing * 0.24
            : 0;
      const t = gridStartOffsetSec + curStep * sixteenthSec + swingOffsetSec;
      if (t >= stopGridAt - 0.01) break;
      if (customMelody && customMelody.length === 8 && curStep % 2 !== 0) {
        continue;
      }
      const section = getSection(barIndex, structure);
      if (!isAudibleInSection("arp", section, params)) continue;
      if (!customMelody) {
        if (curStep % 2 !== 0) continue;
        if (density === "minimal" && curStep8 % 2 === 1) continue;
        if (density === "balanced" && section === "bridge" && curStep8 % 2 === 1)
          continue;
      }

      const activeChord = getChordForBar(prog, barIndex, section, params);
      const pitchMult = getSectionPitchMultiplier(section, barIndex, params);
      let baseNoteFreq: number;
      if (customMelody) {
        const idx =
          customMelody[(customMelody.length === 8 ? curStep8 : step16) % customMelody.length];
        if (typeof idx !== "number" || idx < 0) continue;
        baseNoteFreq =
          prog.scalePool[Math.floor(idx) % prog.scalePool.length].freq * pitchMult;
      } else {
        baseNoteFreq = pickArpNoteFreq(
          seq,
          activeChord,
          arpIdx,
          barIndex,
          curStep8,
          section,
          params
        );
      }
      const arpFreq =
        (section === "climax" || (density === "rich" && curStep8 % 4 === 0)) &&
        curStep8 % 2 === 0 &&
        baseNoteFreq * 2 <= 2100
          ? baseNoteFreq * 2
          : baseNoteFreq;
      const panVal = Math.sin(arpIdx * 0.85) * 0.52;
      arpIdx++;

      addMonoToStereo(
        renderArpNote(arpFreq, params.synthTimbre),
        Math.floor(t * sampleRate),
        arpGain,
        panVal,
        dryL,
        dryR,
        delaySendL,
        delaySendR
      );
    }
  }

  const hasGrid =
    hasGuitar ||
    hasAcoustic ||
    hasPiano ||
    hasBass ||
    hasViolin ||
    hasFlute ||
    hasDrums;

  if (hasGrid) {
    const acousticOffsets: Record<number, number> = { 1: 1, 3: 2, 4: 4, 7: 3, 9: 2 };
    const customBass =
      params.useCustomBassSteps &&
      Array.isArray(params.customBassSteps) &&
      (params.customBassSteps.length === 8 || params.customBassSteps.length === 16)
        ? params.customBassSteps
        : null;
    const customDrums =
      params.useCustomDrumPattern && params.customDrumPattern
        ? params.customDrumPattern
        : null;
    let lastBassFreq = 0;

    const triggerDrum = (
      id: PureJsDrumHitId,
      rawTime: number,
      vel: number
    ) => {
      const idx = Math.floor(rawTime * sampleRate);
      addMonoToStereo(
        getDrumHitPcm(id, sampleRate),
        idx,
        effDrums * 0.48 * vel,
        0,
        dryL,
        dryR,
        undefined,
        undefined,
        reverbSendL,
        reverbSendR,
        0.2
      );
    };

    for (let gridStep = 0; gridStep < loopTotalSteps; gridStep++) {
      const step16 = gridStep % meter.stepsPerBar16;
      const stepInBar = step16 >> 1;
      const isEighthBeat = gridStep % 2 === 0;
      const swingOffsetSec =
        step16 % 2 === 1
          ? sixteenthSec * swing * 0.58
          : step16 % 4 === 2
            ? sixteenthSec * swing * 0.24
            : 0;
      const t = gridStartOffsetSec + gridStep * sixteenthSec + swingOffsetSec;
      if (t >= stopGridAt - 0.01) break;
      const barIndex = Math.floor(gridStep / meter.stepsPerBar16);
      const section = getSection(barIndex, structure);
      const activeChord = getChordForBar(prog, barIndex, section, params);
      const pitchMult = getSectionPitchMultiplier(section, barIndex, params);
      const useStagedEntry =
        !params.sectionTimeline &&
        exportMode === "cinematic" &&
        structure !== "steady";

      if (
        isEighthBeat &&
        hasGuitar &&
        isAudibleInSection("guitar", section, params) &&
        t >= (useStagedEntry ? chordBarSec * 0.5 : 0)
      ) {
        const rootFreq = activeChord[0];
        const midBeat = Math.floor(meter.stepsPerBar8 / 2);
        if (section === "bridge" && barIndex % 4 < 2) {
          if (stepInBar === 0 || stepInBar === midBeat) {
            addMonoToStereo(
              renderGuitarHit(rootFreq, "palm-mute"),
              Math.floor(t * sampleRate),
              effGuitar * 0.32,
              stepInBar === 0 ? -0.16 : 0.16,
              dryL,
              dryR,
              delaySendL,
              delaySendR,
              reverbSendL,
              reverbSendR
            );
          }
        } else if (stepInBar === 0 || stepInBar === midBeat) {
          addMonoToStereo(
            renderGuitarHit(rootFreq, "power-chord"),
            Math.floor(t * sampleRate),
            effGuitar * 0.32,
            stepInBar === 0 ? -0.2 : 0.2,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        } else if (stepInBar === 2 || (stepInBar === 5 && density !== "minimal")) {
          addMonoToStereo(
            renderGuitarHit(rootFreq, "palm-mute"),
            Math.floor(t * sampleRate),
            effGuitar * 0.32,
            -0.12,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        } else if (
          (stepInBar === meter.stepsPerBar8 - 2 && density !== "minimal") ||
          ((section === "climax" || density === "rich") &&
            stepInBar === meter.stepsPerBar8 - 1 &&
            barIndex % 2 === 1)
        ) {
          const leadNote = pickEvolvingScaleNote(
            prog.scalePool,
            barIndex,
            stepInBar,
            section,
            params,
            2
          );
          addMonoToStereo(
            renderGuitarHit(leadNote.freq, "lead"),
            Math.floor(t * sampleRate),
            effGuitar * 0.32,
            0.22,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        }
      }

      if (
        isEighthBeat &&
        hasAcoustic &&
        isAudibleInSection("acousticGuitar", section, params) &&
        !(density === "minimal" && stepInBar >= meter.stepsPerBar8 - 1)
      ) {
        const noteIdx =
          (section === "climax" || density === "rich") &&
          stepInBar === meter.stepsPerBar8 - 2
            ? 0
            : acousticOffsets[stepInBar];
        if (noteIdx !== undefined) {
          const mult = stepInBar === meter.stepsPerBar8 - 2 ? 4 : 2;
          const freq = activeChord[noteIdx % activeChord.length] * mult;
          addMonoToStereo(
            renderAcousticNote(freq),
            Math.floor(t * sampleRate),
            effAcoustic * 0.4,
            stepInBar === meter.stepsPerBar8 - 2 ? -0.25 : 0.22,
            dryL,
            dryR,
            undefined,
            undefined,
            reverbSendL,
            reverbSendR
          );
        }
      }

      if (isEighthBeat && hasPiano && isAudibleInSection("piano", section, params)) {
        const midBeat = Math.floor(meter.stepsPerBar8 / 2);
        if (stepInBar === 0) {
          const notes =
            section === "climax" || section === "B" || density === "rich"
              ? [
                  activeChord[0] * 2,
                  activeChord[2] * 2,
                  activeChord[3] * 2,
                  activeChord[4] * 2,
                ]
              : [activeChord[0] * 2, activeChord[2] * 2, activeChord[3] * 2];
          notes.forEach((f, idx) => {
            addMonoToStereo(
              renderPianoNote(f),
              Math.floor((t + idx * 0.025) * sampleRate),
              effPiano * 0.38,
              -0.2 + idx * 0.14,
              dryL,
              dryR,
              delaySendL,
              delaySendR,
              reverbSendL,
              reverbSendR
            );
          });
        } else if (stepInBar === midBeat && !(section === "bridge" && barIndex % 4 < 2)) {
          addMonoToStereo(
            renderPianoNote(activeChord[section === "B" ? 3 : 4] * 2),
            Math.floor(t * sampleRate),
            effPiano * 0.38,
            0.15,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        } else if (density === "rich" && stepInBar === meter.stepsPerBar8 - 2) {
          addMonoToStereo(
            renderPianoNote(activeChord[2] * 4),
            Math.floor(t * sampleRate),
            effPiano * 0.38,
            -0.18,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        }
      }

      if (hasBass && isAudibleInSection("bass", section, params)) {
        if (t >= (useStagedEntry ? chordBarSec * 0.25 : 0)) {
          const midBeat = Math.floor(meter.stepsPerBar8 / 2);
          if (customBass) {
            const len = customBass.length;
            if (!(len === 8 && !isEighthBeat)) {
              const bassIdx = (len === 8 ? stepInBar : step16) % len;
              const noteIdx = customBass[bassIdx];
              if (typeof noteIdx === "number" && noteIdx >= 0) {
                const stepDur = len === 8 ? eighthSec : sixteenthSec;
                let holdSteps = 1;
                for (let k = 1; k <= 3; k++) {
                  if (customBass[(bassIdx + k) % len] < 0) holdSteps++;
                  else break;
                }
                const noteFreq =
                  prog.scalePool[Math.floor(noteIdx) % prog.scalePool.length].freq *
                  pitchMult;
                addMonoToStereo(
                  renderBassNote(
                    noteFreq,
                    Math.max(stepDur * 0.9, stepDur * holdSteps * 0.92),
                    lastBassFreq
                  ),
                  Math.floor(t * sampleRate),
                  effBass * 0.42,
                  0,
                  dryL,
                  dryR
                );
                lastBassFreq = noteFreq;
              }
            }
          } else if (
            isEighthBeat &&
            (stepInBar === 0 ||
              stepInBar === Math.max(2, midBeat - 1) ||
              stepInBar === midBeat ||
              stepInBar === meter.stepsPerBar8 - 2) &&
            !(density === "minimal" && stepInBar !== 0 && stepInBar !== midBeat) &&
            !(section === "bridge" && barIndex % 4 < 2 && stepInBar !== 0)
          ) {
            const freq =
              stepInBar === 0 || stepInBar === midBeat
                ? activeChord[0]
                : stepInBar === Math.max(2, midBeat - 1)
                  ? activeChord[section === "B" || section === "climax" ? 2 : 1]
                  : activeChord[0] * 2;
            const dur =
              section === "bridge" && barIndex % 4 < 2
                ? eighthSec * 3.4
                : stepInBar === Math.max(2, midBeat - 1) ||
                    stepInBar === meter.stepsPerBar8 - 2
                  ? eighthSec * 0.9
                  : eighthSec * 1.85;
            addMonoToStereo(
              renderBassNote(freq, dur, lastBassFreq),
              Math.floor(t * sampleRate),
              effBass * 0.42,
              0,
              dryL,
              dryR
            );
            lastBassFreq = freq;
          }
        }
      }

      if (
        isEighthBeat &&
        hasViolin &&
        isAudibleInSection("violin", section, params) &&
        (stepInBar === 0 || (stepInBar === Math.floor(meter.stepsPerBar8 / 2) && density !== "minimal"))
      ) {
        const suppressed =
          density !== "rich" &&
          hasFlute &&
          isAudibleInSection("flute", section, params) &&
          (((section === "A" || section === "B") && barIndex % 2 === 1) ||
            (section === "bridge" && barIndex % 4 < 2));
        if (t >= (useStagedEntry ? chordBarSec * 0.25 : 0) && !suppressed) {
          const note = pickEvolvingScaleNote(
            prog.scalePool,
            barIndex,
            stepInBar,
            section,
            params,
            0
          );
          const freq =
            (section === "climax" || density === "rich") && note.freq * 1.5 <= 1180
              ? note.freq * 1.5
              : note.freq;
          const maxDur = Math.max(
            0.9,
            Math.min(eighthSec * 3.8, alignedDuration - t - 0.1)
          );
          addMonoToStereo(
            renderViolinNote(freq, maxDur),
            Math.floor(t * sampleRate),
            effViolin * 0.34,
            -0.2,
            dryL,
            dryR,
            undefined,
            undefined,
            reverbSendL,
            reverbSendR
          );
        }
      }

      if (
        isEighthBeat &&
        hasFlute &&
        isAudibleInSection("flute", section, params) &&
        (stepInBar === 2 ||
          (stepInBar === meter.stepsPerBar8 - 2 && density !== "minimal"))
      ) {
        const suppressed =
          density !== "rich" &&
          hasViolin &&
          isAudibleInSection("violin", section, params) &&
          (section === "A" || section === "B") &&
          barIndex % 2 === 0;
        if (!suppressed) {
          const offset = section === "climax" ? 2 : section === "B" ? 1 : 0;
          const note = pickEvolvingScaleNote(
            prog.scalePool,
            barIndex,
            stepInBar,
            section,
            params,
            offset + 1
          );
          const targetDur = eighthSec * (section === "bridge" ? 3.0 : 2.4);
          const maxDur = Math.max(
            0.45,
            Math.min(targetDur, alignedDuration - t - 0.1)
          );
          addMonoToStereo(
            renderFluteNote(note.freq, maxDur),
            Math.floor(t * sampleRate),
            effFlute * 0.34,
            0.24,
            dryL,
            dryR,
            delaySendL,
            delaySendR,
            reverbSendL,
            reverbSendR
          );
        }
      }

      if (
        hasDrums &&
        isAudibleInSection("drums", section, params) &&
        (customDrums ||
          params.rhythmStyle === "trap" ||
          (drumFillsEnabled && barIndex % 4 === 3 && step16 >= meter.stepsPerBar16 - 4) ||
          (isEighthBeat && !(density === "minimal" && stepInBar % 2 === 1)))
      ) {
        if (t >= (useStagedEntry ? chordBarSec * 0.5 : 0)) {
          const style: RhythmStyle = params.rhythmStyle;
          const barInSection = barIndex % 4;
          const secBoost =
            section === "climax"
              ? 1.08
              : section === "bridge" && barInSection < 2
                ? 0.78
                : 1.0;

          if (customDrums) {
            const len = customDrums.kick.length === 8 ? 8 : 16;
            if (!(len === 8 && !isEighthBeat)) {
              const dIdx = (len === 8 ? stepInBar : step16) % len;
              const isOddSub = len === 8 ? dIdx % 2 === 1 : step16 % 2 === 1;
              const isDownbeat = step16 === 0;
              const isHalfbar = step16 === Math.floor(meter.stepsPerBar16 / 2);
              const isEighthHit = step16 % 2 === 0;
              const swingDelay =
                isOddSub
                  ? style === "lofi" || style === "bossa" || style === "reggae"
                    ? 0.008
                    : style === "orchestral" || style === "ambient"
                      ? 0.002
                      : 0.004
                  : 0;
              const drumTime = t + swingDelay;
              const customVel =
                (isDownbeat
                  ? 1.0
                  : isHalfbar
                    ? 0.94
                    : isEighthHit
                      ? 0.88
                      : 0.72) * secBoost;

              if (customDrums.kick[dIdx]) {
                const kickId: PureJsDrumHitId =
                  style === "electronic"
                    ? "elec-kick"
                    : style === "lofi"
                      ? "lofi-kick"
                      : style === "orchestral"
                        ? "orch-timp-a"
                        : style === "bossa"
                          ? "bossa-kick"
                          : style === "reggae"
                            ? "reggae-kick"
                            : style === "trap"
                              ? "trap-808"
                              : "rock-kick";
                triggerDrum(kickId, drumTime, 0.76 * customVel);
              }
              if (customDrums.snare[dIdx]) {
                const snareId: PureJsDrumHitId =
                  style === "electronic"
                    ? "elec-clap"
                    : style === "lofi"
                      ? "lofi-snare"
                      : style === "orchestral"
                        ? "orch-roll"
                        : style === "bossa"
                          ? "bossa-rim"
                          : style === "reggae"
                            ? "reggae-rim"
                            : style === "trap"
                              ? "trap-clap"
                              : style === "ambient"
                                ? "ambient-brush"
                                : "rock-snare";
                triggerDrum(snareId, drumTime, 1);
              }
              if (customDrums.hat[dIdx]) {
                const hatId: PureJsDrumHitId =
                  style === "electronic"
                    ? "hat-elec-closed"
                    : style === "lofi"
                      ? "hat-lofi"
                      : style === "orchestral"
                        ? "orch-cym"
                        : style === "bossa"
                          ? "bossa-shaker"
                          : style === "trap"
                            ? "trap-hat"
                            : style === "ambient"
                              ? "ambient-brush"
                              : "hat-rock-down";
                triggerDrum(hatId, drumTime, isEighthHit ? 1 : 0.74);
              }
            }
          } else {
            const isFillZone =
              drumFillsEnabled &&
              barIndex % 4 === 3 &&
              step16 >= meter.stepsPerBar16 - 4;

            if (isFillZone) {
              const fillStep = step16 - (meter.stepsPerBar16 - 4);
              if (fillStep === 0) {
                triggerDrum(
                  style === "bossa"
                    ? "bossa-rim"
                    : style === "trap"
                      ? "trap-clap"
                      : "fill-tom-hi",
                  t,
                  0.88 * secBoost
                );
              } else if (fillStep === 1 && style !== "ambient") {
                triggerDrum("rock-snare-fill", t, 0.78 * secBoost);
              } else if (fillStep === 2) {
                triggerDrum("fill-tom-lo", t, 0.92 * secBoost);
              } else if (fillStep === 3 && style !== "ambient") {
                triggerDrum(
                  style === "electronic" || style === "trap"
                    ? "trap-clap"
                    : "rock-snare-fill",
                  t,
                  0.95 * secBoost
                );
              }
            } else if (style === "trap") {
              const midStep16 = Math.floor(meter.stepsPerBar16 / 2);
              if (
                step16 === 0 ||
                step16 === 6 ||
                step16 === Math.max(8, midStep16 + 2) ||
                (barIndex % 2 === 1 && step16 === meter.stepsPerBar16 - 2)
              ) {
                triggerDrum("trap-808", t, 0.85 * secBoost);
              }
              if (step16 === midStep16 || (meter.id === "5/4" && step16 === 12)) {
                triggerDrum("trap-clap", t, 0.98 * secBoost);
              }
              if (
                isEighthBeat ||
                step16 === meter.stepsPerBar16 - 5 ||
                step16 === meter.stepsPerBar16 - 3 ||
                (section === "climax" && step16 >= 8)
              ) {
                triggerDrum("trap-hat", t, (isEighthBeat ? 0.92 : 0.62) * secBoost);
              }
            } else if (
              isEighthBeat &&
              !(
                section === "bridge" &&
                barInSection < 2 &&
                stepInBar !== 0 &&
                stepInBar !== Math.floor(meter.stepsPerBar8 / 2) &&
                stepInBar % 2 !== 0
              )
            ) {
              const swingDelay =
                stepInBar % 2 === 1
                  ? style === "lofi" || style === "bossa" || style === "reggae"
                    ? 0.011
                    : style === "orchestral" || style === "ambient"
                      ? 0.003
                      : 0.005
                  : 0;
              const drumTime = t + swingDelay;
              const mid8 = Math.floor(meter.stepsPerBar8 / 2);
              const grooveVel =
                (stepInBar === 0
                  ? 1.0
                  : stepInBar === mid8
                    ? 0.94
                    : stepInBar % 2 === 0
                      ? 0.88
                      : 0.76) * secBoost;

              const isBackbeat =
                meter.id === "3/4"
                  ? stepInBar === 2 || stepInBar === 4
                  : meter.id === "6/8"
                    ? stepInBar === 3
                    : meter.id === "5/4"
                      ? stepInBar === 4 || stepInBar === 8
                      : stepInBar === 2 || stepInBar === 6;

              if (style === "electronic") {
                if (stepInBar % 2 === 0) {
                  triggerDrum("elec-kick", drumTime, 0.78 * grooveVel);
                }
                if (isBackbeat) {
                  triggerDrum("elec-clap", drumTime, 1);
                }
                triggerDrum(
                  stepInBar % 2 === 1 ? "hat-elec-open" : "hat-elec-closed",
                  drumTime,
                  1
                );
              } else if (style === "lofi") {
                if (stepInBar === 0 || stepInBar === 3 || stepInBar === mid8 + 1) {
                  triggerDrum(
                    "lofi-kick",
                    drumTime,
                    stepInBar === 3 ? 0.44 : 0.68
                  );
                }
                if (isBackbeat || (stepInBar === meter.stepsPerBar8 - 1 && barIndex % 2 === 1)) {
                  triggerDrum(
                    stepInBar === meter.stepsPerBar8 - 1 ? "lofi-ghost" : "lofi-snare",
                    drumTime,
                    1
                  );
                }
                if (stepInBar % 2 === 0 || stepInBar === meter.stepsPerBar8 - 1) {
                  triggerDrum("hat-lofi", drumTime, 1);
                }
              } else if (style === "orchestral") {
                if (
                  stepInBar === 0 ||
                  stepInBar === mid8 ||
                  (stepInBar === meter.stepsPerBar8 - 2 && barIndex % 2 === 1)
                ) {
                  triggerDrum(
                    stepInBar === 0 ? "orch-timp-a" : "orch-timp-b",
                    drumTime,
                    stepInBar === 0 ? 0.72 : 0.54
                  );
                }
                if (stepInBar === 0 && barIndex % 2 === 0) {
                  triggerDrum("orch-cym", drumTime, 1);
                }
                if (isBackbeat) {
                  triggerDrum("orch-roll", drumTime, 1);
                }
              } else if (style === "bossa") {
                if (stepInBar === 0 || stepInBar === 3 || stepInBar === mid8 || stepInBar === meter.stepsPerBar8 - 1) {
                  triggerDrum(
                    "bossa-kick",
                    drumTime,
                    (stepInBar === 0 || stepInBar === mid8 ? 0.74 : 0.52) * grooveVel
                  );
                }
                if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5 || (meter.stepsPerBar8 >= 8 && stepInBar === 6)) {
                  triggerDrum("bossa-rim", drumTime, 0.88 * secBoost);
                }
                triggerDrum("bossa-shaker", drumTime, stepInBar % 2 === 0 ? 0.9 : 0.65);
              } else if (style === "reggae") {
                if (stepInBar === mid8 || (barIndex % 2 === 1 && stepInBar === 0)) {
                  triggerDrum("reggae-kick", drumTime, 0.78 * grooveVel);
                }
                if (isBackbeat || stepInBar === mid8) {
                  triggerDrum("reggae-rim", drumTime, 0.94 * secBoost);
                }
                if (stepInBar % 2 === 1 || stepInBar === 0) {
                  triggerDrum(
                    stepInBar % 2 === 1 ? "hat-elec-open" : "hat-lofi",
                    drumTime,
                    stepInBar % 2 === 1 ? 0.72 : 0.55
                  );
                }
              } else if (style === "ambient") {
                if (stepInBar === 0) {
                  triggerDrum("bossa-kick", drumTime, 0.54 * grooveVel);
                }
                if (stepInBar === mid8 || (stepInBar === meter.stepsPerBar8 - 1 && barIndex % 2 === 1)) {
                  triggerDrum("ambient-brush", drumTime, 0.85 * secBoost);
                }
                if (stepInBar === 0 && barIndex % 4 === 0) {
                  triggerDrum("orch-cym", drumTime, 0.55);
                }
              } else {
                if (stepInBar === 0 && barIndex % 2 === 0) {
                  triggerDrum("hat-rock-crash", drumTime, 1);
                }
                if (
                  stepInBar === 0 ||
                  stepInBar === mid8 ||
                  stepInBar === 3 ||
                  (stepInBar === meter.stepsPerBar8 - 1 && barIndex % 2 === 1)
                ) {
                  triggerDrum(
                    "rock-kick",
                    drumTime,
                    (stepInBar === 3 || stepInBar === meter.stepsPerBar8 - 1 ? 0.48 : 0.74) *
                      grooveVel
                  );
                }
                if (
                  isBackbeat ||
                  (stepInBar === meter.stepsPerBar8 - 1 && barIndex % 4 === 3) ||
                  (stepInBar === Math.max(1, mid8 + 1) && barIndex % 2 === 1)
                ) {
                  const hit: PureJsDrumHitId =
                    stepInBar === Math.max(1, mid8 + 1) && barIndex % 2 === 1
                      ? "rock-snare-ghost"
                      : stepInBar === meter.stepsPerBar8 - 1 && barIndex % 4 === 3
                        ? "rock-snare-fill"
                        : "rock-snare";
                  triggerDrum(hit, drumTime, 1);
                }
                triggerDrum(
                  stepInBar % 2 === 0 ? "hat-rock-down" : "hat-rock-up",
                  drumTime,
                  1
                );
              }
            }
          }
        }
      }
    }
  }

  // 4) Sonar pulses
  if (hasSonar) {
    const sonarStepSec = beatSec * 6;
    const stopSonarAt =
      exportMode === "cinematic"
        ? structure === "steady"
          ? alignedDuration - 1.6
          : structure === "epic-finale"
            ? alignedDuration - 3.4
            : alignedDuration - 3.0
        : alignedDuration - 0.5;
    let sonarIdx = 0;

    for (let t = beatSec * 2; t < stopSonarAt; t += sonarStepSec) {
      const barIdx = Math.floor(t / barSec);
      const sonarSection = getSection(barIdx, structure);
      if (!isAudibleInSection("sonar", sonarSection, params)) {
        sonarIdx++;
        continue;
      }
      const mult = getSectionPitchMultiplier(sonarSection, barIdx, params);
      const note = prog.scalePool[(sonarIdx * 3) % prog.scalePool.length];
      const pan = (sonarIdx % 2 === 0 ? -1 : 1) * 0.65;
      sonarIdx++;
      addMonoToStereo(
        renderSonarPulse(note.freq * mult),
        Math.floor(t * sampleRate),
        effSonar * 0.3,
        pan,
        dryL,
        dryR,
        delaySendL,
        delaySendR,
        reverbSendL,
        reverbSendR
      );
    }
  }

  // 5) Ping-Pong Delay
  if (delaySendL && delaySendR) {
    let dt = beatSec * 0.75;
    if (dt > 0.56) dt = beatSec * 0.5;
    dt = Math.max(0.18, Math.min(0.56, dt));
    const dFrames = Math.max(1, Math.floor(dt * sampleRate));
    const ringL = new Float32Array(dFrames);
    const ringR = new Float32Array(dFrames);
    const toneAlpha = (2 * Math.PI * 2150) / (2 * Math.PI * 2150 + sampleRate);
    let toneLp = 0;
    let ringIdx = 0;
    const [pLL, pLR] = panGains(-0.58);
    const [pRL, pRR] = panGains(0.58);
    const delayWetLevel = delayMix * 1.48;
    const delayFeedback = Math.min(0.62, 0.18 + delayMix * 0.44);

    for (let i = 0; i < totalFrames; i++) {
      const inMono = (delaySendL[i] + delaySendR[i]) * 0.5 * 0.78;
      const tapL = ringL[ringIdx];
      const tapR = ringR[ringIdx];
      toneLp += toneAlpha * (tapL - toneLp);
      ringR[ringIdx] = toneLp;
      ringL[ringIdx] = inMono + tapR * delayFeedback;
      ringIdx = (ringIdx + 1) % dFrames;

      const wetL = (toneLp * pLL + tapR * pRL) * delayWetLevel;
      const wetR = (toneLp * pLR + tapR * pRR) * delayWetLevel;
      dryL[i] += wetL;
      dryR[i] += wetR;
      if (reverbSendL && reverbSendR) {
        reverbSendL[i] += wetL * 0.52;
        reverbSendR[i] += wetR * 0.52;
      }
    }
  }

  // 6) 4-Line Stereo Comb Reverb + Dry/Wet Mix
  const dryMult = 1 - params.reverbMix * 0.42;
  const masterL = new Float32Array(totalFrames);
  const masterR = new Float32Array(totalFrames);

  if (reverbSendL && reverbSendR) {
    const finish: StudioFinish = params.studioFinish;
    const spaceMult =
      finish === "deep-space" ? 1.2 : finish === "retro-lofi" ? 0.85 : 1.0;
    const wetMult = params.reverbMix * 0.88 * spaceMult * 0.32;
    const preFrames = Math.max(
      1,
      Math.floor((finish === "deep-space" ? 0.024 : 0.016) * sampleRate)
    );
    const preRing = new Float32Array(preFrames);
    let preIdx = 0;
    const inToneHz =
      finish === "retro-lofi" ? 2400 : finish === "deep-space" ? 5400 : 4400;
    const inToneAlpha =
      (2 * Math.PI * inToneHz) / (2 * Math.PI * inToneHz + sampleRate);
    let inToneLp = 0;

    const delayTimes =
      finish === "deep-space"
        ? [0.037, 0.047, 0.059, 0.071]
        : finish === "retro-lofi"
          ? [0.027, 0.033, 0.041, 0.049]
          : [0.029, 0.037, 0.043, 0.053];
    const fb =
      finish === "deep-space" ? 0.64 : finish === "retro-lofi" ? 0.48 : 0.54;
    const dampHz =
      finish === "retro-lofi" ? 2100 : finish === "deep-space" ? 4200 : 3400;
    const dampAlpha =
      (2 * Math.PI * dampHz) / (2 * Math.PI * dampHz + sampleRate);
    const pans = [-0.76, 0.76, -0.34, 0.34];

    const cLen0 = Math.floor(delayTimes[0] * sampleRate);
    const cLen1 = Math.floor(delayTimes[1] * sampleRate);
    const cLen2 = Math.floor(delayTimes[2] * sampleRate);
    const cLen3 = Math.floor(delayTimes[3] * sampleRate);
    const cBuf0 = new Float32Array(cLen0);
    const cBuf1 = new Float32Array(cLen1);
    const cBuf2 = new Float32Array(cLen2);
    const cBuf3 = new Float32Array(cLen3);
    let ci0 = 0;
    let ci1 = 0;
    let ci2 = 0;
    let ci3 = 0;
    let d0 = 0;
    let d1 = 0;
    let d2 = 0;
    let d3 = 0;
    const [g0L, g0R] = panGains(pans[0]);
    const [g1L, g1R] = panGains(pans[1]);
    const [g2L, g2R] = panGains(pans[2]);
    const [g3L, g3R] = panGains(pans[3]);

    for (let i = 0; i < totalFrames; i++) {
      const monoIn = (reverbSendL[i] + reverbSendR[i]) * 0.5;
      const preOut = preRing[preIdx];
      preRing[preIdx] = monoIn;
      preIdx = (preIdx + 1) % preFrames;
      inToneLp += inToneAlpha * (preOut - inToneLp);

      d0 += dampAlpha * (cBuf0[ci0] - d0);
      cBuf0[ci0] = inToneLp + d0 * fb;
      ci0 = (ci0 + 1) % cLen0;

      d1 += dampAlpha * (cBuf1[ci1] - d1);
      cBuf1[ci1] = inToneLp + d1 * fb;
      ci1 = (ci1 + 1) % cLen1;

      d2 += dampAlpha * (cBuf2[ci2] - d2);
      cBuf2[ci2] = inToneLp + d2 * fb;
      ci2 = (ci2 + 1) % cLen2;

      d3 += dampAlpha * (cBuf3[ci3] - d3);
      cBuf3[ci3] = inToneLp + d3 * fb;
      ci3 = (ci3 + 1) % cLen3;

      const revL = (d0 * g0L + d1 * g1L + d2 * g2L + d3 * g3L) * wetMult;
      const revR = (d0 * g0R + d1 * g1R + d2 * g2R + d3 * g3R) * wetMult;
      masterL[i] = dryL[i] * dryMult + revL;
      masterR[i] = dryR[i] * dryMult + revR;
    }
  } else {
    for (let i = 0; i < totalFrames; i++) {
      masterL[i] = dryL[i] * dryMult;
      masterR[i] = dryR[i] * dryMult;
    }
  }

  // 6.5) Warm Analog / Industrial Drive Saturation
  if (driveAmt > 0.005) {
    const k = 1 + driveAmt * 4.5;
    const invNorm = 1 / Math.tanh(k);
    const outScale = invNorm / (1 + driveAmt * 0.22);
    for (let i = 0; i < totalFrames; i++) {
      const xL = masterL[i] * k;
      const xR = masterR[i] * k;
      const tL =
        xL >= 3 ? 1 : xL <= -3 ? -1 : (xL * (27 + xL * xL)) / (27 + 9 * xL * xL);
      const tR =
        xR >= 3 ? 1 : xR <= -3 ? -1 : (xR * (27 + xR * xR)) / (27 + 9 * xR * xR);
      masterL[i] = tL * outScale;
      masterR[i] = tR * outScale;
    }
  }

  // 6.6) 3-Band Master Equalizer + Mastering Profile
  const eqLowDb = Math.max(-12, Math.min(12, params.eqLowDb ?? 0));
  const eqMidDb = Math.max(-12, Math.min(12, params.eqMidDb ?? 0));
  const eqHighDb = Math.max(-12, Math.min(12, params.eqHighDb ?? 0));
  applyStereoBiquad(masterL, masterR, sampleRate, "lowshelf", 115, 0.707, eqLowDb);
  applyStereoBiquad(masterL, masterR, sampleRate, "peaking", 1000, 0.85, eqMidDb);
  applyStereoBiquad(masterL, masterR, sampleRate, "highshelf", 4800, 0.707, eqHighDb);

  const masteringProfile: MasteringProfileId = params.masteringProfile ?? "clean";
  if (masteringProfile === "industrial-weight") {
    applyStereoBiquad(masterL, masterR, sampleRate, "lowshelf", 85, 0.707, 3.0);
    applyStereoBiquad(masterL, masterR, sampleRate, "peaking", 2200, 0.9, 1.8);
  } else if (masteringProfile === "cinema-epic") {
    applyStereoBiquad(masterL, masterR, sampleRate, "lowshelf", 100, 0.707, 2.2);
    applyStereoBiquad(masterL, masterR, sampleRate, "highshelf", 6500, 0.707, 2.6);
  } else if (masteringProfile === "lofi-tape") {
    applyStereoBiquad(masterL, masterR, sampleRate, "lowshelf", 150, 0.707, 1.8);
    applyStereoBiquad(masterL, masterR, sampleRate, "highshelf", 4200, 0.707, -4.2);
  }

  // 7) Master Envelope + Studio Finish Tone
  const targetMaster = Math.max(0.18, params.masterVolume * 0.65);
  const finishHz =
    params.studioFinish === "retro-lofi"
      ? 3200
      : params.studioFinish === "deep-space"
        ? 15500
        : 18000;
  const finishAlpha =
    (2 * Math.PI * finishHz) / (2 * Math.PI * finishHz + sampleRate);
  let finL = 0;
  let finR = 0;

  if (exportMode === "cinematic") {
    const tFadeIn = Math.min(1.6, alignedDuration * 0.2);
    const tSteadyAttack = Math.min(0.25, tFadeIn);
    const tSteadyRelease = Math.max(tFadeIn + 0.1, alignedDuration - 1.4);
    const tEpicAttack = Math.min(1.8, alignedDuration * 0.22);
    const tEpicClimax = Math.max(tEpicAttack + 0.1, alignedDuration * 0.72);
    const tEpicRelease = Math.max(
      tEpicClimax + 0.05,
      alignedDuration - Math.min(3.5, alignedDuration * 0.2)
    );
    const tCresAttack = Math.min(1.6, alignedDuration * 0.2);
    const tCresPeak = Math.max(tCresAttack + 0.1, alignedDuration * 0.62);
    const tCresRelease = Math.max(
      tCresPeak + 0.05,
      alignedDuration - Math.min(2.6, alignedDuration * 0.2)
    );

    for (let i = 0; i < totalFrames; i++) {
      const t = i / sampleRate;
      let env = targetMaster;
      if (structure === "steady") {
        if (t < tSteadyAttack) env = (t / tSteadyAttack) * targetMaster;
        else if (t > tSteadyRelease)
          env =
            targetMaster *
            Math.max(
              0,
              1 - (t - tSteadyRelease) / Math.max(0.05, alignedDuration - tSteadyRelease)
            );
      } else if (structure === "epic-finale") {
        if (t < tEpicAttack) env = (t / tEpicAttack) * targetMaster * 0.72;
        else if (t < tEpicClimax) {
          const p = (t - tEpicAttack) / (tEpicClimax - tEpicAttack);
          env =
            targetMaster * 0.72 +
            p * (Math.min(0.92, targetMaster * 1.15) - targetMaster * 0.72);
        } else if (t < tEpicRelease) {
          const p = (t - tEpicClimax) / (tEpicRelease - tEpicClimax);
          const peak = Math.min(0.92, targetMaster * 1.15);
          env = peak + p * (targetMaster * 0.94 - peak);
        } else {
          env =
            targetMaster *
            0.94 *
            Math.max(
              0,
              1 - (t - tEpicRelease) / Math.max(0.05, alignedDuration - tEpicRelease)
            );
        }
      } else {
        if (t < tCresAttack) env = (t / tCresAttack) * targetMaster * 0.85;
        else if (t < tCresPeak) {
          const p = (t - tCresAttack) / (tCresPeak - tCresAttack);
          env =
            targetMaster * 0.85 +
            p * (Math.min(0.88, targetMaster * 1.1) - targetMaster * 0.85);
        } else if (t < tCresRelease) {
          const p = (t - tCresPeak) / (tCresRelease - tCresPeak);
          const peak = Math.min(0.88, targetMaster * 1.1);
          env = peak + p * (targetMaster * 0.9 - peak);
        } else {
          env =
            targetMaster *
            0.9 *
            Math.max(
              0,
              1 - (t - tCresRelease) / Math.max(0.05, alignedDuration - tCresRelease)
            );
        }
      }
      finL += finishAlpha * (masterL[i] * env - finL);
      finR += finishAlpha * (masterR[i] * env - finR);
      masterL[i] = finL;
      masterR[i] = finR;
    }
  } else {
    for (let i = 0; i < totalFrames; i++) {
      finL += finishAlpha * (masterL[i] * targetMaster - finL);
      finR += finishAlpha * (masterR[i] * targetMaster - finR);
      masterL[i] = finL;
      masterR[i] = finR;
    }
  }

  // 8) Seamless Loop Folding + Peak Normalization
  let outL = masterL;
  let outR = masterR;

  if (exportMode === "seamless-loop") {
    const foldedL = new Float32Array(loopFrames);
    const foldedR = new Float32Array(loopFrames);
    foldedL.set(masterL.subarray(0, loopFrames));
    foldedR.set(masterR.subarray(0, loopFrames));

    const tailFrames = Math.min(totalFrames - loopFrames, loopFrames);
    const tailFadeStart = Math.min(tailFrames, bedOverlapSamples);
    const tailFadeSpan = Math.max(1, tailFrames - tailFadeStart);

    for (let i = 0; i < tailFrames; i++) {
      const tailWeight =
        i < tailFadeStart ? 1 : 1 - (i - tailFadeStart) / tailFadeSpan;
      foldedL[i] += masterL[loopFrames + i] * tailWeight;
      foldedR[i] += masterR[loopFrames + i] * tailWeight;
    }

    // Smooth any tiny residual sample offset right at the wrap seam (zero-click guarantee)
    const microFrames = Math.min(Math.floor(sampleRate * 0.005), loopFrames);
    if (microFrames > 1) {
      const deltaL = foldedL[loopFrames - 1] - foldedL[0];
      const deltaR = foldedR[loopFrames - 1] - foldedR[0];
      for (let i = 0; i < microFrames; i++) {
        const w = 1 - i / microFrames;
        foldedL[i] += deltaL * w;
        foldedR[i] += deltaR * w;
      }
    }

    outL = foldedL;
    outR = foldedR;
  }

  let peak = 0;
  for (let i = 0; i < outL.length; i++) {
    const aL = outL[i] < 0 ? -outL[i] : outL[i];
    const aR = outR[i] < 0 ? -outR[i] : outR[i];
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }
  if (peak > 0.001) {
    const targetPeak = 0.92;
    const gain =
      peak > targetPeak ? targetPeak / peak : Math.min(4.2, targetPeak / peak);
    if (Math.abs(gain - 1) >= 0.02 || peak > 0.96) {
      for (let i = 0; i < outL.length; i++) {
        const sL = outL[i] * gain;
        const sR = outR[i] * gain;
        outL[i] = sL > 0.985 || sL < -0.985 ? Math.tanh(sL) : sL;
        outR[i] = sR > 0.985 || sR < -0.985 ? Math.tanh(sR) : sR;
      }
    }
  }

  return {
    left: outL,
    right: outR,
    sampleRate,
    exportMode,
    exportFormat,
    actualDurationSeconds: Math.round((outL.length / sampleRate) * 10) / 10,
  };
}

export function createAudioBufferFromStereoPcm(
  sampleRate: number,
  left: Float32Array,
  right: Float32Array,
  fallbackAudioCtx?: BaseAudioContext | null
): AudioBuffer {
  let buffer: AudioBuffer | null = null;
  if (typeof AudioBuffer === "function") {
    try {
      buffer = new AudioBuffer({
        length: left.length,
        numberOfChannels: 2,
        sampleRate,
      });
    } catch {
      buffer = null;
    }
  }
  if (!buffer && fallbackAudioCtx) {
    try {
      buffer = fallbackAudioCtx.createBuffer(2, left.length, sampleRate);
    } catch {
      buffer = null;
    }
  }
  if (!buffer) {
    const helperCtx = new OfflineAudioContext(2, 1, sampleRate);
    buffer = helperCtx.createBuffer(2, left.length, sampleRate);
  }
  buffer.getChannelData(0).set(left);
  buffer.getChannelData(1).set(right);
  return buffer;
}
