interface AppHeaderProps {
  isThemePlaying: boolean;
  onToggleThemePlay: () => void;
}

export function AppHeader({ isThemePlaying, onToggleThemePlay }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090E]/95 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
        <a
          href="#gerador-tema"
          className="font-display text-base sm:text-lg font-bold tracking-[0.14em] text-slate-50 whitespace-nowrap shrink-0"
        >
          ESTÚDIO MUSICAL
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <a
            href="#gerador-tema"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Criar Música
          </a>
          <a
            href="#sintetizador"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Instrumentos e Escalas
          </a>
          <a
            href="#galeria-sonora"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Galeria
          </a>
        </nav>

        <button
          type="button"
          onClick={onToggleThemePlay}
          className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          {isThemePlaying ? "Pausar Som" : "Ouvir Estúdio"}
        </button>
      </div>
    </header>
  );
}
