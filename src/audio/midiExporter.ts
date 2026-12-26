import {
  buildMelodySequence,
  CHORD_PROGRESSIONS,
  getChordForBar,
  getSectionPitchMultiplier,
  getTimeSignatureSpec,
  pickArpNoteFreq,
  pickEvolvingScaleNote,
} from "../data/presets";
import { SynthParams, SynthTimbreId } from "../types/solaris";
import {
  ArrangementSection,
  getArrangementSection,
  isInstrumentAudibleInSection,
  sanitizeEngineParams,
} from "./solarisSynthEngine";

const TICKS_PER_BEAT = 480;

interface MidiEvent {
  tick: number;
  bytes: number[];
}

function getTimbreGmPrograms(timbre: SynthTimbreId): { arp: number; pad: number } {
  switch (timbre) {
    case "epic-brass":
      return { arp: 62, pad: 61 };
    case "vocal-choir":
      return { arp: 53, pad: 52 };
    case "electric-rhodes":
      return { arp: 4, pad: 4 };
    case "kalimba-harp":
      return { arp: 108, pad: 46 };
    case "fm-bells":
      return { arp: 10, pad: 98 };
    case "space-organ":
      return { arp: 16, pad: 19 };
    case "orbital-bass":
      return { arp: 81, pad: 38 };
    case "analog-strings":
    default:
      return { arp: 80, pad: 89 };
  }
}

function freqToMidiNote(freq: number): number {
  if (!Number.isFinite(freq) || freq <= 0) return 60;
  const note = Math.round(69 + 12 * Math.log2(freq / 440));
  return Math.max(24, Math.min(108, note));
}

function encodeVarLen(value: number): number[] {
  let v = Math.max(0, Math.floor(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function writeU16BE(v: number): number[] {
  return [(v >> 8) & 0xff, v & 0xff];
}

function writeU32BE(v: number): number[] {
  return [(v >> 24) & 0xff, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff];
}

function buildMidiTrackChunk(
  name: string,
  events: MidiEvent[],
  extraBytesPrefix: number[] = []
): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick);
  const trackData: number[] = [...extraBytesPrefix];

  // Track Name meta event (FF 03 len text)
  const nameBytes = Array.from(new TextEncoder().encode(name.slice(0, 48)));
  trackData.push(0x00, 0xff, 0x03, nameBytes.length, ...nameBytes);

  let prevTick = 0;
  for (const ev of sorted) {
    const tick = Math.max(prevTick, Math.floor(ev.tick));
    const delta = tick - prevTick;
    prevTick = tick;
    trackData.push(...encodeVarLen(delta), ...ev.bytes);
  }

  // End of Track meta event (FF 2F 00)
  trackData.push(0x00, 0xff, 0x2f, 0x00);

  return [
    0x4d, 0x54, 0x72, 0x6b, // "MTrk"
    ...writeU32BE(trackData.length),
    ...trackData,
  ];
}

function addNoteEvent(
  events: MidiEvent[],
  channel: number,
  midiNote: number,
  startTick: number,
  durationTicks: number,
  velocity: number
): void {
  const ch = channel & 0x0f;
  const note = Math.max(0, Math.min(127, Math.round(midiNote)));
  const vel = Math.max(1, Math.min(127, Math.round(velocity)));
  const dur = Math.max(30, Math.round(durationTicks));

  events.push({ tick: startTick, bytes: [0x90 | ch, note, vel] });
  events.push({ tick: startTick + dur, bytes: [0x80 | ch, note, 0] });
}

export function buildStandardMidiFileBytes(
  rawParams: SynthParams,
  durationSeconds = 30
): Uint8Array {
  const params = sanitizeEngineParams(rawParams);
  const safeDuration = Math.max(8, Math.min(180, durationSeconds));
  const bpm = Math.max(40, Math.min(200, params.tempoBpm));
  const meter = getTimeSignatureSpec(params.timeSignature);
  const beatSec = 60 / bpm;
  const sixteenthSec = beatSec / 4;
  const ticksPerSixteenth = TICKS_PER_BEAT / 4;
  const ticksPerEighth = TICKS_PER_BEAT / 2;
  const swing = Math.max(0, Math.min(0.6, params.swingAmount ?? 0.08));
  const totalSteps = Math.max(
    meter.stepsPerBar16 * 2,
    Math.round(safeDuration / sixteenthSec)
  );
  const chordChangeEverySteps = meter.stepsPerBar16 * meter.chordBars;
  const prog = CHORD_PROGRESSIONS[params.progressionIndex % CHORD_PROGRESSIONS.length];
  const structure = params.arrangementStructure ?? "crescendo";
  const density = params.melodyDensity ?? "balanced";
  const drumFillsEnabled = params.drumFills !== false;
  const seq = buildMelodySequence(
    params.progressionIndex,
    params.arpPatternMode,
    params.melodySeed
  );

  // Track 0: Tempo & Time Signature map
  const microsecPerBeat = Math.round(60_000_000 / bpm);
  const tempoBytes = [
    0x00, 0xff, 0x58, 0x04, meter.midiNumerator & 0xff, meter.midiDenominatorPow & 0xff, 0x18, 0x08,
    0x00, 0xff, 0x51, 0x03,
    (microsecPerBeat >> 16) & 0xff,
    (microsecPerBeat >> 8) & 0xff,
    microsecPerBeat & 0xff,
  ];
  const tracks: number[][] = [buildMidiTrackChunk("Master Tempo", [], tempoBytes)];

  const reverbCc = Math.max(0, Math.min(127, Math.round((params.reverbMix ?? 0.5) * 127)));
  const delayCc = Math.max(0, Math.min(127, Math.round((params.delayMix ?? 0.46) * 127)));

  const addInstrumentTrack = (
    name: string,
    channel: number,
    program: number,
    events: MidiEvent[]
  ) => {
    if (events.length === 0) return;
    const ch = channel & 0x0f;
    const pcEvents: MidiEvent[] =
      channel === 9
        ? events
        : [
            { tick: 0, bytes: [0xc0 | ch, program & 0x7f] },
            { tick: 0, bytes: [0xb0 | ch, 91, reverbCc] },
            { tick: 0, bytes: [0xb0 | ch, 94, delayCc] },
            ...events,
          ];
    tracks.push(buildMidiTrackChunk(name, pcEvents));
  };

  const pianoEvents: MidiEvent[] = [];
  const bassEvents: MidiEvent[] = [];
  const arpEvents: MidiEvent[] = [];
  const melodyEvents: MidiEvent[] = [];
  const padEvents: MidiEvent[] = [];
  const drumEvents: MidiEvent[] = [];

  const customDrums =
    params.useCustomDrumPattern && params.customDrumPattern
      ? params.customDrumPattern
      : null;
  const customMelody =
    params.useCustomMelodySteps &&
    Array.isArray(params.customMelodySteps) &&
    (params.customMelodySteps.length === 8 ||
      params.customMelodySteps.length === 16)
      ? params.customMelodySteps
      : null;
  const customBass =
    params.useCustomBassSteps &&
    Array.isArray(params.customBassSteps) &&
    (params.customBassSteps.length === 8 ||
      params.customBassSteps.length === 16)
      ? params.customBassSteps
      : null;

  let arpIdx = 0;

  for (let step = 0; step < totalSteps; step++) {
    const step16 = step % meter.stepsPerBar16;
    const stepInBar = step16 >> 1;
    const isEighthBeat = step % 2 === 0;
    const barIndex = Math.floor(step / meter.stepsPerBar16);
    const swingTicks = Math.round(
      step16 % 2 === 1
        ? ticksPerSixteenth * swing * 0.58
        : step16 % 4 === 2
          ? ticksPerSixteenth * swing * 0.24
          : 0
    );
    const tick = step * ticksPerSixteenth + swingTicks;
    const section: ArrangementSection = getArrangementSection(barIndex, structure);
    const chord = getChordForBar(prog, barIndex, section, params);
    const pitchMult = getSectionPitchMultiplier(section, barIndex, params);
    const midBeat = Math.floor(meter.stepsPerBar8 / 2);

    // Pad chords every chord bar cycle
    if (
      step % chordChangeEverySteps === 0 &&
      params.synthPadMix > 0.02 &&
      isInstrumentAudibleInSection("pad", section, params)
    ) {
      const chordLen =
        Math.min(chordChangeEverySteps, totalSteps - step) * ticksPerSixteenth;
      chord.forEach((f) =>
        addNoteEvent(pianoPadSafeTarget(padEvents), 4, freqToMidiNote(f), tick, chordLen, 68)
      );
    }

    // Piano
    if (
      isEighthBeat &&
      params.pianoGain > 0.02 &&
      isInstrumentAudibleInSection("piano", section, params)
    ) {
      if (stepInBar === 0) {
        [chord[0] * 2, chord[2] * 2, chord[3] * 2].forEach((f, idx) =>
          addNoteEvent(
            pianoEvents,
            0,
            freqToMidiNote(f),
            tick + idx * 14,
            ticksPerEighth * 3.5,
            88
          )
        );
      } else if (stepInBar === midBeat && !(section === "bridge" && barIndex % 4 < 2)) {
        addNoteEvent(
          pianoEvents,
          0,
          freqToMidiNote(chord[section === "B" ? 3 : 4] * 2),
          tick,
          ticksPerEighth * 2.5,
          76
        );
      } else if (density === "rich" && stepInBar === meter.stepsPerBar8 - 2) {
        addNoteEvent(
          pianoEvents,
          0,
          freqToMidiNote(chord[2] * 4),
          tick,
          ticksPerEighth * 1.6,
          72
        );
      }
    }

    // Bass (custom 8/16 steps or automatic bassline)
    if (params.bassGain > 0.02 && isInstrumentAudibleInSection("bass", section, params)) {
      if (customBass) {
        const len = customBass.length;
        if (!(len === 8 && !isEighthBeat)) {
          const bassIdx = (len === 8 ? stepInBar : step16) % len;
          const noteIdx = customBass[bassIdx];
          if (typeof noteIdx === "number" && noteIdx >= 0) {
            const stepTicks = len === 8 ? ticksPerEighth : ticksPerSixteenth;
            let holdSteps = 1;
            for (let k = 1; k <= 3; k++) {
              if (customBass[(bassIdx + k) % len] < 0) holdSteps++;
              else break;
            }
            const note = prog.scalePool[Math.floor(noteIdx) % prog.scalePool.length];
            addNoteEvent(
              bassEvents,
              1,
              freqToMidiNote(note.freq * pitchMult) - 12,
              tick,
              Math.max(stepTicks * 0.9, stepTicks * holdSteps * 0.92),
              94
            );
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
        const f =
          stepInBar === 0 || stepInBar === midBeat
            ? chord[0]
            : stepInBar === Math.max(2, midBeat - 1)
              ? chord[section === "B" || section === "climax" ? 2 : 1]
              : chord[0] * 2;
        addNoteEvent(bassEvents, 1, freqToMidiNote(f) - 12, tick, ticksPerEighth * 1.8, 92);
      }
    }

    // Arpeggio / Custom Melody
    if (
      params.arpeggioGain > 0.02 &&
      isInstrumentAudibleInSection("arp", section, params)
    ) {
      if (customMelody) {
        const len = customMelody.length;
        if (!(len === 8 && !isEighthBeat)) {
          const idx = customMelody[(len === 8 ? stepInBar : step16) % len];
          if (typeof idx === "number" && idx >= 0) {
            const note = prog.scalePool[Math.floor(idx) % prog.scalePool.length];
            const durTicks = len === 8 ? ticksPerEighth * 1.4 : ticksPerSixteenth * 1.45;
            addNoteEvent(
              arpEvents,
              2,
              freqToMidiNote(note.freq * pitchMult),
              tick,
              durTicks,
              86
            );
          }
        }
      } else if (
        isEighthBeat &&
        !(density === "minimal" && stepInBar % 2 === 1) &&
        !(density === "balanced" && section === "bridge" && stepInBar % 2 === 1)
      ) {
        const arpFreq = pickArpNoteFreq(
          seq,
          chord,
          arpIdx,
          barIndex,
          stepInBar,
          section,
          params
        );
        arpIdx++;
        addNoteEvent(arpEvents, 2, freqToMidiNote(arpFreq), tick, ticksPerEighth * 1.4, 80);
      }
    }

    // Violin / Flute melody channel
    if (
      isEighthBeat &&
      params.violinGain > 0.02 &&
      isInstrumentAudibleInSection("violin", section, params) &&
      (stepInBar === 0 || (stepInBar === midBeat && density !== "minimal"))
    ) {
      const note = pickEvolvingScaleNote(
        prog.scalePool,
        barIndex,
        stepInBar,
        section,
        params,
        0
      );
      addNoteEvent(melodyEvents, 3, freqToMidiNote(note.freq), tick, ticksPerEighth * 3.5, 84);
    } else if (
      isEighthBeat &&
      params.fluteGain > 0.02 &&
      isInstrumentAudibleInSection("flute", section, params) &&
      (stepInBar === 2 || (stepInBar === meter.stepsPerBar8 - 2 && density !== "minimal"))
    ) {
      const offset = section === "climax" ? 2 : section === "B" ? 1 : 0;
      const note = pickEvolvingScaleNote(
        prog.scalePool,
        barIndex,
        stepInBar,
        section,
        params,
        offset + 1
      );
      addNoteEvent(melodyEvents, 3, freqToMidiNote(note.freq), tick, ticksPerEighth * 2.2, 78);
    }

    // Drums (General MIDI Channel 10 -> index 9)
    if (
      params.drumsGain > 0.02 &&
      isInstrumentAudibleInSection("drums", section, params)
    ) {
      const style = params.rhythmStyle;
      if (customDrums) {
        const len = customDrums.kick.length === 8 ? 8 : 16;
        if (!(len === 8 && !isEighthBeat)) {
          const dIdx = (len === 8 ? stepInBar : step16) % len;
          if (customDrums.kick[dIdx]) addNoteEvent(drumEvents, 9, 36, tick, 110, 108);
          if (customDrums.snare[dIdx]) {
            addNoteEvent(
              drumEvents,
              9,
              style === "bossa" || style === "reggae" ? 37 : style === "trap" || style === "electronic" ? 39 : 38,
              tick,
              110,
              96
            );
          }
          if (customDrums.hat[dIdx]) {
            addNoteEvent(
              drumEvents,
              9,
              style === "bossa" ? 70 : 42,
              tick,
              90,
              step16 % 2 === 0 ? 78 : 62
            );
          }
        }
      } else if (drumFillsEnabled && barIndex % 4 === 3 && step16 >= meter.stepsPerBar16 - 4) {
        const fillStep = step16 - (meter.stepsPerBar16 - 4);
        if (fillStep === 0) {
          addNoteEvent(
            drumEvents,
            9,
            style === "bossa" ? 37 : style === "trap" ? 39 : 48,
            tick,
            100,
            98
          );
        } else if (fillStep === 1 && style !== "ambient") {
          addNoteEvent(drumEvents, 9, 38, tick, 90, 92);
        } else if (fillStep === 2) {
          addNoteEvent(drumEvents, 9, 45, tick, 100, 102);
        } else if (fillStep === 3 && style !== "ambient") {
          addNoteEvent(
            drumEvents,
            9,
            style === "electronic" || style === "trap" ? 39 : 38,
            tick,
            110,
            106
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
          addNoteEvent(drumEvents, 9, 36, tick, 140, 110);
        }
        if (step16 === midStep16 || (meter.stepsPerBar16 === 20 && step16 === 12)) {
          addNoteEvent(drumEvents, 9, 39, tick, 110, 102);
        }
        if (
          isEighthBeat ||
          step16 === meter.stepsPerBar16 - 5 ||
          step16 === meter.stepsPerBar16 - 3 ||
          (section === "climax" && step16 >= 8)
        ) {
          addNoteEvent(drumEvents, 9, 42, tick, 75, isEighthBeat ? 84 : 62);
        }
      } else if (isEighthBeat && !(density === "minimal" && stepInBar % 2 === 1)) {
        if (style === "bossa") {
          if (stepInBar === 0 || stepInBar === 3 || stepInBar === midBeat || stepInBar === meter.stepsPerBar8 - 1) {
            addNoteEvent(drumEvents, 9, 36, tick, 120, 96);
          }
          if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5 || (meter.stepsPerBar8 >= 8 && stepInBar === 6)) {
            addNoteEvent(drumEvents, 9, 37, tick, 95, 88);
          }
          addNoteEvent(drumEvents, 9, 70, tick, 85, stepInBar % 2 === 0 ? 74 : 58);
        } else if (style === "reggae") {
          if (stepInBar === midBeat || (barIndex % 2 === 1 && stepInBar === 0)) {
            addNoteEvent(drumEvents, 9, 36, tick, 130, 104);
          }
          if (stepInBar === 2 || stepInBar === 6 || stepInBar === midBeat) {
            addNoteEvent(drumEvents, 9, 37, tick, 100, 96);
          }
          if (stepInBar % 2 === 1 || stepInBar === 0) {
            addNoteEvent(drumEvents, 9, stepInBar % 2 === 1 ? 46 : 42, tick, 90, 74);
          }
        } else if (style === "ambient") {
          if (stepInBar === 0) {
            addNoteEvent(drumEvents, 9, 36, tick, 150, 76);
          }
          if (stepInBar === midBeat || (stepInBar === meter.stepsPerBar8 - 1 && barIndex % 2 === 1)) {
            addNoteEvent(drumEvents, 9, 40, tick, 140, 68);
          }
          if (stepInBar === 0 && barIndex % 4 === 0) {
            addNoteEvent(drumEvents, 9, 49, tick, 220, 62);
          }
        } else {
          if (
            stepInBar === 0 ||
            stepInBar === midBeat ||
            (style === "rock" && stepInBar === 3) ||
            (style === "lofi" && stepInBar === 3)
          ) {
            addNoteEvent(drumEvents, 9, 36, tick, 120, 104);
          }
          const isBackbeat =
            meter.stepsPerBar16 === 12
              ? stepInBar === 2 || stepInBar === 4
              : meter.stepsPerBar16 === 20
                ? stepInBar === 4 || stepInBar === 8
                : stepInBar === 2 || stepInBar === 6;
          if (isBackbeat) {
            addNoteEvent(drumEvents, 9, style === "electronic" ? 39 : 38, tick, 120, 96);
          }
          if (stepInBar % 2 === 0 || style !== "orchestral") {
            addNoteEvent(drumEvents, 9, stepInBar % 2 === 1 ? 46 : 42, tick, 100, 72);
          }
        }
      }
    }
  }

  const gmPrograms = getTimbreGmPrograms(params.synthTimbre);
  addInstrumentTrack("Piano", 0, 0, pianoEvents);
  addInstrumentTrack("Baixo Eletrico", 1, 33, bassEvents);
  addInstrumentTrack("Arpejo Melodia", 2, gmPrograms.arp, arpEvents);
  addInstrumentTrack("Violino e Flauta", 3, 40, melodyEvents);
  addInstrumentTrack("Sintetizador Pad", 4, gmPrograms.pad, padEvents);
  addInstrumentTrack("Bateria", 9, 0, drumEvents);

  const header = [
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    0x00, 0x00, 0x00, 0x06, // header len = 6
    ...writeU16BE(1), // Type 1 multi-track MIDI
    ...writeU16BE(tracks.length),
    ...writeU16BE(TICKS_PER_BEAT),
  ];

  const totalLen =
    header.length + tracks.reduce((sum, trk) => sum + trk.length, 0);
  const out = new Uint8Array(totalLen);
  out.set(header, 0);
  let offset = header.length;
  for (const trk of tracks) {
    out.set(trk, offset);
    offset += trk.length;
  }
  return out;
}

function pianoPadSafeTarget(arr: MidiEvent[]): MidiEvent[] {
  return arr;
}

export function downloadMidiTrackFile(
  params: SynthParams,
  title: string,
  durationSeconds = 30
): void {
  const bytes = buildStandardMidiFileBytes(params, durationSeconds);
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy.buffer], { type: "audio/midi" });
  const url = URL.createObjectURL(blob);
  const safeFilename =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "") || "musica-estudio";

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeFilename}.mid`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
