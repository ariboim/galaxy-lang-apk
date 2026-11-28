import { useState } from "react";
import { CheckCircle2, Download, ExternalLink, Info, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

const APK_DOWNLOAD_URL = ""; // Isi dengan URL file APK jika ada

interface PWAInstallButtonProps {
  variant?: "header" | "banner" | "sidebar";
}

export function PWAInstallButton({ variant = "banner" }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showFloatingModal, setShowFloatingModal] = useState(false);

  // Sembunyikan otomatis jika aplikasi sudah terinstal atau berjalan dalam mode standalone
  if (isInstalled) {
    return null;
  }

  const apkUrl = APK_DOWNLOAD_URL.trim();
  const isApkFallback = !isInstallable && apkUrl.length > 0;
  const isInIframe = typeof window !== "undefined" && window.self !== window.top;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowFloatingModal(true);
  };

  return (
    <>
      {variant === "header" &&
        (isApkFallback ? (
          <a
            href={apkUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex h-10 px-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold border-b-2 border-emerald-800 active:translate-y-0.5 transition-all items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download APK Direct</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={handleInstallClick}
            className="hidden lg:inline-flex h-10 px-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 active:translate-y-0.5 transition-all items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Install Aplikasi</span>
          </button>
        ))}

      {variant === "sidebar" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Galaxy - AI Language Tutor Partner"
              className="w-12 h-12 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">Galaxy</p>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                AI language tutor partner
              </p>
            </div>
          </div>

          {isApkFallback ? (
            <a
              href={apkUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold border-b-4 border-emerald-800 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Download APK Direct</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install Aplikasi</span>
            </button>
          )}
        </div>
      )}

      {variant === "banner" && (
        <section
          aria-label="Install Aplikasi Galaxy"
          className="lg:hidden rounded-3xl border-2 border-sky-300 bg-gradient-to-r from-sky-50 via-white to-sky-50/50 p-3.5 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Galaxy - AI Language Tutor Partner"
              className="w-12 h-12 rounded-2xl border border-sky-200 object-contain bg-white p-0.5 shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-sm font-extrabold text-slate-900 truncate">Galaxy</h2>
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-slate-600 truncate">
                AI language tutor partner
              </p>
            </div>
          </div>

          {isApkFallback ? (
            <a
              href={apkUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold border-b-4 border-emerald-800 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Download APK Direct</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install Aplikasi</span>
            </button>
          )}
        </section>
      )}

      {showFloatingModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Aplikasi Galaxy"
        >
          <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Galaxy - AI Language Tutor Partner"
                  className="w-14 h-14 rounded-2xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Install Aplikasi Galaxy
                  </h3>
                  <p className="text-xs text-slate-500">AI language tutor partner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFloatingModal(false)}
                aria-label="Tutup"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                Aplikasi ini siap di-install secara penuh setelah di-deploy ke domain HTTPS / Cloudflare Pages.
              </p>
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
                    pada bilah bawah perangkatmu.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Pilih opsi <strong>Install Aplikasi</strong> /{" "}
                    <strong>Tambahkan ke Layar Utama</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Ketuk <strong>Tambah</strong> agar ikon <strong>Galaxy</strong> terpasang dan terbuka layar penuh.
                  </span>
                </li>
              </ol>
            ) : (
              isInIframe &&
              typeof window !== "undefined" && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka di Tab Penuh</span>
                </a>
              )
            )}

            <button
              type="button"
              onClick={() => setShowFloatingModal(false)}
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
