import { SynthTimbreId } from "../types/solaris";

export interface CoverArtDescriptor {
  coverSeed: number;
  title: string;
  timbre: SynthTimbreId;
  bpm: number;
  progressionIndex?: number;
}

export interface CoverPalette {
  bgStart: string;
  bgEnd: string;
  primary: string;
  secondary: string;
  highlight: string;
}

const TIMBRE_PALETTES: Record<SynthTimbreId, CoverPalette[]> = {
  "analog-strings": [
    {
      bgStart: "#0B1221",
      bgEnd: "#1F132E",
      primary: "#F59E0B",
      secondary: "#38BDF8",
      highlight: "#FDE68A",
    },
    {
      bgStart: "#101726",
      bgEnd: "#261620",
      primary: "#FB923C",
      secondary: "#60A5FA",
      highlight: "#FED7AA",
    },
  ],
  "fm-bells": [
    {
      bgStart: "#081421",
      bgEnd: "#0E2439",
      primary: "#38BDF8",
      secondary: "#A78BFA",
      highlight: "#E0F2FE",
    },
    {
      bgStart: "#091826",
      bgEnd: "#13293D",
      primary: "#22D3EE",
      secondary: "#FBBF24",
      highlight: "#CFFAFE",
    },
  ],
  "space-organ": [
    {
      bgStart: "#140E24",
      bgEnd: "#231233",
      primary: "#A78BFA",
      secondary: "#F59E0B",
      highlight: "#EDE9FE",
    },
    {
      bgStart: "#181020",
      bgEnd: "#29152E",
      primary: "#F472B6",
      secondary: "#38BDF8",
      highlight: "#FCE7F3",
    },
  ],
  "orbital-bass": [
    {
      bgStart: "#091318",
      bgEnd: "#14222A",
      primary: "#34D399",
      secondary: "#F59E0B",
      highlight: "#A7F3D0",
    },
    {
      bgStart: "#0B111B",
      bgEnd: "#1A1B2E",
      primary: "#F97316",
      secondary: "#10B981",
      highlight: "#FFEDD5",
    },
  ],
  "epic-brass": [
    {
      bgStart: "#180D0A",
      bgEnd: "#2E1510",
      primary: "#F59E0B",
      secondary: "#EF4444",
      highlight: "#FDE68A",
    },
    {
      bgStart: "#14101C",
      bgEnd: "#2A1B14",
      primary: "#D97706",
      secondary: "#FB7185",
      highlight: "#FEF3C7",
    },
  ],
  "vocal-choir": [
    {
      bgStart: "#120F24",
      bgEnd: "#231942",
      primary: "#C084FC",
      secondary: "#F472B6",
      highlight: "#F3E8FF",
    },
    {
      bgStart: "#0E1526",
      bgEnd: "#1E1B38",
      primary: "#E879F9",
      secondary: "#38BDF8",
      highlight: "#FAE8FF",
    },
  ],
  "electric-rhodes": [
    {
      bgStart: "#17120D",
      bgEnd: "#2A1F18",
      primary: "#FBBF24",
      secondary: "#FB923C",
      highlight: "#FEF3C7",
    },
    {
      bgStart: "#121622",
      bgEnd: "#261E19",
      primary: "#F59E0B",
      secondary: "#2DD4BF",
      highlight: "#FDE68A",
    },
  ],
  "kalimba-harp": [
    {
      bgStart: "#0A1715",
      bgEnd: "#132924",
      primary: "#2DD4BF",
      secondary: "#A3E635",
      highlight: "#CCFBF1",
    },
    {
      bgStart: "#0D161E",
      bgEnd: "#192A22",
      primary: "#34D399",
      secondary: "#FBBF24",
      highlight: "#D1FAE5",
    },
  ],
};

export function hashStringSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 2147483647;
}

export function resolveCoverSeed(
  explicitSeed: number | undefined,
  title: string,
  bpm: number,
  timbre: SynthTimbreId
): number {
  if (
    typeof explicitSeed === "number" &&
    Number.isFinite(explicitSeed) &&
    explicitSeed >= 0
  ) {
    return Math.trunc(explicitSeed) % 2147483647;
  }
  return hashStringSeed(`${title}|${bpm}|${timbre}`);
}

export function getCoverArtGeometry(desc: CoverArtDescriptor): {
  seed: number;
  palette: CoverPalette;
  rotationDeg: number;
  ringRadii: number[];
  bars: number[];
  orbitX: number;
  orbitY: number;
  orbitR: number;
  gradientAngle: number;
} {
  const seed = resolveCoverSeed(
    desc.coverSeed,
    desc.title,
    desc.bpm,
    desc.timbre
  );
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const palettes =
    TIMBRE_PALETTES[desc.timbre] ?? TIMBRE_PALETTES["analog-strings"];
  const palette = palettes[seed % palettes.length];
  const rotationDeg = Math.round(rand() * 360);
  const gradientAngle = Math.round(rand() * 180);

  const ringCount = 3 + Math.floor(rand() * 3);
  const ringRadii = Array.from({ length: ringCount }, (_, i) =>
    Math.round(32 + i * 16 + rand() * 8)
  );

  const bars = Array.from({ length: 14 }, (_, i) => {
    const wave = Math.sin((i / 13) * Math.PI) * 0.55 + 0.45;
    return Math.round((14 + rand() * 44) * wave);
  });

  const orbitX = Math.round(45 + rand() * 110);
  const orbitY = Math.round(45 + rand() * 85);
  const orbitR = Math.round(14 + rand() * 20);

  return {
    seed,
    palette,
    rotationDeg,
    ringRadii,
    bars,
    orbitX,
    orbitY,
    orbitR,
    gradientAngle,
  };
}
