import type { MasteringProfileId } from "../types/solaris";

/** Fonte única da mixagem final: a prévia e a exportação precisam usar os mesmos valores. */
export const EQ_BANDS = {
  low: { type: "lowshelf", freq: 115, q: 0.707 },
  mid: { type: "peaking", freq: 1000, q: 0.85 },
  high: { type: "highshelf", freq: 4800, q: 0.707 },
} as const;

export const MASTERING_LOW_FREQ = 95;
export const MASTERING_HIGH_Q = 0.9;

export function getMasteringToneSettings(profile: MasteringProfileId): {
  lowDb: number;
  highDb: number;
  highFreq: number;
  highType: "peaking" | "highshelf";
} {
  if (profile === "industrial-weight") {
    return { lowDb: 3.0, highDb: 1.8, highFreq: 2200, highType: "peaking" };
  }
  if (profile === "cinema-epic") {
    return { lowDb: 2.2, highDb: 2.6, highFreq: 6500, highType: "highshelf" };
  }
  if (profile === "lofi-tape") {
    return { lowDb: 1.8, highDb: -4.2, highFreq: 4200, highType: "highshelf" };
  }
  return { lowDb: 0, highDb: 0, highFreq: 6500, highType: "highshelf" };
}
