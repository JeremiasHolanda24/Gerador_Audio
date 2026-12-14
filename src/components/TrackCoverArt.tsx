import { memo, useId } from "react";
import { SynthTimbreId } from "../types/solaris";
import { getCoverArtGeometry } from "../utils/coverArtGenerator";

interface TrackCoverArtProps {
  title: string;
  timbre: SynthTimbreId;
  bpm: number;
  coverSeed?: number;
  progressionIndex?: number;
  className?: string;
  size?: "sm" | "lg";
}

export const TrackCoverArt = memo(function TrackCoverArt({
  title,
  timbre,
  bpm,
  coverSeed,
  progressionIndex,
  className = "",
  size = "sm",
}: TrackCoverArtProps) {
  const uid = useId().replace(/:/g, "");
  const geo = getCoverArtGeometry({
    coverSeed: coverSeed ?? 0,
    title,
    timbre,
    bpm,
    progressionIndex,
  });

  const gradId = `bg-${uid}`;
  const orbId = `orb-${uid}`;
  const isLarge = size === "lg";

  return (
    <div
      className={`relative overflow-hidden bg-[#0E131E] select-none ${className}`}
      aria-label={`Capa exclusiva de ${title}`}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full block"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
            gradientTransform={`rotate(${geo.gradientAngle}, 0.5, 0.5)`}
          >
            <stop offset="0%" stopColor={geo.palette.bgStart} />
            <stop offset="100%" stopColor={geo.palette.bgEnd} />
          </linearGradient>
          <radialGradient id={orbId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={geo.palette.highlight} stopOpacity="0.9" />
            <stop offset="55%" stopColor={geo.palette.primary} stopOpacity="0.65" />
            <stop offset="100%" stopColor={geo.palette.primary} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="200" height="200" fill={`url(#${gradId})`} />

        {/* Subtle geometric harmonic rings */}
        <g opacity="0.28" transform={`rotate(${geo.rotationDeg}, 100, 94)`}>
          {geo.ringRadii.map((r, idx) => (
            <circle
              key={idx}
              cx="100"
              cy="94"
              r={r}
              fill="none"
              stroke={idx % 2 === 0 ? geo.palette.primary : geo.palette.secondary}
              strokeWidth={idx === 0 ? 1.5 : 1}
              strokeDasharray={idx % 2 === 1 ? "5 4" : undefined}
            />
          ))}
        </g>

        {/* Illuminated harmonic orb */}
        <circle
          cx={geo.orbitX}
          cy={geo.orbitY}
          r={geo.orbitR * 1.9}
          fill={`url(#${orbId})`}
        />
        <circle
          cx={geo.orbitX}
          cy={geo.orbitY}
          r={Math.max(8, geo.orbitR * 0.65)}
          fill={geo.palette.secondary}
          fillOpacity="0.72"
        />

        {/* Center vinyl disc */}
        <circle
          cx="100"
          cy="94"
          r="30"
          fill="#07090E"
          fillOpacity="0.75"
          stroke={geo.palette.primary}
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <circle cx="100" cy="94" r="6" fill={geo.palette.highlight} />

        {/* Harmonic waveform skyline at bottom */}
        <g opacity="0.88">
          {geo.bars.map((h, i) => {
            const barWidth = 8;
            const gap = 4;
            const x = 16 + i * (barWidth + gap);
            return (
              <rect
                key={i}
                x={x}
                y={184 - h}
                width={barWidth}
                height={h}
                rx="2"
                fill={i % 3 === 0 ? geo.palette.secondary : geo.palette.primary}
              />
            );
          })}
        </g>
      </svg>

      {isLarge && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07090E]/90 via-[#07090E]/45 to-transparent px-3.5 py-3 pointer-events-none">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300 tabular-nums">
            {bpm} BPM · #{String(geo.seed).slice(-4)}
          </div>
          <div className="text-sm font-display font-semibold text-slate-50 truncate">
            {title || "Minha Música"}
          </div>
        </div>
      )}
    </div>
  );
});
