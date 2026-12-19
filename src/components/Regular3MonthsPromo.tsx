import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";

/**
 * Link pembayaran Mayar resmi untuk paket promo Regular 3 Bulan (Rp100.000).
 */
export const REGULAR_3M_MAYAR_URL =
  "https://indo-digital.myr.id/plink/promo-3-bulan-superlingo";

export const REGULAR_3M_PROMO_STORAGE_KEY = "superlingo_promo_regular_3m_v1";
export const REGULAR_3M_AUTO_CLOSE_MS = 5000;
export const REGULAR_3M_BANNER_IMAGE = "/assets/aistudio/IMG_17976453748285292_e6b1a467.jpg";
export const REGULAR_3M_WHATSAPP_NUMBER = "6289673686625";

const FADE_DURATION_MS = 280;

export const REGULAR_3M_BENEFITS = [
  "Unlimited AI Tutor",
  "Superlingo Club",
  "Akses ke 40+ Bahasa",
] as const;

export function isValidRegular3mMayarUrl(url: string = REGULAR_3M_MAYAR_URL): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("[") || trimmed.includes("]")) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildRegular3mMayarCheckoutUrl(customer?: {
  email?: string;
  name?: string;
}): string | null {
  if (!isValidRegular3mMayarUrl(REGULAR_3M_MAYAR_URL)) {
    return null;
  }
  try {
    const url = new URL(REGULAR_3M_MAYAR_URL.trim());
    const cleanEmail = customer?.email?.trim();
    const cleanName = customer?.name?.trim();
    if (cleanEmail) {
      url.searchParams.set("email", cleanEmail);
    }
    if (cleanName) {
      url.searchParams.set("name", cleanName.slice(0, 100));
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function buildRegular3mWhatsAppUrl(params?: {
  email?: string;
  name?: string;
}): string {
  const emailValue = params?.email?.trim() || "[isi email yang terdaftar]";
  const nameValue = params?.name?.trim() || "[isi nama]";
  const message = [
    "Halo Admin Superlingo, saya sudah melakukan transfer untuk paket berikut:",
    "• Paket: Regular 3 Bulan (Rp100.000 / ~Rp34.000 per bulan)",
    "• Benefit: Unlimited AI Tutor, Superlingo Club, Akses ke 40+ Bahasa",
    `• Email Akun Superlingo: ${emailValue}`,
    `• Nama Lengkap: ${nameValue}`,
    "• Kode Afiliasi / Mitra (jika ada): [isi kode atau kosongkan]",
    "• Bukti Transfer Mayar: [lampirkan screenshot / ID transaksi]",
    "Mohon dibantu aktivasi akun saya ya Min. Terima kasih!",
  ].join("\n");

  return `https://wa.me/${REGULAR_3M_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function hasRegular3mPromoBeenSeen(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return Boolean(window.localStorage.getItem(REGULAR_3M_PROMO_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function markRegular3mPromoSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REGULAR_3M_PROMO_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

interface Regular3MonthsPromoBannerProps {
  isOpen: boolean;
  onClose: () => void;
  onTakePromo: () => void;
}

export function Regular3MonthsPromoBanner({
  isOpen,
  onClose,
  onTakePromo,
}: Regular3MonthsPromoBannerProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [countdownStarted, setCountdownStarted] = useState(false);

  const closingRef = useRef(false);
  const autoCloseTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clearTimers = useCallback(() => {
    if (autoCloseTimerRef.current !== null) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  }, []);

  const beginDismiss = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearTimers();
    markRegular3mPromoSeen();
    setVisible(false);
    unmountTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      onCloseRef.current();
    }, FADE_DURATION_MS);
  }, [clearTimers]);

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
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
      beginDismiss();
    }, REGULAR_3M_AUTO_CLOSE_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        beginDismiss();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.removeEventListener("keydown", handleKeyDown);
      clearTimers();
    };
  }, [beginDismiss, clearTimers, isOpen]);

  if (!rendered) return null;

  const handleBannerClick = () => {
    clearTimers();
    markRegular3mPromoSeen();
    setVisible(false);
    setRendered(false);
    onTakePromo();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Promo Spesial Paket Regular 3 Bulan Superlingo"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs transition-opacity duration-[280ms] ease-out ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleBannerClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleBannerClick();
          }
        }}
        className={`relative w-full max-w-[380px] sm:max-w-[420px] rounded-3xl overflow-hidden shadow-2xl border-2 border-amber-300/90 bg-sky-900 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 transition-all duration-[280ms] ease-out ${
          visible
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-2"
        }`}
      >
        {/* Framing wrapper clips side letterbox bars from 1:1 source artwork */}
        <div className="relative w-full aspect-[3/4] max-h-[82vh] overflow-hidden bg-sky-800">
          <img
            src={REGULAR_3M_BANNER_IMAGE}
            alt="Promo Spesial Paket Regular 3 Bulan Superlingo hanya Rp100.000 — Ambil Promonya Sekarang"
            className="w-full h-full object-cover object-center scale-[1.03] pointer-events-none"
          />

          {/* Interactive Close Button aligned over top-right corner */}
          <button
            type="button"
            aria-label="Tutup banner promo"
            onClick={(e) => {
              e.stopPropagation();
              beginDismiss();
            }}
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-800 shadow-lg border border-slate-200/80 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Accessible CTA button overlay matching artwork bottom button */}
          <button
            type="button"
            aria-label="Ambil Promonya Sekarang — Lihat detail Paket Regular 3 Bulan Rp100.000"
            onClick={(e) => {
              e.stopPropagation();
              handleBannerClick();
            }}
            className="absolute bottom-[5%] left-[12%] right-[12%] h-[11%] z-10 rounded-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
          >
            <span className="sr-only">AMBIL PROMONYA SEKARANG</span>
          </button>
        </div>

        {/* 5-second auto-dismiss progress bar */}
        <div aria-hidden="true" className="h-1 w-full bg-slate-900/35 overflow-hidden">
          <div
            style={{
              transitionProperty: "width",
              transitionDuration: `${REGULAR_3M_AUTO_CLOSE_MS}ms`,
              transitionTimingFunction: "linear",
            }}
            className={`h-full bg-amber-400 ${countdownStarted ? "w-0" : "w-full"}`}
          />
        </div>
      </div>
    </div>
  );
}

interface Regular3MonthsBenefitModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  userName?: string;
}

export function Regular3MonthsBenefitModal({
  isOpen,
  onClose,
  userEmail,
  userName,
}: Regular3MonthsBenefitModalProps) {
  const [showLinkPendingNote, setShowLinkPendingNote] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowLinkPendingNote(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mayarUrl = buildRegular3mMayarCheckoutUrl({
    email: userEmail,
    name: userName,
  });
  const whatsappUrl = buildRegular3mWhatsAppUrl({
    email: userEmail,
    name: userName,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="regular-3m-benefit-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-amber-200 p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              Hemat / Promo
            </span>
            <h2
              id="regular-3m-benefit-title"
              className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight"
            >
              Regular 3 Bulan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu detail paket Regular 3 Bulan"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-sky-700">Total Harga Promo 3 Bulan</p>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              Rp100.000
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">~Rp34.000/bulan</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-extrabold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg">
              90 Hari
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Akses Penuh</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Benefit yang Didapatkan
          </p>
          <ul className="space-y-2.5">
            {REGULAR_3M_BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/80 text-sm font-bold text-slate-800"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5 pt-1">
          {mayarUrl ? (
            <a
              href={mayarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              <span>Bayar via Mayar</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowLinkPendingNote(true)}
                className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Bayar via Mayar</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </button>
              {showLinkPendingNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Link pembayaran Mayar untuk paket Regular 3 Bulan sedang disiapkan. Silakan klik tombol WhatsApp Admin di bawah untuk pembayaran &amp; aktivasi manual.
                  </span>
                </div>
              )}
            </div>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-sm border-b-4 border-emerald-800 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Konfirmasi Transfer ke Admin</span>
          </a>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Setelah transfer selesai, klik tombol konfirmasi di atas untuk aktivasi akun oleh Admin (09.00–21.00 WIB).
          </p>
        </div>
      </div>
    </div>
  );
}
