import { RHYTHM_STYLES, STUDIO_FINISHES } from "../../data/presets";
import type { SynthController } from "./useSynthConsole";

export function RhythmFinishPicker({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    isSynthActiveAndPlaying,
    triggerAudition,
  } = controller;

  return (
    <>
      {/* Rhythm Style & Studio Finish Selectors in Advanced Mode */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-400">
            Estilo de Ritmo & Bateria
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#131A29] border-sky-400/75"
                      : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-100">
                    {style.name}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {style.detail}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-400">
            Acabamento Sonoro de Masterização
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {STUDIO_FINISHES.map((finish) => {
              const active = params.studioFinish === finish.id;
              return (
                <button
                  key={finish.id}
                  type="button"
                  onClick={() => onChangeParams({ studioFinish: finish.id })}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#131A29] border-amber-400/75"
                      : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-100">
                    {finish.name}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {finish.detail}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
