import { buildDefaultSectionTimeline, SECTION_TIMELINE_META, TIMELINE_INSTRUMENT_IDS } from "../../data/presets";
import { TIMELINE_LABELS } from "./synthConsoleData";
import type { SynthController } from "./useSynthConsole";

export function ArrangementTimeline({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    activeTimeline,
    toggleTimelineCell,
  } = controller;

  return (
    <>
      {/* Section Arrangement Timeline */}
      <div className="xl:col-span-6 rounded-lg border border-white/10 bg-[#07090E]/65 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-100">
              Linha do Tempo por Parte da Música
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
              Escolha exatamente quais instrumentos entram em cada parte da faixa.
            </p>
          </div>
          <span
            className={`text-[11px] font-mono ${
              params.sectionTimeline ? "text-amber-300" : "text-slate-400"
            }`}
          >
            {params.sectionTimeline ? "Timeline ativa" : "Modo automático"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                sectionTimeline: buildDefaultSectionTimeline("progressive"),
              })
            }
            className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-amber-400/50 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
          >
            Entrada Gradual
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                sectionTimeline: buildDefaultSectionTimeline("acoustic-intro"),
              })
            }
            className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-amber-400/50 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
          >
            Intro Acústica
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                sectionTimeline: buildDefaultSectionTimeline("full"),
              })
            }
            className="px-2.5 py-1 rounded-md border border-white/10 bg-[#0E131E] text-[11px] text-slate-200 hover:border-sky-400/50 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
          >
            Banda Completa
          </button>
          {params.sectionTimeline && (
            <button
              type="button"
              onClick={() => onChangeParams({ sectionTimeline: undefined })}
              className="px-2.5 py-1 rounded-md border border-rose-400/30 text-[11px] text-rose-300 hover:bg-rose-500/15 transition-colors whitespace-nowrap shrink-0"
            >
              Desligar Timeline
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="text-slate-400 border-b border-white/10">
                <th className="text-left font-medium py-1.5 pr-2">
                  Instrumento
                </th>
                {SECTION_TIMELINE_META.map((sec) => (
                  <th
                    key={sec.id}
                    title={sec.hint}
                    className="text-center font-medium py-1.5 px-1 whitespace-nowrap"
                  >
                    {sec.label.split(" ")[0]} {sec.label.split(" ")[1]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {TIMELINE_INSTRUMENT_IDS.map((instId) => (
                <tr key={instId}>
                  <td className="py-1.5 pr-2 text-slate-300 font-medium whitespace-nowrap">
                    {TIMELINE_LABELS[instId]}
                  </td>
                  {SECTION_TIMELINE_META.map((sec) => {
                    const enabled = activeTimeline[sec.id].includes(instId);
                    return (
                      <td key={sec.id} className="py-1 px-1 text-center">
                        <button
                          type="button"
                          aria-pressed={enabled}
                          aria-label={`${TIMELINE_LABELS[instId]} em ${sec.label}`}
                          onClick={() => toggleTimelineCell(sec.id, instId)}
                          className={`w-full h-6 rounded border text-[10px] font-mono transition-colors ${
                            enabled
                              ? params.sectionTimeline
                                ? "bg-amber-500/80 border-amber-400 text-slate-950 font-bold"
                                : "bg-sky-500/35 border-sky-400/50 text-sky-100"
                              : "bg-[#0E131E]/70 border-white/10 text-slate-600 hover:border-white/25"
                          }`}
                        >
                          {enabled ? "ON" : "—"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
