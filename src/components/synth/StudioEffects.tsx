import type { SynthController } from "./useSynthConsole";

export function StudioEffects({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
  } = controller;

  return (
    <>
      {/* Creative Studio Effects (Delay, Drive & LFO Modulation) */}
      <div className="border-t border-white/10 pt-6 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 font-mono">
            Efeitos Criativos de Estúdio
          </h3>
          <span className="text-xs text-slate-400">
            Eco estéreo sincronizado, saturação analógica e modulação LFO no filtro
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="fx-delay"
                className="text-slate-200 font-medium"
              >
                Eco / Delay Estéreo
              </label>
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round((params.delayMix ?? 0.46) * 100)}%
              </span>
            </div>
            <input
              id="fx-delay"
              type="range"
              min={0}
              max={0.85}
              step={0.01}
              value={params.delayMix ?? 0.46}
              onChange={(e) =>
                onChangeParams({ delayMix: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Repetições L/R sincronizadas ao BPM em colcheia pontuada.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="fx-drive"
                className="text-slate-200 font-medium"
              >
                Drive / Saturação
              </label>
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round((params.driveAmount ?? 0) * 100)}%
              </span>
            </div>
            <input
              id="fx-drive"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={params.driveAmount ?? 0}
              onChange={(e) =>
                onChangeParams({ driveAmount: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Calor analógico de válvulas ou peso industrial controlado.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="fx-lfo-depth"
                className="text-slate-200 font-medium"
              >
                Profundidade LFO
              </label>
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round((params.lfoDepth ?? 0.28) * 100)}%
              </span>
            </div>
            <input
              id="fx-lfo-depth"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={params.lfoDepth ?? 0.28}
              onChange={(e) =>
                onChangeParams({ lfoDepth: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Intensidade da varredura automática no filtro dos sintetizadores.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="fx-lfo-rate"
                className="text-slate-200 font-medium"
              >
                Velocidade LFO
              </label>
              <span className="font-mono tabular-nums text-amber-400">
                {(params.lfoRateHz ?? 0.15).toFixed(2)} Hz
              </span>
            </div>
            <input
              id="fx-lfo-rate"
              type="range"
              min={0.08}
              max={8}
              step={0.02}
              value={params.lfoRateHz ?? 0.15}
              onChange={(e) =>
                onChangeParams({ lfoRateHz: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Oscilação lenta (ambiente) ou rápida (efeito pulsante).
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
