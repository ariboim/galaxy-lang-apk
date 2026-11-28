import { CheckCircle2, Download } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

const APK_DOWNLOAD_URL =
  "https://drive.google.com/file/d/1A4AfJJKVQAVCKudOmop3tx0SG5lA1ibE/view?usp=drivesdk";

interface PWAInstallButtonProps {
  variant?: "header" | "banner" | "sidebar";
}

export function PWAInstallButton({ variant = "banner" }: PWAInstallButtonProps) {
  const { isInstalled } = usePWAInstall();

  // Sembunyikan otomatis jika aplikasi sudah berjalan dalam mode standalone
  if (isInstalled) {
    return null;
  }

  return (
    <>
      {variant === "header" && (
        <a
          href={APK_DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden lg:inline-flex h-10 px-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 active:translate-y-0.5 transition-all items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install Aplikasi</span>
        </a>
      )}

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

          <a
            href={APK_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Install Aplikasi</span>
          </a>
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

          <a
            href={APK_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Install Aplikasi</span>
          </a>
        </section>
      )}
    </>
  );
}
