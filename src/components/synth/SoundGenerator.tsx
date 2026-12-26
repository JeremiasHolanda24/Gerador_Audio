import { Shuffle } from "lucide-react";
import { ARP_PATTERN_MODES, CHORD_PROGRESSIONS, MELODY_DENSITIES, SYNTH_TIMBRES } from "../../data/presets";
import type { SynthController } from "./useSynthConsole";

export function SoundGenerator({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    isSynthActiveAndPlaying,
    triggerAudition,
    currentScalePool,
    currentMelodySteps,
    motifNotes,
  } = controller;

  return (
    <>
      {/* Timbre & Chord Progression Selection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-400">
            Timbre Principal do Sintetizador
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SYNTH_TIMBRES.map((timbre) => {
              const active = params.synthTimbre === timbre.id;
              return (
                <button
                  key={timbre.id}
                  type="button"
                  onClick={() => {
                    onChangeParams({ synthTimbre: timbre.id });
                    if (!isSynthActiveAndPlaying) {
                      triggerAudition("pad", true);
                    }
                  }}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#131A29] border-amber-400/75"
                      : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-100">
                    {timbre.name}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {timbre.detail}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-400">
            Progressão Harmônica (8 Escalas)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHORD_PROGRESSIONS.map((prog, index) => {
              const active = params.progressionIndex === index;
              return (
                <button
                  key={prog.name}
                  type="button"
                  onClick={() => onChangeParams({ progressionIndex: index })}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? "bg-[#131A29] border-sky-400/70"
                      : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {prog.name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                    {prog.keyLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Melody, Density & Arpeggio Generator */}
      <div className="rounded-lg border border-white/10 bg-[#07090E]/60 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">
              Desenho Melódico e Densidade Musical
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ARP_PATTERN_MODES.map((mode) => {
                const active = params.arpPatternMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeParams({ arpPatternMode: mode.id })}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? "bg-sky-500/20 text-sky-300 border-sky-400/60"
                        : "bg-[#0E131E] text-slate-300 border-white/10 hover:border-white/25"
                    }`}
                  >
                    {mode.name}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  onChangeParams({
                    arpPatternMode: "cosmic-scatter",
                    melodySeed: params.melodySeed + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Sortear Nova Melodia</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {MELODY_DENSITIES.map((dens) => {
              const active = (params.melodyDensity ?? "balanced") === dens.id;
              return (
                <button
                  key={dens.id}
                  type="button"
                  onClick={() => onChangeParams({ melodyDensity: dens.id })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    active
                      ? "bg-amber-500/20 text-amber-300 border-amber-400/60"
                      : "bg-[#0E131E] text-slate-300 border-white/10 hover:border-white/25"
                  }`}
                >
                  Densidade: {dens.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1 lg:text-right">
          <div className="text-xs text-slate-400">
            {params.useCustomMelodySteps
              ? "Melodia Manual (16 passos)"
              : "Sequência Ativa (8 notas)"}
          </div>
          <div className="text-xs font-mono tabular-nums text-amber-300">
            {params.useCustomMelodySteps
              ? currentMelodySteps
                  .map((idx) =>
                    idx >= 0
                      ? currentScalePool[idx % currentScalePool.length]?.label ?? "—"
                      : "—"
                  )
                  .join(" · ")
              : motifNotes.map((n) => n.label).join(" · ")}
          </div>
        </div>
      </div>
    </>
  );
}
