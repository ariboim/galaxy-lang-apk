import { BellRing, Clock, Play, X } from "lucide-react";
import type { LanguageItem } from "../types";

interface StudyReminderBannerProps {
  language: LanguageItem;
  scheduledTime: string;
  onStartNow: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export function StudyReminderBanner({
  language,
  scheduledTime,
  onStartNow,
  onSnooze,
  onDismiss,
}: StudyReminderBannerProps) {
  return (
    <section
      role="alert"
      aria-label="Alarm Pengingat Belajar"
      className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-sky-50 p-4 sm:p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
              Alarm Disiplin Belajar · {scheduledTime}
            </p>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
              Waktunya belajar {language.flag} {language.name}!
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Luangkan beberapa menit hari ini supaya streak harianmu tidak putus.
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={onStartNow}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold border-b-2 border-sky-700 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Mulai Belajar Sekarang</span>
              </button>
              <button
                type="button"
                onClick={onSnooze}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Tunda 10 Menit</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pengingat"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white hover:text-slate-700 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
