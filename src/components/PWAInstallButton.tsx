import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  variant?: "header" | "banner" | "sidebar";
}

export function PWAInstallButton({ variant = "banner" }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Sembunyikan otomatis jika aplikasi sudah berjalan dari Home Screen (standalone/fullscreen)
  if (isInstalled) {
    return null;
  }

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;

  const handleAddHomeScreen = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === "header" && (
        <button
          type="button"
          onClick={handleAddHomeScreen}
          className="hidden lg:inline-flex h-10 px-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 active:translate-y-0.5 transition-all items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Add to Home Screen</span>
        </button>
      )}

      {variant === "sidebar" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Superlingo - AI Language Tutor"
              className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">Superlingo</p>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                AI Language Tutor · www.superlingo.my.id
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddHomeScreen}
            className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PlusSquare className="w-4 h-4 shrink-0" />
            <span>Add to Home Screen</span>
          </button>
        </div>
      )}

      {variant === "banner" && (
        <section
          aria-label="Add Superlingo to Home Screen"
          className="lg:hidden rounded-3xl border-2 border-sky-300 bg-gradient-to-r from-sky-50 via-white to-sky-50/50 p-3.5 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Superlingo - AI Language Tutor"
              className="w-12 h-12 rounded-2xl border border-sky-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-sm font-extrabold text-slate-900 truncate">Superlingo</h2>
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-slate-600 truncate">
                AI Language Tutor · www.superlingo.my.id
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddHomeScreen}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            <PlusSquare className="w-4 h-4 shrink-0" />
            <span>Add to Home Screen</span>
          </button>
        </section>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Superlingo to Home Screen"
        >
          <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Superlingo - AI Language Tutor"
                  className="w-14 h-14 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Add to Home Screen
                  </h3>
                  <p className="text-xs text-slate-500">Superlingo · AI Language Tutor</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Tutup"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Ketuk ikon{" "}
                    <strong className="inline-flex items-center gap-1 text-slate-900">
                      Bagikan <Share className="w-3.5 h-3.5 text-sky-600" />
                    </strong>{" "}
                    pada bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Gulir dan pilih{" "}
                    <strong className="text-slate-900">Add to Home Screen</strong> (Tambahkan ke
                    Layar Utama).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Ketuk <strong className="text-slate-900">Add</strong> agar ikon{" "}
                    <strong className="text-slate-900">Superlingo</strong> muncul di Home Screen.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Ketuk ikon menu browser{" "}
                    <strong className="inline-flex items-center gap-0.5 text-slate-900">
                      <MoreVertical className="w-3.5 h-3.5 text-sky-600" />
                    </strong>{" "}
                    di pojok kanan atas.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Pilih <strong className="text-slate-900">Add to home screen</strong> atau{" "}
                    <strong className="text-slate-900">Install app</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Konfirmasi <strong className="text-slate-900">Add / Install</strong> untuk
                    membuka <strong className="text-slate-900">Superlingo</strong> langsung dari Home
                    Screen.
                  </span>
                </li>
              </ol>
            )}

            {isInIframe && typeof window !== "undefined" && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka di Tab Penuh</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mengerti</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
