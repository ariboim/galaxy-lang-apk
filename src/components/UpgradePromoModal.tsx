import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

export const UPGRADE_BANNER_CLOSED_KEY = "superlingo_upgrade_banner_closed";
export const UPGRADE_BANNER_TRIAL_CLOSED_KEY =
  "superlingo_upgrade_banner_trial_closed";
export const VISITOR_SEEN_KEY = "superlingo_visited_before";
export const UPGRADE_BANNER_AUTO_CLOSE_MS = 15000;
const FADE_DURATION_MS = 400;

export type UpgradeBannerReason = "new_visitor" | "trial_exhausted";

function readSessionOrCookieFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.sessionStorage.getItem(key) === "true") {
      return true;
    }
  } catch {
    // ignore sessionStorage restrictions
  }
  try {
    if (
      typeof document !== "undefined" &&
      document.cookie
        .split(";")
        .some((c) => c.trim() === `${key}=true`)
    ) {
      return true;
    }
  } catch {
    // ignore cookie errors
  }
  return false;
}

function writeSessionAndCookieFlag(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, "true");
  } catch {
    // ignore sessionStorage errors
  }
  try {
    if (typeof document !== "undefined") {
      // Session-only cookie (no Max-Age / Expires): persists across refreshes & page transitions within the same browser session
      document.cookie = `${key}=true; path=/; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

export function isUpgradeBannerClosedInSession(
  reason: UpgradeBannerReason = "new_visitor"
): boolean {
  if (reason === "trial_exhausted") {
    return readSessionOrCookieFlag(UPGRADE_BANNER_TRIAL_CLOSED_KEY);
  }
  return readSessionOrCookieFlag(UPGRADE_BANNER_CLOSED_KEY);
}

export function markUpgradeBannerClosedInSession(
  reason: UpgradeBannerReason = "new_visitor"
): void {
  writeSessionAndCookieFlag(UPGRADE_BANNER_CLOSED_KEY);
  if (reason === "trial_exhausted") {
    writeSessionAndCookieFlag(UPGRADE_BANNER_TRIAL_CLOSED_KEY);
  }
}

export function consumeNewVisitorTrigger(): boolean {
  if (typeof window === "undefined") return false;
  if (isUpgradeBannerClosedInSession("new_visitor")) return false;
  try {
    const alreadyVisited = window.localStorage.getItem(VISITOR_SEEN_KEY);
    if (alreadyVisited) {
      return false;
    }
    window.localStorage.setItem(VISITOR_SEEN_KEY, "1");
    return true;
  } catch {
    // If localStorage is blocked, rely on session flag so it still triggers once per session
    return true;
  }
}

interface UpgradePromoModalProps {
  isOpen: boolean;
  reason: UpgradeBannerReason;
  onClose: () => void;
  onUpgradeClick: () => void;
}

export function UpgradePromoModal({
  isOpen,
  reason,
  onClose,
  onUpgradeClick,
}: UpgradePromoModalProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [countdownStarted, setCountdownStarted] = useState(false);

  const closingRef = useRef(false);
  const autoCloseTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const reasonRef = useRef(reason);
  reasonRef.current = reason;

  const clearAllTimers = useCallback(() => {
    if (autoCloseTimerRef.current !== null) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  }, []);

  const beginClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearAllTimers();
    markUpgradeBannerClosedInSession(reasonRef.current);
    setVisible(false);

    unmountTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      onCloseRef.current();
    }, FADE_DURATION_MS);
  }, [clearAllTimers]);

  useEffect(() => {
    if (!isOpen) {
      clearAllTimers();
      setVisible(false);
      setCountdownStarted(false);
      setRendered(false);
      closingRef.current = false;
      return;
    }

    closingRef.current = false;
    setRendered(true);
    setVisible(false);
    setCountdownStarted(false);

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setVisible(true);
        setCountdownStarted(true);
      });
    });

    autoCloseTimerRef.current = window.setTimeout(() => {
      beginClose();
    }, UPGRADE_BANNER_AUTO_CLOSE_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        beginClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.removeEventListener("keydown", handleKeyDown);
      clearAllTimers();
    };
  }, [beginClose, clearAllTimers, isOpen, reason]);

  if (!rendered) return null;

  const handleBannerAction = () => {
    clearAllTimers();
    markUpgradeBannerClosedInSession(reasonRef.current);
    setVisible(false);
    setRendered(false);
    onUpgradeClick();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Promosi Upgrade Akun Superlingo"
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-sm transition-opacity duration-[400ms] ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleBannerAction}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleBannerAction();
          }
        }}
        className={`relative w-full max-w-[440px] sm:max-w-[660px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border-2 border-amber-300/80 bg-slate-950 text-white cursor-pointer select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 transition-all duration-[400ms] ease-out ${
          visible
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-2"
        }`}
      >
        {/* Background Visual */}
        <img
          src="/assets/aistudio/1796302689553_5c38e666.jpg"
          alt="Lima sahabat tersenyum memegang tablet ajakan upgrade Superlingo"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />

        {/* Semi-Transparent Readability Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/55 to-slate-950/90 pointer-events-none"
        />

        {/* High-Contrast Manual Close Button ('X') */}
        <button
          type="button"
          aria-label="Tutup banner promosi"
          onClick={(e) => {
            e.stopPropagation();
            beginClose();
          }}
          className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-slate-950/85 hover:bg-slate-900 text-white border border-white/50 shadow-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Overlay Promo Content */}
        <div className="relative z-10 px-4 pt-12 pb-5 sm:px-8 sm:pt-9 sm:pb-6 flex flex-col items-center text-center gap-3 sm:gap-4">
          {reason === "trial_exhausted" && (
            <p className="text-xs sm:text-sm font-bold text-amber-200 tracking-wide">
              Waktu Free Trial 10 Menit Anda Telah Habis
            </p>
          )}

          <div className="bg-slate-950/80 border border-white/15 rounded-xl px-4 py-2 sm:px-6 sm:py-2.5 shadow-md max-w-xl">
            <h2 className="font-display text-lg sm:text-2xl md:text-[26px] font-extrabold tracking-tight text-white leading-snug text-balance">
              NGOBROL NGALOR NGIDUL TANPA BATAS!
            </h2>
          </div>

          <div className="w-full max-w-md rounded-2xl bg-slate-950/80 backdrop-blur-md border border-cyan-300/45 px-4 py-3.5 sm:px-6 sm:py-4 space-y-2.5 shadow-xl">
            <p className="font-display text-sm sm:text-base font-extrabold tracking-wide text-amber-300">
              NGOBROL NGALOR
            </p>

            <ul className="space-y-1.5 text-left text-xs sm:text-sm font-semibold text-white/95 max-w-xs mx-auto">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Bebas Curhat &amp; Ngomong Santai</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Praktik Lancar Bahasa Asing</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Topik Obrolan Tanpa Henti</span>
              </li>
            </ul>

            <p className="text-xs sm:text-sm font-bold text-amber-200 pt-0.5">
              Jangan Lewatkan Kesempatan Ini!
            </p>

            <div className="w-full py-2.5 sm:py-3 px-4 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm md:text-base tracking-wide shadow-lg border-b-4 border-amber-600">
              UPGRADE AKUNMU SEKARANG!
            </div>

            <p className="text-[11px] sm:text-xs text-slate-300 font-medium">
              Penawaran Terbatas · Ketuk di mana saja untuk Upgrade
            </p>
          </div>
        </div>

        {/* Smooth 15-second Auto-Close Progress Indicator */}
        <div
          aria-hidden="true"
          className="relative z-10 h-1 w-full bg-white/15 overflow-hidden"
        >
          <div
            style={{
              transitionProperty: "width",
              transitionDuration: `${UPGRADE_BANNER_AUTO_CLOSE_MS}ms`,
              transitionTimingFunction: "linear",
            }}
            className={`h-full bg-amber-400 ${countdownStarted ? "w-0" : "w-full"}`}
          />
        </div>
      </div>
    </div>
  );
}
