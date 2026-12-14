import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void | Promise<void>;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  retrying: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: "",
    retrying: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || "Terjadi kendala tak terduga.",
      retrying: false,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Application ErrorBoundary caught error:", error, errorInfo);
  }

  private handleReset = () => {
    if (this.state.retrying) return;
    this.setState({ retrying: true });
    window.setTimeout(() => {
      try {
        void this.props.onReset?.();
      } catch (err) {
        console.warn("ErrorBoundary onReset warning:", err);
      }
      this.setState({ hasError: false, errorMessage: "", retrying: false });
    }, 180);
  };

  public render() {
    if (this.state.hasError) {
      let displayText = "Terjadi kendala saat memuat data akun Anda. Silakan muat ulang bagian ini.";
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
        if (parsed?.error) {
          displayText = parsed.error.includes("Missing or insufficient permissions")
            ? "Akses database membutuhkan verifikasi akun yang valid. Silakan verifikasi email atau login ulang."
            : parsed.error;
        }
      } catch {
        // use fallback message
      }

      return (
        <div className="rounded-3xl border border-rose-200 bg-white p-6 space-y-4 text-center max-w-lg mx-auto my-6">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900">Ups, Terjadi Kendala</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{displayText}</p>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            disabled={this.state.retrying}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
          >
            <RotateCcw className={`w-4 h-4 ${this.state.retrying ? "animate-spin" : ""}`} />
            <span>{this.state.retrying ? "Memuat ulang..." : "Coba Lagi"}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
