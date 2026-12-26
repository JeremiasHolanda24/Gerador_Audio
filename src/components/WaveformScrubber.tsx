import { memo, useEffect, useMemo, useRef, useState } from "react";

interface WaveformScrubberProps {
  peaks?: number[];
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  height?: number;
}

const DEFAULT_FALLBACK_PEAKS = Array.from({ length: 72 }, (_, idx) => {
  const wave = Math.sin(idx * 0.28) * 0.24 + Math.cos(idx * 0.61) * 0.16;
  return Math.max(0.16, Math.min(0.95, 0.45 + wave));
});

export const WaveformScrubber = memo(function WaveformScrubber({
  peaks,
  currentTime,
  duration,
  onSeek,
  height = 36,
}: WaveformScrubberProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [dragging, setDragging] = useState<boolean>(false);
  const [widthPx, setWidthPx] = useState<number>(360);

  const bars = useMemo(
    () => (peaks && peaks.length >= 16 ? peaks : DEFAULT_FALLBACK_PEAKS),
    [peaks]
  );

  const progressRatio =
    duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 20) {
        setWidthPx(Math.round(rect.width));
      }
    };
    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const prevBarsRef = useRef(bars);
  const lastPaintKeyRef = useRef<string>("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.max(120, widthPx);
    const targetH = height;
    const playheadPixel = Math.max(1, Math.min(targetW - 1, Math.round(progressRatio * targetW)));
    const hoverPixel =
      hoverRatio !== null
        ? Math.max(1, Math.min(targetW - 1, Math.round(hoverRatio * targetW)))
        : -1;
    const paintKey = `${targetW}:${targetH}:${dpr}:${playheadPixel}:${hoverPixel}`;
    const sizeChanged =
      canvas.width !== targetW * dpr || canvas.height !== targetH * dpr;

    if (!sizeChanged && lastPaintKeyRef.current === paintKey && bars === prevBarsRef.current) {
      return;
    }
    prevBarsRef.current = bars;
    lastPaintKeyRef.current = paintKey;

    if (sizeChanged) {
      canvas.width = targetW * dpr;
      canvas.height = targetH * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, targetW, targetH);

    const count = bars.length;
    const slotW = targetW / count;
    const barW = Math.max(1.5, Math.min(4.5, slotW * 0.66));
    const radius = Math.min(2, barW * 0.5);
    const maxBarH = targetH - 6;
    const canRoundRect = typeof ctx.roundRect === "function";

    const drawBarsForBucket = (bucket: 0 | 1 | 2, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const ratioAtBar = (i + 0.5) / count;
        const isPlayed = ratioAtBar <= progressRatio;
        const isHoveredAhead =
          !isPlayed &&
          hoverRatio !== null &&
          ratioAtBar > progressRatio &&
          ratioAtBar <= hoverRatio;
        const barBucket = isPlayed ? 0 : isHoveredAhead ? 1 : 2;
        if (barBucket !== bucket) continue;

        const amp = Math.max(0.1, Math.min(1, bars[i]));
        const barH = Math.max(4, amp * maxBarH);
        const x = i * slotW + (slotW - barW) * 0.5;
        const y = (targetH - barH) * 0.5;
        if (canRoundRect) {
          ctx.roundRect(x, y, barW, barH, radius);
        } else {
          ctx.rect(x, y, barW, barH);
        }
      }
      ctx.fill();
    };

    drawBarsForBucket(0, "#F59E0B");
    if (hoverRatio !== null) {
      drawBarsForBucket(1, "#38BDF8");
    }
    drawBarsForBucket(2, "rgba(148, 163, 184, 0.34)");

    // Crisp playhead marker
    ctx.fillStyle = "#FBBF24";
    ctx.fillRect(playheadPixel - 1, 2, 2, targetH - 4);

    if (hoverPixel >= 0) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
      ctx.fillRect(hoverPixel - 0.5, 4, 1, targetH - 8);
    }

    ctx.restore();
  }, [bars, height, hoverRatio, progressRatio, widthPx]);

  const computeRatioFromClientX = (clientX: number): number => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const seekByClientX = (clientX: number) => {
    if (duration <= 0) return;
    const r = computeRatioFromClientX(clientX);
    onSeek(r * duration);
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="Forma de onda interativa da faixa"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        seekByClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        const r = computeRatioFromClientX(e.clientX);
        setHoverRatio(r);
        if (dragging) {
          seekByClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (dragging) {
          setDragging(false);
        }
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore if not captured
        }
      }}
      onPointerLeave={() => {
        if (!dragging) setHoverRatio(null);
      }}
      onKeyDown={(e) => {
        if (duration <= 0) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          onSeek(Math.min(duration, currentTime + 2));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          onSeek(Math.max(0, currentTime - 2));
        }
      }}
      style={{ height }}
      className="relative w-full cursor-pointer select-none rounded-md bg-[#0E131E]/80 border border-white/10 px-1.5 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height }}
        className="block"
      />
    </div>
  );
});
