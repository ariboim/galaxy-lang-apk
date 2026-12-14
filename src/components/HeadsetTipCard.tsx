import { useEffect, useState } from "react";
import { Headphones, Loader2, Volume2, X } from "lucide-react";
import type { LanguageItem } from "../types";
import { prefetchNativeAudio, speakNativeText, unlockSpeechAudio } from "../utils/speech";

interface HeadsetTipCardProps {
  language: LanguageItem;
  onDismiss: () => void;
}

export function HeadsetTipCard({ language, onDismiss }: HeadsetTipCardProps) {
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    prefetchNativeAudio([{ text: language.greeting, speechLang: language.speechLang }], 1);
  }, [language.greeting, language.speechLang]);

  const handleTestAudio = () => {
    try {
      unlockSpeechAudio();
      setAudioError(null);
      speakNativeText(
        language.greeting,
        language.speechLang,
        () => setAudioStatus("playing"),
        () => setAudioStatus("idle"),
        {
          onLoading: () => setAudioStatus("loading"),
          onError: (msg) => {
            setAudioError(msg);
            setAudioStatus("idle");
          },
        }
      );
    } catch {
      setAudioStatus("idle");
      setAudioError("Audio pelafalan sedang mengalami kendala.");
    }
  };

  return (
    <section
      aria-label="Saran penggunaan headset"
      className="rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-indigo-50/50 p-4 sm:p-5 shadow-xs"
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shrink-0 border-b-4 border-sky-700">
          <Headphones className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-sky-700">
                Saran Sebelum Mulai Belajar
              </p>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                Gunakan Headset atau Earphone
              </h2>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup kartu saran headset"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Kami rekomendasikan memakai headset selama sesi belajar agar lebih fokus dan lebih jelas menangkap intonasi serta cara pengucapan kata dan kalimat.
          </p>

          {audioError && (
            <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {audioError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleTestAudio}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
                audioStatus === "playing"
                  ? "bg-sky-500 text-white border-sky-600"
                  : audioStatus === "loading"
                    ? "bg-sky-100 text-sky-800 border-sky-300"
                    : "bg-white text-sky-700 border-sky-200 hover:bg-sky-50"
              }`}
            >
              {audioStatus === "loading" ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {audioStatus === "loading"
                  ? "Memuat Suara..."
                  : audioStatus === "playing"
                    ? "Memutar Suara..."
                    : `Tes Suara (${language.name})`}
              </span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold border-b-2 border-sky-700 transition-all cursor-pointer"
            >
              Oke, Siap Belajar
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
