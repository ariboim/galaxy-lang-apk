import { useMemo, useState } from "react";
import { Check, Search, Volume2, X } from "lucide-react";
import { LANGUAGES } from "../data/languages";
import type { LanguageItem } from "../types";
import { speakNativeText, unlockSpeechAudio } from "../utils/speech";

interface LanguagePickerProps {
  selectedCode: string;
  onSelect: (lang: LanguageItem) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export function LanguagePicker({
  selectedCode,
  onSelect,
  onClose,
  isModal = true,
}: LanguagePickerProps) {
  const [query, setQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("All");

  const regions = useMemo(() => {
    const set = new Set<string>(["All"]);
    LANGUAGES.forEach((l) => set.add(l.region));
    return Array.from(set);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGES.filter((lang) => {
      const matchesRegion = selectedRegion === "All" || lang.region === selectedRegion;
      const matchesQuery =
        !q ||
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q);
      return matchesRegion && matchesQuery;
    });
  }, [query, selectedRegion]);

  const content = (
    <div className="flex flex-col h-full max-h-[85vh]">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Choose Your Language</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {LANGUAGES.length} languages with native AI voice & conversation
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language selector"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="py-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 44 languages (e.g. Japanese, Spanish, Arabic)..."
            className="w-full h-11 pl-10 pr-4 rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {regions.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setSelectedRegion(region)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedRegion === region
                  ? "bg-sky-500 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              }`}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-y-auto flex-1 pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-4">
        {filtered.map((lang) => {
          const isSelected = lang.code === selectedCode;
          return (
            <div
              key={lang.code}
              className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 transition-all ${
                isSelected
                  ? "border-sky-500 bg-sky-50/60"
                  : "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/20"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelect(lang);
                  onClose?.();
                }}
                className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span className="text-3xl leading-none shrink-0" role="img" aria-label={lang.name}>
                  {lang.flag}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 text-sm truncate">{lang.name}</span>
                    {isSelected && <Check className="w-4 h-4 text-sky-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {lang.nativeName} · {lang.region}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  try {
                    unlockSpeechAudio();
                    speakNativeText(lang.greeting, lang.speechLang);
                  } catch {
                    // ignore audio playback error
                  }
                }}
                title={`Listen to ${lang.name} greeting`}
                aria-label={`Listen to ${lang.name} greeting`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-sky-600 hover:bg-sky-100 transition-colors shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full py-10 text-center text-slate-500 text-sm">
            No language matched "{query}". Try another name or region.
          </div>
        )}
      </div>
    </div>
  );

  if (!isModal) {
    return (
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6">
        {content}
      </section>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Language selector"
    >
      <div className="w-full max-w-4xl bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200">
        {content}
      </div>
    </div>
  );
}
