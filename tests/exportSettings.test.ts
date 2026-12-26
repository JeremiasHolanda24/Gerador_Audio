import { describe, expect, it } from "vitest";
import { renderPureJsPcmMix } from "../src/audio/pureJsTrackRenderer";
import { sanitizeEngineParams } from "../src/audio/solarisSynthEngine";
import { DEFAULT_SYNTH_PARAMS } from "../src/data/presets";
import type { SynthParams } from "../src/types/solaris";

// Andamento alto para chegar ao clímax e à ponte (compassos 9 a 16) num render curto
const BASE = sanitizeEngineParams({
  ...DEFAULT_SYNTH_PARAMS,
  tempoBpm: 160,
  guitarGain: 0.6,
  bassGain: 0.6,
  drumsGain: 0.6,
  arpeggioGain: 0.6,
  pianoGain: 0.6,
});

const render = (patch: Partial<SynthParams>) =>
  renderPureJsPcmMix(sanitizeEngineParams({ ...BASE, ...patch }), 26, "cinematic", "wav");

const CHANGES: Array<[string, Partial<SynthParams>]> = [
  ["contraste harmônico", { harmonicContrast: !BASE.harmonicContrast }],
  ["viradas de bateria", { drumFills: !BASE.drumFills }],
  ["arpejo segue acordes", { arpFollowChords: !BASE.arpFollowChords }],
  ["baixo deslizante", { bassGlide: !BASE.bassGlide }],
  ["melodia repetida", { melodyEvolution: "static" }],
  ["melodia improvisada", { melodyEvolution: "improvised" }],
  ["guitarra com drive", { guitarTone: "crunch-rock" }],
  ["equalizador graves", { eqLowDb: 9 }],
  ["equalizador médios", { eqMidDb: 9 }],
  ["equalizador agudos", { eqHighDb: 9 }],
  ["perfil peso industrial", { masteringProfile: "industrial-weight" }],
  ["perfil cinema", { masteringProfile: "cinema-epic" }],
  ["perfil fita lo-fi", { masteringProfile: "lofi-tape" }],
  ["transposição", { transposeSemitones: 4 }],
  ["compasso 3/4", { timeSignature: "3/4" }],
];

describe("ajustes chegam ao áudio exportado", () => {
  const reference = render({});

  it("o mesmo ajuste gera o mesmo áudio (base da comparação)", () => {
    expect(isSame(render({}), reference)).toBe(true);
  }, 60_000);

  it.each(CHANGES)("%s muda a exportação", (_name, patch) => {
    expect(isSame(render(patch), reference)).toBe(false);
  }, 60_000);
});

function isSame(a: ReturnType<typeof render>, b: ReturnType<typeof render>): boolean {
  return (
    a.left.length === b.left.length &&
    a.left.every((v, i) => v === b.left[i] && a.right[i] === b.right[i])
  );
}
