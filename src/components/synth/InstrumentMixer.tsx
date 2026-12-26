import type { SynthController } from "./useSynthConsole";

export function InstrumentMixer({ controller }: { controller: SynthController }) {
  const {
    params,
    onChangeParams,
    soloedList,
    mutedList,
    hasAnySolo,
    hasSoloOrMute,
    clearSoloMute,
    renderAdvAuditionBtn,
  } = controller;

  return (
    <>
      {/* All Instrument & Synth Parameter Sliders */}
      {hasSoloOrMute && (
        <div className="rounded-lg border border-sky-400/35 bg-sky-950/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-200">
          <span>
            {hasAnySolo
              ? `Solo ativo (${soloedList.length})`
              : `${mutedList.length} instrumento(s) silenciado(s)`}
          </span>
          <button
            type="button"
            onClick={clearSoloMute}
            className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-100 text-[11px] font-medium transition-colors"
          >
            Limpar Solo / Silenciados
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-piano"
              className="text-slate-300 font-medium"
            >
              Piano Expressivo
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("piano", "Piano", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.pianoGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-piano"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.pianoGain}
            onChange={(e) =>
              onChangeParams({ pianoGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Acordes de piano com harmônicos suaves.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-violin"
              className="text-slate-300 font-medium"
            >
              Violino Solo
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("violin", "Violino", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.violinGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-violin"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.violinGain}
            onChange={(e) =>
              onChangeParams({ violinGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Frases sustentadas com arco e vibrato.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-acoustic"
              className="text-slate-300 font-medium"
            >
              Violão Acústico
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("acousticGuitar", "Violão", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.acousticGuitarGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-acoustic"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.acousticGuitarGain}
            onChange={(e) =>
              onChangeParams({ acousticGuitarGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Dedilhado orgânico quente e natural.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-guitar"
              className="text-slate-300 font-medium"
            >
              Guitarra Limpa
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("guitar", "Guitarra Limpa", "sky")}
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(params.guitarGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-guitar"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.guitarGain}
            onChange={(e) =>
              onChangeParams({ guitarGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Power chords, palm-mute e riff elétrico 100% limpo.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-bass"
              className="text-slate-300 font-medium"
            >
              Baixo Elétrico
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("bass", "Baixo Elétrico", "sky")}
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(params.bassGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-bass"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.bassGain}
            onChange={(e) =>
              onChangeParams({ bassGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Grave encorpado e groove sincronizado com a bateria.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-flute"
              className="text-slate-300 font-medium"
            >
              Flauta Etérea
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("flute", "Flauta Etérea", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.fluteGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-flute"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.fluteGain}
            onChange={(e) =>
              onChangeParams({ fluteGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Melodia cristalina com vibrato suave de sopro.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-drums"
              className="text-slate-300 font-medium"
            >
              Bateria Dinâmica
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("drums", "Bateria", "sky")}
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(params.drumsGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-drums"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.drumsGain}
            onChange={(e) =>
              onChangeParams({ drumsGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Volume do kit escolhido (Rock, Eletrônica, Lo-Fi ou Orquestral).
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="synth-cutoff"
              className="text-slate-300 font-medium"
            >
              Corte do Filtro
            </label>
            <span className="font-mono tabular-nums text-amber-400">
              {Math.round(params.filterCutoff)} Hz
            </span>
          </div>
          <input
            id="synth-cutoff"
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
            Brilho e abertura harmônica dos sintetizadores.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="synth-reverb"
              className="text-slate-300 font-medium"
            >
              Reverberação / Ambiência
            </label>
            <span className="font-mono tabular-nums text-amber-400">
              {Math.round(params.reverbMix * 100)}%
            </span>
          </div>
          <input
            id="synth-reverb"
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
            Profundidade e cauda acústica da sala.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-pad"
              className="text-slate-300 font-medium"
            >
              Camada de Sintetizador
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("pad", "Sintetizador", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.synthPadMix * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-pad"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.synthPadMix}
            onChange={(e) =>
              onChangeParams({ synthPadMix: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Volume dos acordes polifônicos de 5 vozes.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-sub"
              className="text-slate-300 font-medium"
            >
              Subgrave Contínuo
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("sub", "Subgrave", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.subDroneGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-sub"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.subDroneGain}
            onChange={(e) =>
              onChangeParams({ subDroneGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Base subgrave contínua ancorada na tônica.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-wind"
              className="text-slate-300 font-medium"
            >
              Brisa Atmosférica Estéreo
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("wind", "Brisa Atmosférica", "sky")}
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(params.cosmicWindGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-wind"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.cosmicWindGain}
            onChange={(e) =>
              onChangeParams({ cosmicWindGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Textura ambiente filtrada com varredura estéreo.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-sonar"
              className="text-slate-300 font-medium"
            >
              Ecos Harmônicos L/R
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("sonar", "Ecos Harmônicos", "sky")}
              <span className="font-mono tabular-nums text-sky-400">
                {Math.round(params.sonarPulseGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-sonar"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.sonarPulseGain}
            onChange={(e) =>
              onChangeParams({ sonarPulseGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Ecos distantes alternando nos canais L/R.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <label
              htmlFor="synth-arp"
              className="text-slate-300 font-medium"
            >
              Arpejo Melódico
            </label>
            <div className="flex items-center gap-2">
              {renderAdvAuditionBtn("arp", "Arpejo Melódico", "amber")}
              <span className="font-mono tabular-nums text-amber-400">
                {Math.round(params.arpeggioGain * 100)}%
              </span>
            </div>
          </div>
          <input
            id="synth-arp"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.arpeggioGain}
            onChange={(e) =>
              onChangeParams({ arpeggioGain: Number(e.target.value) })
            }
            className="w-full solaris-slider"
          />
          <p className="text-xs text-slate-500">
            Notas cristalinas com eco em atraso estéreo.
          </p>
        </div>

        <div className="space-y-2 rounded-lg border border-white/10 bg-[#07090E]/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="synth-bpm"
              className="text-slate-300 font-medium"
            >
              Andamento do Pulso
            </label>
            <span className="font-mono tabular-nums text-amber-400">
              {params.tempoBpm} BPM
            </span>
          </div>
          <input
            id="synth-bpm"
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
            Cadência das mudanças harmônicas e arpejo.
          </p>
        </div>
      </div>
    </>
  );
}
