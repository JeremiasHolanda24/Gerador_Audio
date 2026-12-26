import { FileMusic } from "lucide-react";
import { downloadMidiTrackFile } from "../../audio/midiExporter";
import { buildDefaultBassStepIndices, buildDefaultDrumPattern, buildDefaultMelodyStepIndices } from "../../data/presets";
import type { SynthController } from "./useSynthConsole";

export function StepSequencer({ controller }: { controller: SynthController }) {
  const {
    currentScalePool,
    params,
    onChangeParams,
    sequencerTab,
    setSequencerTab,
    currentDrumPattern,
    toggleDrumStep,
    currentMelodySteps,
    toggleMelodyCell,
    currentBassSteps,
    toggleBassCell,
  } = controller;

  return (
    <>
      {/* Drum, Melody & Bass 16-Step Sequencer + Swing + MIDI Export */}
      <div className="xl:col-span-6 rounded-lg border border-white/10 bg-[#07090E]/65 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-100">
              Sequenciador 16 Passos, Groove (Swing) e MIDI (.mid)
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
              Edite a batida, a melodia e o baixo em 16 tempos (semicolcheias) com suporte total a arquivos .mid.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadMidiTrackFile(params, "arranjo-estudio", 30)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <FileMusic className="w-3.5 h-3.5" />
            <span>Exportar MIDI (.mid)</span>
          </button>
        </div>

        {/* Swing / Groove Control */}
        <div className="rounded-lg border border-white/10 bg-[#0B0F18] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div className="flex items-center justify-between sm:w-44 shrink-0 text-[11px]">
            <label
              htmlFor="seq-swing"
              className="font-medium text-slate-200"
            >
              Swing / Groove
            </label>
            <span className="font-mono tabular-nums text-amber-400">
              {Math.round((params.swingAmount ?? 0.08) * 100)}%
            </span>
          </div>
          <input
            id="seq-swing"
            type="range"
            min={0}
            max={0.6}
            step={0.01}
            value={params.swingAmount ?? 0.08}
            onChange={(e) =>
              onChangeParams({ swingAmount: Number(e.target.value) })
            }
            aria-label="Groove e Swing das semicolcheias"
            className="w-full solaris-slider"
          />
        </div>

        {/* 16-Step Drum Grid */}
        <div className="space-y-2 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-slate-300">
              Grade de Bateria (16 passos)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeParams({
                    useCustomDrumPattern: !params.useCustomDrumPattern,
                    customDrumPattern: currentDrumPattern,
                  })
                }
                className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  params.useCustomDrumPattern
                    ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                    : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                }`}
              >
                {params.useCustomDrumPattern
                  ? "Grade Manual Ativa"
                  : "Ativar Grade Manual"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeParams({
                    useCustomDrumPattern: true,
                    customDrumPattern: buildDefaultDrumPattern(
                      params.rhythmStyle
                    ),
                  })
                }
                className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              >
                Copiar do Estilo
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[440px] space-y-1.5">
              {(
                [
                  { key: "hat", label: "Chimbal" },
                  { key: "snare", label: "Caixa" },
                  { key: "kick", label: "Bumbo" },
                ] as const
              ).map((lane) => (
                <div
                  key={lane.key}
                  className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1"
                >
                  <span className="text-[11px] text-slate-400 font-medium truncate">
                    {lane.label}
                  </span>
                  {currentDrumPattern[lane.key].map((active, stepIdx) => (
                    <button
                      key={stepIdx}
                      type="button"
                      aria-pressed={active}
                      aria-label={`${lane.label} passo ${stepIdx + 1}`}
                      onClick={() => toggleDrumStep(lane.key, stepIdx)}
                      className={`h-6 rounded border text-[10px] font-mono tabular-nums transition-colors ${
                        active
                          ? lane.key === "kick"
                            ? "bg-amber-500 border-amber-400 text-slate-950 font-bold"
                            : lane.key === "snare"
                              ? "bg-sky-400 border-sky-300 text-slate-950 font-bold"
                              : "bg-emerald-400/80 border-emerald-300 text-slate-950 font-bold"
                          : stepIdx % 4 === 0
                            ? "bg-[#111827] border-white/20 text-slate-400 hover:border-white/35"
                            : "bg-[#0B0F18] border-white/10 text-slate-600 hover:border-white/25"
                      }`}
                    >
                      {stepIdx + 1}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 16-Step Melody / Bassline Switchable Grid */}
        <div className="space-y-2.5 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div
              role="tablist"
              aria-label="Alternar editor entre Melodia e Linha de Baixo"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#0B0F18] border border-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sequencerTab === "melody"}
                onClick={() => setSequencerTab("melody")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sequencerTab === "melody"
                    ? "bg-amber-500 text-slate-950 font-semibold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Melodia{params.useCustomMelodySteps ? " · Manual" : ""}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sequencerTab === "bass"}
                onClick={() => setSequencerTab("bass")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sequencerTab === "bass"
                    ? "bg-sky-400 text-slate-950 font-semibold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Baixo{params.useCustomBassSteps ? " · Manual" : ""}
              </button>
            </div>

            {sequencerTab === "melody" ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      useCustomMelodySteps: !params.useCustomMelodySteps,
                      customMelodySteps: currentMelodySteps,
                    })
                  }
                  className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    params.useCustomMelodySteps
                      ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                      : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                  }`}
                >
                  {params.useCustomMelodySteps
                    ? "Melodia Manual Ativa"
                    : "Ativar Melodia Manual"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      useCustomMelodySteps: false,
                      customMelodySteps: buildDefaultMelodyStepIndices(
                        params.progressionIndex,
                        params.arpPatternMode,
                        params.melodySeed
                      ),
                    })
                  }
                  className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                >
                  Usar Automática
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      useCustomBassSteps: !params.useCustomBassSteps,
                      customBassSteps: currentBassSteps,
                    })
                  }
                  className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    params.useCustomBassSteps
                      ? "bg-sky-500/20 border-sky-400/60 text-sky-200"
                      : "bg-[#0E131E] border-white/15 text-slate-400 hover:text-white"
                  }`}
                >
                  {params.useCustomBassSteps
                    ? "Baixo Manual Ativo"
                    : "Ativar Baixo Manual"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      useCustomBassSteps: true,
                      customBassSteps: buildDefaultBassStepIndices(
                        params.rhythmStyle,
                        params.melodySeed
                      ),
                    })
                  }
                  className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-300 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
                >
                  Copiar do Estilo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({
                      useCustomBassSteps: false,
                    })
                  }
                  className="px-2 py-0.5 rounded border border-white/10 text-[11px] text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Automático
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[440px] space-y-1">
              <div className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1 pb-0.5">
                <span className="text-[10px] text-slate-500">Tempo</span>
                {Array.from({ length: 16 }, (_, stepIdx) => (
                  <span
                    key={stepIdx}
                    className={`text-center text-[10px] font-mono tabular-nums ${
                      stepIdx % 4 === 0
                        ? "text-slate-300 font-semibold"
                        : "text-slate-600"
                    }`}
                  >
                    {stepIdx + 1}
                  </span>
                ))}
              </div>

              {[...currentScalePool]
                .map((n, origIdx) => ({ note: n, origIdx }))
                .reverse()
                .map(({ note, origIdx }) => {
                  const steps =
                    sequencerTab === "melody"
                      ? currentMelodySteps
                      : currentBassSteps;
                  return (
                    <div
                      key={`${note.label}-${origIdx}`}
                      className="grid grid-cols-[54px_repeat(16,minmax(20px,1fr))] items-center gap-1"
                    >
                      <span className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                        {sequencerTab === "bass"
                          ? `${origIdx + 1}ª ${note.label.replace(/\d+$/, "")}`
                          : note.label}
                      </span>
                      {steps.map((selectedIdx, stepIdx) => {
                        const isSelected = selectedIdx === origIdx;
                        return (
                          <button
                            key={stepIdx}
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`${
                              sequencerTab === "melody"
                                ? "Melodia"
                                : "Baixo"
                            } nota ${note.label} no passo ${stepIdx + 1}`}
                            onClick={() =>
                              sequencerTab === "melody"
                                ? toggleMelodyCell(stepIdx, origIdx)
                                : toggleBassCell(stepIdx, origIdx)
                            }
                            className={`h-5 rounded border transition-colors ${
                              isSelected
                                ? sequencerTab === "melody"
                                  ? "bg-amber-500 border-amber-300"
                                  : "bg-sky-400 border-sky-200"
                                : stepIdx % 4 === 0
                                  ? "bg-[#111827] border-white/20 hover:border-sky-400/50"
                                  : "bg-[#0E131E]/80 border-white/10 hover:border-sky-400/40"
                            }`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
