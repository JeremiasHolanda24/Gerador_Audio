import { Dices, Shuffle, Volume2 } from "lucide-react";
import { BEGINNER_INSTRUMENTS } from "./synthConsoleData";
import type { SynthController } from "./useSynthConsole";

export function EasyInstruments({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    isSynthActiveAndPlaying,
    auditioningId,
    triggerAudition,
    soloedList,
    mutedList,
    hasAnySolo,
    hasSoloOrMute,
    clearSoloMute,
    renderSoloMuteControls,
    handleSurpriseCombination,
  } = controller;

  return (
    <>
      {/* Quick action helper strip */}
      <div className="rounded-lg border border-white/10 bg-[#07090E]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-300 leading-relaxed">
          Use <span className="text-sky-300 font-medium">Testar Som</span>{" "}
          para ouvir um instrumento sozinho antes de misturar com a banda.
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                arpPatternMode: "cosmic-scatter",
                melodySeed: params.melodySeed + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Trocar Melodia</span>
          </button>
          <button
            type="button"
            onClick={handleSurpriseCombination}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Mistura Surpresa</span>
          </button>
        </div>
      </div>

      {/* Beginner instrument cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-300">
            1. Teste e escolha os instrumentos da música (use <span className="text-sky-300">S</span> para Solo ou <span className="text-rose-300">M</span> para Silenciar)
          </div>
          {hasSoloOrMute && (
            <button
              type="button"
              onClick={clearSoloMute}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 transition-colors"
            >
              Limpar Solo / Silenciados
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BEGINNER_INSTRUMENTS.map((inst) => {
            const value = params[inst.key];
            const isOn = value > 0.02;
            const isAuditioning = auditioningId === inst.previewKey;
            const isSoloed = soloedList.includes(inst.previewKey);
            const isMuted = mutedList.includes(inst.previewKey);
            const silencedByOtherSolo = hasAnySolo && !isSoloed;
            const effectivelyAudible = isOn && !isMuted && !silencedByOtherSolo;

            return (
              <div
                key={inst.key}
                className={`rounded-lg border p-4 space-y-3 transition-colors ${
                  isSoloed
                    ? "bg-[#131A29] border-sky-400/75"
                    : effectivelyAudible
                      ? "bg-[#131A29] border-amber-400/45"
                      : "bg-[#07090E]/60 border-white/10 opacity-75"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-100">
                      {inst.label}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {inst.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = isOn ? 0 : inst.defaultOnValue;
                      onChangeParams({ [inst.key]: nextVal });
                      if (!isOn && !isSynthActiveAndPlaying) {
                        triggerAudition(inst.previewKey);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isOn
                        ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                        : "bg-white/10 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    {isOn ? "Ligado" : "Desligado"}
                  </button>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {isMuted
                        ? "Silenciado"
                        : silencedByOtherSolo
                          ? "Em espera (Solo ativo)"
                          : "Volume"}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        effectivelyAudible ? inst.accentClass : "text-slate-500"
                      }`}
                    >
                      {Math.round(value * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={value}
                    onChange={(e) =>
                      onChangeParams({
                        [inst.key]: Number(e.target.value),
                      })
                    }
                    aria-label={`Volume de ${inst.label}`}
                    className="w-full solaris-slider"
                  />

                  <div className="pt-1 flex items-center gap-2">
                    {renderSoloMuteControls(inst.previewKey, inst.label)}
                    <button
                      type="button"
                      onClick={() => triggerAudition(inst.previewKey)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                        isAuditioning
                          ? "bg-sky-500/20 border-sky-400 text-sky-200"
                          : "bg-[#07090E]/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <Volume2
                        className={`w-3.5 h-3.5 ${isAuditioning ? "animate-pulse" : ""}`}
                      />
                      <span>
                        {isAuditioning ? "Parar" : "Testar Som"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
