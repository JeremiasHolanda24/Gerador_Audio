import { memo } from "react";
import { Pause, Play, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { EasyInstruments } from "./synth/EasyInstruments";
import { EasySettings } from "./synth/EasySettings";
import { SoundGenerator } from "./synth/SoundGenerator";
import { ArrangementTimeline } from "./synth/ArrangementTimeline";
import { StepSequencer } from "./synth/StepSequencer";
import { RhythmFinishPicker } from "./synth/RhythmFinishPicker";
import { HarmonyMixPanel } from "./synth/HarmonyMixPanel";
import { InstrumentMixer } from "./synth/InstrumentMixer";
import { StudioEffects } from "./synth/StudioEffects";
import { SavedPresets } from "./synth/SavedPresets";
import type { SynthConsoleProps } from "./synth/synthConsoleData";
import { useSynthConsole } from "./synth/useSynthConsole";

export const SynthConsole = memo(function SynthConsole(
  props: SynthConsoleProps
) {
  const controller = useSynthConsole(props);
  const {
    isSynthActiveAndPlaying,
    onToggleSynthPlay,
    onResetParams,
    studioMode,
    setStudioMode,
  } = controller;

  return (
    <section
      id="sintetizador"
      className="rounded-xl border border-white/10 bg-[#0E131E] p-6 sm:p-8 space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-white/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
            Passo 2 · Escolha os Instrumentos e o Ritmo
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 text-balance">
            {studioMode === "easy"
              ? "Monte sua Música sem Complicação"
              : "Escultura Sonora, Instrumentos e Melodia"}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {studioMode === "easy"
              ? "Clique em Testar Som para ouvir qualquer instrumento sozinho, ligue os que gostar e aperte Ouvir Agora para escutar tudo junto."
              : "Controle cada instrumento em tempo real — guitarra limpa, baixo elétrico, flauta etérea, violão, piano, violino, bateria multi-estilo e sintetizadores."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Alternar entre modo fácil e avançado"
            className="inline-flex items-center p-1 rounded-lg bg-[#07090E] border border-white/10"
          >
            <button
              type="button"
              onClick={() => setStudioMode("easy")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioMode === "easy"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Modo Fácil</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("advanced")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioMode === "advanced"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Modo Avançado</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrão</span>
          </button>

          <button
            type="button"
            onClick={onToggleSynthPlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            {isSynthActiveAndPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pausar Som</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Ouvir Agora</span>
              </>
            )}
          </button>
        </div>
      </div>

      {studioMode === "easy" ? (
        <div className="space-y-6">
          <EasyInstruments controller={controller} />

          <EasySettings controller={controller} />
        </div>
      ) : (
        <div className="space-y-8">
          <SoundGenerator controller={controller} />

          {/* Arranjo por seção e sequenciador */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <ArrangementTimeline controller={controller} />

            <StepSequencer controller={controller} />
          </div>

          <RhythmFinishPicker controller={controller} />

          <InstrumentMixer controller={controller} />

          <StudioEffects controller={controller} />

          <HarmonyMixPanel controller={controller} />

          <SavedPresets controller={controller} />
        </div>
      )}
    </section>
  );
});
