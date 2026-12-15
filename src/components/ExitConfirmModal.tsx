import { useEffect } from "react";
import { BookOpen, LogOut, ShieldAlert } from "lucide-react";

interface ExitConfirmModalProps {
  isOpen: boolean;
  reason?: "root" | "double_back";
  browserExitNotice?: string | null;
  onContinueLearning: () => void;
  onConfirmExit: () => void;
}

export function ExitConfirmModal({
  isOpen,
  reason = "root",
  browserExitNotice = null,
  onContinueLearning,
  onConfirmExit,
}: ExitConfirmModalProps) {
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      try {
        if (event.key === "Escape") {
          event.preventDefault();
          onContinueLearning();
        }
      } catch {
        // ignore key handler error
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onContinueLearning]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-confirm-title"
      aria-describedby="exit-confirm-desc"
      onClick={() => {
        try {
          onContinueLearning();
        } catch {
          // ignore backdrop close error
        }
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
              Konfirmasi Keluar
            </p>
            <h2
              id="exit-confirm-title"
              className="text-lg font-extrabold text-slate-900 leading-snug"
            >
              Anda yakin ingin keluar?
            </h2>
          </div>
        </div>

        <p
          id="exit-confirm-desc"
          className="text-xs sm:text-sm text-slate-600 leading-relaxed"
        >
          {reason === "double_back"
            ? "Anda menekan tombol kembali dengan cepat. Progres belajar, XP, dan streak Anda tetap tersimpan."
            : "Progres belajar, XP, dan streak Anda sudah tersimpan aman. Anda bisa lanjut belajar kapan saja."}
        </p>

        {browserExitNotice && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 leading-relaxed">
            {browserExitNotice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              try {
                onContinueLearning();
              } catch {
                // ignore handler error
              }
            }}
            className="min-h-[48px] w-full px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Lanjut Belajar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              try {
                onConfirmExit();
              } catch {
                // ignore exit handler error
              }
            }}
            className="min-h-[48px] w-full px-4 py-2.5 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-extrabold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
