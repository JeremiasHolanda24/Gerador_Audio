import { Component, ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Ocorreu um erro inesperado no estúdio.",
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Studio ErrorBoundary:", error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-white/10 bg-[#0E131E] p-6 space-y-4">
            <h1 className="font-display text-xl font-semibold text-amber-400">
              Algo interrompeu o estúdio
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Não se preocupe — suas músicas e configurações continuam salvas.
              Recarregue a página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors"
            >
              Recarregar Estúdio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
