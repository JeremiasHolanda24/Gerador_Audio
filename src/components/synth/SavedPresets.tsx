import { BookmarkPlus, Trash2 } from "lucide-react";
import { DEFAULT_SYNTH_PARAMS } from "../../data/presets";
import type { SynthController } from "./useSynthConsole";

export function SavedPresets({ controller }: { controller: SynthController }) {
  const {
    onChangeParams,
    isSignedIn,
    presetName,
    setPresetName,
    customPresets,
    handleSavePreset,
    handleDeletePreset,
  } = controller;

  return (
    <>
      {/* Saved Custom Presets (localStorage + Cloud) */}
      <div className="border-t border-white/10 pt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              {isSignedIn
                ? "Presets Personalizados (Salvos no Navegador e Nuvem)"
                : "Presets Personalizados (Salvos no Navegador)"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Salve suas combinações favoritas de instrumentos, timbre e
              melodia para reutilizar depois.
            </p>
          </div>

          <form onSubmit={handleSavePreset} className="flex items-center gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Nome do preset..."
              aria-label="Nome do preset personalizado"
              className="w-48 sm:w-56 rounded-lg bg-[#07090E] border border-white/15 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={!presetName.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Salvar Preset</span>
            </button>
          </form>
        </div>

        {customPresets.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {customPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#07090E]/70 px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      ...DEFAULT_SYNTH_PARAMS,
                      ...preset.params,
                    })
                  }
                  className="text-left min-w-0 flex-1 hover:text-amber-300 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {preset.name}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                    {preset.params.tempoBpm} BPM · {preset.createdAt}
                    {preset.syncedInCloud ? " · Nuvem" : ""}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePreset(preset.id)}
                  aria-label={`Remover preset ${preset.name}`}
                  className="p-1.5 rounded text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Referência padrão: {DEFAULT_SYNTH_PARAMS.filterCutoff} Hz ·{" "}
          {DEFAULT_SYNTH_PARAMS.tempoBpm} BPM ·{" "}
          {Math.round(DEFAULT_SYNTH_PARAMS.reverbMix * 100)}% Reverberação
        </div>
      </div>
    </>
  );
}
