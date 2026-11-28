import { useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      {compact ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2.5">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Ikon Aplikasi Galaxy"
              className="w-11 h-11 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-sky-700">Aplikasi Galaxy</p>
              <p className="text-xs text-slate-600 truncate">
                Pasang di layar utama untuk akses cepat
              </p>
            </div>
          </div>

          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install Aplikasi</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full py-2.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Install di iPhone / iPad</span>
            </button>
          )}
        </div>
      ) : (
        <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Ikon Aplikasi Galaxy"
              className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900">
                Pasang Aplikasi Galaxy di Perangkatmu
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Buka langsung seperti aplikasi native dengan ikon resmi Galaxy.
              </p>
            </div>
          </div>

          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install Aplikasi</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="px-4 py-2.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Cara Install (iOS)</span>
            </button>
          )}
        </section>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Install di iPhone atau iPad"
        >
          <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Ikon Aplikasi Galaxy"
                  className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Install di iPhone / iPad
                  </h3>
                  <p className="text-xs text-slate-500">Tambahkan Galaxy ke Layar Utama</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan install"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Ketuk tombol{" "}
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    Share <Share className="w-3.5 h-3.5 text-sky-600" />
                  </strong>{" "}
                  di bilah bawah Safari.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong> (Tambahkan ke Layar Utama).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Ketuk <strong>Add</strong> di pojok kanan atas.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
