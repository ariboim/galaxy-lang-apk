import { useState } from "react";
import { Download, ExternalLink, MoreVertical, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

export function HeaderInstallPopup() {
  const {
    isInstallable,
    isInstalled,
    isPreviouslyInstalled,
    isHeaderDismissed,
    isIOS,
    install,
    dismissHeaderPrompt,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  const shouldShowBanner = !isInstalled && !isPreviouslyInstalled && !isHeaderDismissed;

  if (!shouldShowBanner && !showGuideModal) {
    return null;
  }

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;

  const handleInstallClick = async () => {
    dismissHeaderPrompt();
    if (isInstallable) {
      try {
        await install();
        return;
      } catch {
        // Fallback to manual install guide if native prompt fails
      }
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {shouldShowBanner && (
        <div
          role="region"
          aria-label="Install Aplikasi Superlingo"
          className="w-full max-w-full overflow-x-clip border-t border-sky-100 bg-gradient-to-r from-sky-50/95 via-white to-sky-50/95"
        >
          <div className="w-full max-w-6xl xl:max-w-7xl mx-auto px-2.5 sm:px-6 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src="/pwa-192x192.png"
                alt="Superlingo - AI Language Tutor"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-sky-200 bg-white object-contain p-0.5 shrink-0 shadow-xs"
              />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                  Install Aplikasi Superlingo
                </p>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  superlingo.my.id · Akses cepat dari HP &amp; Laptop
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <button
                type="button"
                onClick={handleInstallClick}
                className="min-h-[34px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Install</span>
              </button>

              <button
                type="button"
                onClick={dismissHeaderPrompt}
                className="min-h-[34px] px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                Nanti saja
              </button>

              <button
                type="button"
                onClick={dismissHeaderPrompt}
                aria-label="Tutup banner install aplikasi"
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Install Superlingo"
        >
          <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Superlingo"
                  className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Install Superlingo
                  </h3>
                  <p className="text-xs text-slate-500">superlingo.my.id · HP &amp; Laptop</p>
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
                    pada bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Pilih <strong className="text-slate-900">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Ketuk <strong className="text-slate-900">Add</strong> untuk memasang{" "}
                    <strong className="text-slate-900">Superlingo</strong>.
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
                    Buka menu browser{" "}
                    <strong className="inline-flex items-center gap-0.5 text-slate-900">
                      <MoreVertical className="w-3.5 h-3.5 text-sky-600" />
                    </strong>{" "}
                    atau ikon Install di bilah alamat browser.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Pilih <strong className="text-slate-900">Install App</strong> /{" "}
                    <strong className="text-slate-900">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Konfirmasi <strong className="text-slate-900">Install</strong> agar{" "}
                    <strong className="text-slate-900">Superlingo</strong> langsung terpasang di
                    perangkat Anda.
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
