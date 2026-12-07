import { useState } from "react";
import {
  CheckCircle2,
  Download,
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

function getSafeIsInIframe(): boolean {
  try {
    return typeof window !== "undefined" && window.self !== window.top;
  } catch {
    return true;
  }
}

function getSafeCurrentHref(): string | null {
  try {
    if (typeof window === "undefined") return null;
    const href = window.location?.href;
    return typeof href === "string" && href.startsWith("http") ? href : null;
  } catch {
    return null;
  }
}

export function PWAInstallButton({ variant = "banner" }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install, dismissHeaderPrompt } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showIosGuideModal, setShowIosGuideModal] = useState(false);

  // Sembunyikan otomatis jika aplikasi sudah berjalan dalam mode terinstal (standalone/fullscreen)
  if (isInstalled) {
    return null;
  }

  const isInIframe = getSafeIsInIframe();
  const currentHref = isInIframe ? getSafeCurrentHref() : null;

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

  const handleOpenIosGuide = () => {
    try {
      setShowIosGuideModal(true);
    } catch {
      // Safe guard for restricted environments
    }
  };

  const handleCloseIosGuide = () => {
    try {
      setShowIosGuideModal(false);
    } catch {
      // Safe guard
    }
  };

  return (
    <>
      {variant === "header" && (
        <button
          type="button"
          onClick={handleInstallClick}
          className="hidden lg:inline-flex h-10 px-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 active:translate-y-0.5 transition-all items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install Aplikasi</span>
        </button>
      )}

      {variant === "sidebar" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2.5">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Superlingo - AI Language Tutor"
              className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">Superlingo</p>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                AI Language Tutor · superlingo.my.id
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleInstallClick}
            className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Install Aplikasi</span>
          </button>

          <button
            type="button"
            onClick={handleOpenIosGuide}
            className="w-full py-2 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 text-slate-700 hover:text-sky-700 text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Install for iPhone</span>
          </button>
        </div>
      )}

      {variant === "banner" && (
        <section
          aria-label="Install Aplikasi Superlingo"
          className="lg:hidden w-full min-w-0 max-w-full rounded-2xl sm:rounded-3xl border-2 border-sky-300 bg-gradient-to-r from-sky-50 via-white to-sky-50/50 p-3 sm:p-3.5 flex flex-col gap-2.5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2.5 sm:gap-3 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <img
                src="/pwa-192x192.png"
                alt="Superlingo - AI Language Tutor"
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border border-sky-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">Superlingo</h2>
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                </div>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  AI Language Tutor · superlingo.my.id
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-2 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-[11px] sm:text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Install Aplikasi</span>
            </button>
          </div>

          <div className="pt-2 border-t border-sky-200/70 flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-medium text-slate-600 truncate">
              Pakai iPhone / iPad (Safari)?
            </span>
            <button
              type="button"
              onClick={handleOpenIosGuide}
              className="min-h-[34px] px-3 py-1.5 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-sky-700 text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Install for iPhone</span>
            </button>
          </div>
        </section>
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
                  alt="Superlingo - AI Language Tutor"
                  className="w-14 h-14 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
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

            {currentHref && (
              <a
                href={currentHref}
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

      {showIosGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Install for iPhone (Safari)"
          onClick={handleCloseIosGuide}
        >
          <div
            className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Superlingo - AI Language Tutor"
                  className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900">
                    Install for iPhone
                  </h3>
                  <p className="text-xs text-slate-500">
                    Panduan Safari iOS · superlingo.my.id
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseIosGuide}
                aria-label="Tutup panduan install iPhone"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3.5">
              <ol className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-extrabold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Ketuk ikon{" "}
                    <strong className="inline-flex items-center gap-1 text-slate-900">
                      Bagikan / Share <Share className="w-3.5 h-3.5 text-sky-600" />
                    </strong>{" "}
                    (kotak dengan panah ke atas di browser Safari).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-extrabold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <span>
                    Pilih{" "}
                    <strong className="inline-flex items-center gap-1 text-slate-900">
                      &ldquo;Tambah ke Layar Utama&rdquo; / &ldquo;Add to Home Screen&rdquo;
                      <PlusSquare className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-extrabold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <span>
                    Ketuk <strong className="text-slate-900">&ldquo;Tambah&rdquo; / &ldquo;Add&rdquo;</strong>{" "}
                    di pojok kanan atas untuk memasang Superlingo di Layar Utama iPhone Anda.
                  </span>
                </li>
              </ol>
            </div>

            {currentHref && (
              <a
                href={currentHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka di Tab Safari Penuh</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCloseIosGuide}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mengerti &amp; Tutup</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
