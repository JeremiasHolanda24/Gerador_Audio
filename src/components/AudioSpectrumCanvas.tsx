import { memo, useEffect, useRef } from "react";

interface AudioSpectrumCanvasProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  height?: number;
}

export const AudioSpectrumCanvas = memo(function AudioSpectrumCanvas({
  analyser,
  isPlaying,
  height = 44,
}: AudioSpectrumCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const measuredWidthRef = useRef<number>(360);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    const dataArray = analyser
      ? new Uint8Array(analyser.frequencyBinCount)
      : new Uint8Array(64);

    let amberGrad: CanvasGradient | null = null;
    let skyGrad: CanvasGradient | null = null;

    const syncSize = (rawWidth: number) => {
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(180, Math.floor(rawWidth));
      measuredWidthRef.current = width;
      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (!amberGrad || !skyGrad) {
        amberGrad = ctx.createLinearGradient(0, 0, 0, height);
        amberGrad.addColorStop(0, "#F59E0B");
        amberGrad.addColorStop(1, "rgba(245, 158, 11, 0.18)");

        skyGrad = ctx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(0, "#38BDF8");
        skyGrad.addColorStop(1, "rgba(56, 189, 248, 0.18)");
      }
    };

    syncSize(canvas.clientWidth || measuredWidthRef.current);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            for (const entry of entries) {
              syncSize(entry.contentRect.width);
            }
          })
        : null;
    observer?.observe(canvas);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = measuredWidthRef.current;
      const targetHeight = height;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, targetHeight);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        dataArray.fill(0);
      }

      const barCount = 44;
      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);
      const binScale = (dataArray.length * 0.65) / barCount;
      const usableHeight = targetHeight - 6;

      if (isPlaying) {
        ctx.fillStyle = amberGrad ?? "#F59E0B";
        for (let i = 0; i < 16; i++) {
          const binIndex = Math.min(dataArray.length - 1, Math.floor(i * binScale));
          const norm = Math.max(0.08, dataArray[binIndex] / 255);
          const barH = Math.max(2, norm * usableHeight);
          ctx.fillRect(i * (barWidth + gap), targetHeight - barH - 2, barWidth, barH);
        }

        ctx.fillStyle = skyGrad ?? "#38BDF8";
        for (let i = 16; i < barCount; i++) {
          const binIndex = Math.min(dataArray.length - 1, Math.floor(i * binScale));
          const norm = Math.max(0.08, dataArray[binIndex] / 255);
          const barH = Math.max(2, norm * usableHeight);
          ctx.fillRect(i * (barWidth + gap), targetHeight - barH - 2, barWidth, barH);
        }
      } else {
        ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
        for (let i = 0; i < barCount; i++) {
          const norm = 0.06 + Math.sin(i * 0.35) * 0.025;
          const barH = Math.max(2, norm * usableHeight);
          ctx.fillRect(i * (barWidth + gap), targetHeight - barH - 2, barWidth, barH);
        }
      }

      ctx.restore();

      if (isPlaying && !prefersReducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (isPlaying && !prefersReducedMotion && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    draw();

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [analyser, isPlaying, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-label="Espectro sonoro da música"
    />
  );
});
