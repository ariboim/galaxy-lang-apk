import { useEffect, useState } from "react";
import { Delete, Keyboard, Space, X } from "lucide-react";
import {
  appendHangulKey,
  backspaceHangulText,
  type VirtualKeyboardConfig,
} from "../data/virtualKeyboards";

interface TutorVirtualKeyboardProps {
  languageName: string;
  config: VirtualKeyboardConfig;
  isOpen: boolean;
  disabled?: boolean;
  onToggleOpen: () => void;
  onInsertKey: (key: string) => void;
  onInsertSpace: () => void;
  onBackspace: () => void;
}

export function TutorVirtualKeyboard({
  languageName,
  config,
  isOpen,
  disabled = false,
  onToggleOpen,
  onInsertKey,
  onInsertSpace,
  onBackspace,
}: TutorVirtualKeyboardProps) {
  const [activeTabId, setActiveTabId] = useState<string>(
    () => config.tabs[0]?.id || ""
  );

  useEffect(() => {
    setActiveTabId(config.tabs[0]?.id || "");
  }, [config.languageCode, config.tabs]);

  const activeTab =
    config.tabs.find((t) => t.id === activeTabId) || config.tabs[0];

  if (!isOpen) {
    return (
      <div className="px-3 sm:px-4 pt-2 pb-1 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
        <p className="text-[11px] sm:text-xs text-slate-500 truncate min-w-0">
          {config.helperText}
        </p>
        <button
          type="button"
          disabled={disabled}
          onClick={onToggleOpen}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 text-sky-700 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5 shrink-0" />
          <span>Keyboard {languageName}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-3 sm:px-4 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-700 shrink-0">
            <Keyboard className="w-3.5 h-3.5 shrink-0" />
            <span>{config.scriptLabel}</span>
          </span>
          {config.tabs.length > 1 && (
            <div className="flex items-center gap-1">
              {config.tabs.map((tab) => {
                const active = tab.id === activeTab?.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-sky-500 text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Sembunyikan keyboard virtual"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 shrink-0 cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>Tutup</span>
        </button>
      </div>

      <div
        dir={config.dir}
        className="max-h-36 overflow-y-auto overscroll-contain flex flex-wrap gap-1.5 pr-0.5"
      >
        {(activeTab?.keys || []).map((keyChar, idx) => (
          <button
            key={`${activeTab?.id}-${idx}-${keyChar}`}
            type="button"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertKey(keyChar)}
            className="min-w-[34px] h-9 px-2 rounded-xl bg-white border border-slate-200 border-b-2 hover:bg-sky-50 hover:border-sky-300 active:translate-y-0.5 text-sm font-bold text-slate-800 flex items-center justify-center disabled:opacity-50 transition-all cursor-pointer select-none"
          >
            {keyChar}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onInsertSpace}
          className="flex-1 sm:flex-none sm:min-w-[140px] h-8 px-3 rounded-xl bg-white border border-slate-200 border-b-2 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Space className="w-3.5 h-3.5" />
          <span>Spasi</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onBackspace}
          className="h-8 px-3 rounded-xl bg-white border border-slate-200 border-b-2 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Delete className="w-3.5 h-3.5" />
          <span>Hapus</span>
        </button>
      </div>
    </div>
  );
}

export function applyVirtualKeyInsertion(params: {
  currentText: string;
  key: string;
  isHangulComposer?: boolean;
  selectionStart?: number | null;
  selectionEnd?: number | null;
}): { nextText: string; nextCursorPos: number } {
  const { currentText, key, isHangulComposer, selectionStart, selectionEnd } =
    params;

  if (isHangulComposer) {
    const nextText = appendHangulKey(currentText, key);
    return { nextText, nextCursorPos: nextText.length };
  }

  const start =
    typeof selectionStart === "number" && selectionStart >= 0
      ? selectionStart
      : currentText.length;
  const end =
    typeof selectionEnd === "number" && selectionEnd >= start
      ? selectionEnd
      : start;
  const nextText =
    currentText.slice(0, start) + key + currentText.slice(end);
  return { nextText, nextCursorPos: start + key.length };
}

export function applyVirtualBackspace(params: {
  currentText: string;
  isHangulComposer?: boolean;
  selectionStart?: number | null;
  selectionEnd?: number | null;
}): { nextText: string; nextCursorPos: number } {
  const { currentText, isHangulComposer, selectionStart, selectionEnd } = params;
  if (!currentText) return { nextText: "", nextCursorPos: 0 };

  if (isHangulComposer) {
    const nextText = backspaceHangulText(currentText);
    return { nextText, nextCursorPos: nextText.length };
  }

  const start =
    typeof selectionStart === "number" && selectionStart >= 0
      ? selectionStart
      : currentText.length;
  const end =
    typeof selectionEnd === "number" && selectionEnd >= start
      ? selectionEnd
      : start;

  if (end > start) {
    const nextText = currentText.slice(0, start) + currentText.slice(end);
    return { nextText, nextCursorPos: start };
  }
  if (start === 0) {
    return { nextText: currentText, nextCursorPos: 0 };
  }
  const chars = Array.from(currentText.slice(0, start));
  chars.pop();
  const left = chars.join("");
  const nextText = left + currentText.slice(end);
  return { nextText, nextCursorPos: left.length };
}
