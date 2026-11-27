import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type { DemoModeState } from "../types";

interface DemoControlsProps {
  currentState: DemoModeState;
  onSelectState: (state: DemoModeState) => void;
  onOpenPaywall: () => void;
}

const DEMO_OPTIONS: { id: DemoModeState; label: string }[] = [
  { id: "trial_available", label: "Trial Available" },
  { id: "trial_expired", label: "Trial Expired (Paywall)" },
  { id: "active_pass", label: "Active 30-Day Pass" },
];

export function DemoControls({
  currentState,
  onSelectState,
  onOpenPaywall,
}: DemoControlsProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-[70px] right-3 lg:bottom-4 lg:right-4 z-40">
      <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors w-full cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <span>Demo Controls</span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400 ml-1" />
          )}
        </button>

        {expanded && (
          <div className="p-2 pt-1 border-t border-slate-100 space-y-1 min-w-[200px]">
            {DEMO_OPTIONS.map((opt) => {
              const active = currentState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelectState(opt.id);
                    if (opt.id === "trial_expired") {
                      onOpenPaywall();
                    }
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-500 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
