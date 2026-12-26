import { MASTERING_PROFILES } from "../../data/presets";
import type { MelodyEvolutionMode, SynthParams } from "../../types/solaris";
import type { SynthController } from "./useSynthConsole";

const MELODY_MODES: Array<{ id: MelodyEvolutionMode; name: string; detail: string }> = [
  { id: "static", name: "Repetida", detail: "O mesmo motivo do começo ao fim" },
  { id: "call-response", name: "Pergunta e resposta", detail: "Frases que dialogam" },
  { id: "improvised", name: "Improvisada", detail: "Varia a cada compasso" },
];

const EQ_SLIDERS = [
  { key: "eqLowDb", label: "Graves" },
  { key: "eqMidDb", label: "Médios" },
  { key: "eqHighDb", label: "Agudos" },
] as const;

const CARD = "rounded-lg border border-white/10 bg-[#07090E]/60 p-4 space-y-3";
const optionClass = (active: boolean) =>
  `text-left p-3 rounded-lg border transition-colors ${
    active
      ? "bg-[#131A29] border-sky-400/75"
      : "bg-[#07090E]/60 border-white/10 hover:border-white/25"
  }`;

export function HarmonyMixPanel({ controller }: { controller: SynthController }) {
  const { params, onChangeParams } = controller;

  const toggles: Array<{ key: keyof SynthParams; label: string; hint: string; on: boolean }> = [
    {
      key: "harmonicContrast",
      label: "Contraste harmônico",
      hint:
        params.arrangementStructure === "steady"
          ? "Sem efeito no arranjo contínuo: ele não tem ponte nem clímax"
          : "Muda o tom na ponte e no clímax (a partir do 5º ou 9º compasso)",
      on: Boolean(params.harmonicContrast),
    },
    {
      key: "arpFollowChords",
      label: "Arpejo segue os acordes",
      hint: "As notas do arpejo acompanham a progressão",
      on: Boolean(params.arpFollowChords),
    },
    {
      key: "bassGlide",
      label: "Baixo deslizante",
      hint: "Liga uma nota do baixo à seguinte",
      on: Boolean(params.bassGlide),
    },
    {
      key: "drumFills",
      label: "Viradas de bateria",
      hint: "Preenchimento no fim de cada 4 compassos",
      on: params.drumFills !== false,
    },
  ];

  return (
    <section className="space-y-4" aria-labelledby="harmony-mix-title">
      <h3 id="harmony-mix-title" className="text-xs font-medium text-slate-400">
        Harmonia e Mixagem
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {toggles.map((toggle) => (
          <button
            key={toggle.key}
            type="button"
            aria-pressed={toggle.on}
            onClick={() => onChangeParams({ [toggle.key]: !toggle.on })}
            className={optionClass(toggle.on)}
          >
            <div className="text-sm font-semibold text-slate-100">
              {toggle.label}: {toggle.on ? "ligado" : "desligado"}
            </div>
            <div className="text-xs text-slate-400 mt-1">{toggle.hint}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={CARD}>
          <div className="text-xs font-medium text-slate-400">Evolução da melodia</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MELODY_MODES.map((mode) => {
              const active = (params.melodyEvolution ?? "call-response") === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeParams({ melodyEvolution: mode.id })}
                  className={optionClass(active)}
                >
                  <div className="text-sm font-semibold text-slate-100">{mode.name}</div>
                  <div className="text-xs text-slate-400 mt-1">{mode.detail}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className={CARD}>
          <div className="text-xs font-medium text-slate-400">Timbre da guitarra</div>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: "clean", name: "Limpa" },
                { id: "crunch-rock", name: "Rock com drive" },
              ] as const
            ).map((tone) => {
              const active = (params.guitarTone ?? "clean") === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeParams({ guitarTone: tone.id })}
                  className={optionClass(active)}
                >
                  <div className="text-sm font-semibold text-slate-100">{tone.name}</div>
                </button>
              );
            })}
          </div>
          {(params.guitarGain ?? 0) <= 0 && (
            <p className="text-xs text-amber-300">
              O volume da guitarra está em zero. Aumente no mixer para ouvir.
            </p>
          )}
        </div>

        <div className={CARD}>
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-400">Equalizador</div>
            <button
              type="button"
              onClick={() => onChangeParams({ eqLowDb: 0, eqMidDb: 0, eqHighDb: 0 })}
              className="text-xs text-sky-300 hover:text-sky-200"
            >
              Zerar
            </button>
          </div>
          {EQ_SLIDERS.map(({ key, label }) => {
            const value = params[key] ?? 0;
            return (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <label htmlFor={`mix-${key}`}>{label}</label>
                  <span>
                    {value > 0 ? "+" : ""}
                    {value} dB
                  </span>
                </div>
                <input
                  id={`mix-${key}`}
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={value}
                  onChange={(e) => onChangeParams({ [key]: Number(e.target.value) })}
                  className="w-full solaris-slider"
                />
              </div>
            );
          })}
        </div>

        <div className={CARD}>
          <div className="text-xs font-medium text-slate-400">Perfil de masterização</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MASTERING_PROFILES.map((profile) => {
              const active = (params.masteringProfile ?? "clean") === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeParams({ masteringProfile: profile.id })}
                  className={optionClass(active)}
                >
                  <div className="text-sm font-semibold text-slate-100">{profile.name}</div>
                  <div className="text-xs text-slate-400 mt-1">{profile.detail}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
