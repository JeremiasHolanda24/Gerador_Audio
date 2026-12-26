import { CHORD_PROGRESSIONS, MELODY_DENSITIES, RHYTHM_STYLES, STUDIO_FINISHES } from "../../data/presets";
import { describeTempo, describeBrightness, describeSpace } from "./synthConsoleData";
import type { SynthController } from "./useSynthConsole";

export function EasySettings({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    isSynthActiveAndPlaying,
    triggerAudition,
  } = controller;

  return (
    <>
      {/* Rhythm, Scale (8 tones), Density & Finish */}
      <div className="space-y-3">
        <div className="text-xs font-medium text-slate-300">
          2. Escolha o estilo da batida, o tom harmônico e a densidade das notas
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
            <div className="text-xs font-medium text-slate-200">
              Estilo da Bateria / Ritmo
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RHYTHM_STYLES.map((style) => {
                const active = params.rhythmStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      onChangeParams({ rhythmStyle: style.id });
                      if (!isSynthActiveAndPlaying) {
                        triggerAudition("drums", true);
                      }
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      active
                        ? "bg-[#131A29] border-sky-400/75 text-slate-100"
                        : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <div className="text-xs font-semibold">{style.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {style.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
            <div className="text-xs font-medium text-slate-200">
              Densidade das Notas & Acabamento
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {MELODY_DENSITIES.map((dens) => {
                const active = (params.melodyDensity ?? "balanced") === dens.id;
                return (
                  <button
                    key={dens.id}
                    type="button"
                    onClick={() => onChangeParams({ melodyDensity: dens.id })}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      active
                        ? "bg-[#131A29] border-amber-400/75 text-slate-100"
                        : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <div className="text-xs font-semibold">{dens.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {dens.detail}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {STUDIO_FINISHES.map((finish) => {
                const active = params.studioFinish === finish.id;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() =>
                      onChangeParams({ studioFinish: finish.id })
                    }
                    className={`text-left p-2 rounded-lg border transition-colors ${
                      active
                        ? "bg-[#131A29] border-sky-400/75 text-slate-100"
                        : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <div className="text-xs font-semibold">
                      {finish.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-2.5">
          <div className="text-xs font-medium text-slate-200">
            Tom e Escala da Música (8 Progressões Harmônicas)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {CHORD_PROGRESSIONS.map((prog, index) => {
              const active = params.progressionIndex === index;
              return (
                <button
                  key={prog.name}
                  type="button"
                  onClick={() => onChangeParams({ progressionIndex: index })}
                  className={`text-left p-2.5 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#131A29] border-amber-400/75 text-slate-100"
                      : "bg-[#0E131E]/60 border-white/10 text-slate-300 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{prog.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                    {prog.keyLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-xs font-medium text-slate-300">
          3. Ajuste a sensação geral da música
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="easy-tempo"
                className="text-slate-200 font-medium"
              >
                Velocidade da Música
              </label>
              <span className="font-mono tabular-nums text-amber-400">
                {describeTempo(params.tempoBpm)}
              </span>
            </div>
            <input
              id="easy-tempo"
              type="range"
              min={48}
              max={140}
              step={1}
              value={params.tempoBpm}
              onChange={(e) =>
                onChangeParams({ tempoBpm: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Esquerda deixa mais relaxante; direita deixa com mais energia.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="easy-brightness"
                className="text-slate-200 font-medium"
              >
                Suavidade ou Brilho
              </label>
              <span className="font-mono tabular-nums text-amber-400">
                {describeBrightness(params.filterCutoff)}
              </span>
            </div>
            <input
              id="easy-brightness"
              type="range"
              min={180}
              max={4200}
              step={10}
              value={params.filterCutoff}
              onChange={(e) =>
                onChangeParams({ filterCutoff: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Controla se o som fica mais fechado e suave ou bem brilhante.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="easy-space"
                className="text-slate-200 font-medium"
              >
                Tamanho do Espaço (Eco)
              </label>
              <span className="font-mono tabular-nums text-sky-400">
                {describeSpace(params.reverbMix)}
              </span>
            </div>
            <input
              id="easy-space"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={params.reverbMix}
              onChange={(e) =>
                onChangeParams({ reverbMix: Number(e.target.value) })
              }
              className="w-full solaris-slider"
            />
            <p className="text-xs text-slate-500">
              Aumente para deixar os instrumentos com mais profundidade e eco.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
