import { sanitizeEngineParams } from "../audio/solarisSynthEngine";
import type { SynthParams } from "../types/solaris";

/** Parâmetros no formato aceito por firestore.rules. Mantenha os dois juntos. */
export function toFirestoreSynthParams(raw: SynthParams): Record<string, unknown> {
  const sp = sanitizeEngineParams(raw);
  const out: Record<string, unknown> = {
    filterCutoff: Math.min(8000, Math.max(120, sp.filterCutoff)),
    reverbMix: sp.reverbMix,
    synthPadMix: sp.synthPadMix,
    subDroneGain: sp.subDroneGain,
    cosmicWindGain: sp.cosmicWindGain,
    sonarPulseGain: sp.sonarPulseGain,
    arpeggioGain: sp.arpeggioGain,
    guitarGain: sp.guitarGain,
    acousticGuitarGain: sp.acousticGuitarGain,
    pianoGain: sp.pianoGain,
    violinGain: sp.violinGain,
    bassGain: sp.bassGain,
    fluteGain: sp.fluteGain,
    drumsGain: sp.drumsGain,
    rhythmStyle: sp.rhythmStyle,
    studioFinish: sp.studioFinish,
    arrangementStructure: sp.arrangementStructure ?? "crescendo",
    melodyDensity: sp.melodyDensity ?? "balanced",
    tempoBpm: Math.min(200, Math.max(40, sp.tempoBpm)),
    progressionIndex: Math.trunc(sp.progressionIndex),
    masterVolume: Math.min(1, Math.max(0.05, sp.masterVolume)),
    synthTimbre: sp.synthTimbre,
    arpPatternMode: sp.arpPatternMode,
    melodySeed: Math.trunc(sp.melodySeed),
    mutedInstruments: (sp.mutedInstruments ?? []).slice(0, 12),
    soloedInstruments: (sp.soloedInstruments ?? []).slice(0, 12),
  };

  if (sp.sectionTimeline) {
    out.sectionTimeline = {
      A: sp.sectionTimeline.A.slice(0, 12),
      B: sp.sectionTimeline.B.slice(0, 12),
      climax: sp.sectionTimeline.climax.slice(0, 12),
      bridge: sp.sectionTimeline.bridge.slice(0, 12),
    };
  }
  if (typeof sp.useCustomDrumPattern === "boolean") {
    out.useCustomDrumPattern = sp.useCustomDrumPattern;
  }
  if (sp.customDrumPattern) {
    out.customDrumPattern = {
      kick: sp.customDrumPattern.kick.slice(0, 16),
      snare: sp.customDrumPattern.snare.slice(0, 16),
      hat: sp.customDrumPattern.hat.slice(0, 16),
    };
  }
  if (typeof sp.useCustomMelodySteps === "boolean") {
    out.useCustomMelodySteps = sp.useCustomMelodySteps;
  }
  if (sp.customMelodySteps) {
    out.customMelodySteps = sp.customMelodySteps
      .slice(0, 16)
      .map((n) => Math.trunc(n));
  }
  if (typeof sp.useCustomBassSteps === "boolean") {
    out.useCustomBassSteps = sp.useCustomBassSteps;
  }
  if (sp.customBassSteps) {
    out.customBassSteps = sp.customBassSteps
      .slice(0, 16)
      .map((n) => Math.trunc(n));
  }
  if (typeof sp.swingAmount === "number") {
    out.swingAmount = sp.swingAmount;
  }
  if (typeof sp.delayMix === "number") {
    out.delayMix = sp.delayMix;
  }
  if (typeof sp.driveAmount === "number") {
    out.driveAmount = sp.driveAmount;
  }
  if (typeof sp.lfoDepth === "number") {
    out.lfoDepth = sp.lfoDepth;
  }
  if (typeof sp.lfoRateHz === "number") {
    out.lfoRateHz = sp.lfoRateHz;
  }
  if (typeof sp.eqLowDb === "number") {
    out.eqLowDb = sp.eqLowDb;
  }
  if (typeof sp.eqMidDb === "number") {
    out.eqMidDb = sp.eqMidDb;
  }
  if (typeof sp.eqHighDb === "number") {
    out.eqHighDb = sp.eqHighDb;
  }
  if (sp.masteringProfile) {
    out.masteringProfile = sp.masteringProfile;
  }
  if (typeof sp.transposeSemitones === "number") {
    out.transposeSemitones = Math.trunc(sp.transposeSemitones);
  }
  if (sp.timeSignature) {
    out.timeSignature = sp.timeSignature;
  }
  if (typeof sp.harmonicContrast === "boolean") {
    out.harmonicContrast = sp.harmonicContrast;
  }
  if (typeof sp.drumFills === "boolean") {
    out.drumFills = sp.drumFills;
  }
  if (sp.melodyEvolution) {
    out.melodyEvolution = sp.melodyEvolution;
  }
  if (typeof sp.arpFollowChords === "boolean") {
    out.arpFollowChords = sp.arpFollowChords;
  }
  if (typeof sp.bassGlide === "boolean") {
    out.bassGlide = sp.bassGlide;
  }
  if (sp.guitarTone === "crunch-rock" || sp.guitarTone === "clean") {
    out.guitarTone = sp.guitarTone;
  }

  return out;
}
