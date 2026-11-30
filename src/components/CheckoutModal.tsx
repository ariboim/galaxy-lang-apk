import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, ExternalLink, Lock, ShieldCheck, X } from "lucide-react";
import { buildApiUrl } from "../lib/api";
import type { GalaxyPass, LanguageItem, SubscriptionPlanId } from "../types";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageItem;
  activePass: GalaxyPass | null;
  hasActivePass: boolean;
  onActivatePass: (pass: GalaxyPass) => void;
}

// Isi URL link pembayaran Mayar untuk masing-masing paket berlangganan:
export const MAYAR_PAYMENT_LINKS: Record<SubscriptionPlanId, string> = {
  "30_days": "", // Berlangganan 30 hari : Rp 150.000
  "90_days": "", // Berlangganan 3 bulan (90 hari) : Rp 350.000
  "180_days": "", // Berlangganan 6 bulan (180 hari) : Rp 600.000
  "365_days": "", // Berlangganan 1 tahun (365 hari) : Rp 1.500.000
};

interface SubscriptionPlan {
  id: SubscriptionPlanId;
  label: string;
  shortLabel: string;
  durationDays: number;
  priceIdr: number;
  priceLabel: string;
  detail: string;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "30_days",
    label: "Berlangganan 30 Hari",
    shortLabel: "30 Hari",
    durationDays: 30,
    priceIdr: 150000,
    priceLabel: "Rp 150.000",
    detail: "Akses penuh 30 hari",
  },
  {
    id: "90_days",
    label: "Berlangganan 3 Bulan (90 Hari)",
    shortLabel: "3 Bulan",
    durationDays: 90,
    priceIdr: 350000,
    priceLabel: "Rp 350.000",
    detail: "Lebih hemat · Akses penuh 90 hari",
  },
  {
    id: "180_days",
    label: "Berlangganan 6 Bulan (180 Hari)",
    shortLabel: "6 Bulan",
    durationDays: 180,
    priceIdr: 600000,
    priceLabel: "Rp 600.000",
    detail: "Paket favorit · Akses penuh 180 hari",
  },
  {
    id: "365_days",
    label: "Berlangganan 1 Tahun (365 Hari)",
    shortLabel: "1 Tahun",
    durationDays: 365,
    priceIdr: 1500000,
    priceLabel: "Rp 1.500.000",
    detail: "Akses tahunan · Penuh 365 hari",
  },
];

export function formatCountdown(expiresAt: number, now: number): string {
  const diff = Math.max(0, expiresAt - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function CheckoutModal({
  isOpen,
  onClose,
  language,
  activePass,
  hasActivePass,
  onActivatePass,
}: CheckoutModalProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>("30_days");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen && !hasActivePass) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, hasActivePass]);

  if (!isOpen) return null;

  const selectedPlan =
    SUBSCRIPTION_PLANS.find((plan) => plan.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];
  const mayarPaymentUrl = MAYAR_PAYMENT_LINKS[selectedPlan.id].trim();
  const hasMayarLink = mayarPaymentUrl.length > 0;

  const previewExpiry = new Date(
    Date.now() + selectedPlan.durationDays * 24 * 60 * 60 * 1000
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleConfirmPayment = async () => {
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch(buildApiUrl("/api/checkout/confirm"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: language.code,
          languageName: language.name,
          planId: selectedPlan.id,
          paymentMethod: "Mayar",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Konfirmasi pembayaran gagal.");
      }

      onActivatePass({
        active: true,
        languageCode: data.languageCode,
        languageName: data.languageName,
        activatedAt: data.activatedAt,
        expiresAt: data.expiresAt,
        orderRef: data.orderRef,
        paymentMethod: data.paymentMethod || "Mayar",
        planId: data.planId || selectedPlan.id,
        planLabel: data.plan || selectedPlan.label,
        durationDays: data.durationDays || selectedPlan.durationDays,
        priceIdr: data.priceIdr || selectedPlan.priceIdr,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tidak dapat menyelesaikan checkout.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Superlingo Pass Checkout"
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              {hasActivePass ? <CheckCircle2 className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {hasActivePass ? "Superlingo Pass Aktif" : "Pilih Paket Berlangganan"}
              </h2>
              <p className="text-sm text-slate-500">
                {language.flag} {language.name} · Akses penuh AI tutor tanpa batas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {hasActivePass && activePass ? (
          <div className="py-5 space-y-5">
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <p className="text-xs font-semibold text-emerald-700">
                {activePass.planLabel || "Superlingo Pass"} · Ref {activePass.orderRef}
              </p>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                {formatCountdown(activePass.expiresAt, now)}
              </p>
              <p className="text-xs text-slate-600">
                Berlaku hingga{" "}
                {new Date(activePass.expiresAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Percakapan roleplay {language.name} & latihan bicara tanpa batas</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Fitur &quot;Explain My Mistake&quot; dalam Bahasa Indonesia tanpa batas</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Semua Unit 1 &amp; Unit 2 terbuka penuh</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
            >
              Lanjut Belajar {language.name}
            </button>
          </div>
        ) : (
          <div className="py-5 space-y-5">
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-sky-700">
                  {selectedPlan.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {selectedPlan.priceLabel}{" "}
                  <span className="text-sm font-semibold text-slate-500">
                    / {selectedPlan.shortLabel}
                  </span>
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-2xl">{language.flag}</span>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">{language.name}</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 px-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-600" />
                Durasi akses: +{selectedPlan.durationDays} hari sejak aktivasi
              </span>
              <span className="font-semibold text-slate-900">Berakhir {previewExpiry}</span>
            </div>

            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Semua materi {language.name}, latihan bicara &amp; reward chest</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>AI Tutor 24/7 dengan Tap to Speak layaknya penutur asli</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Penjelasan kesalahan &amp; koreksi instan dalam Bahasa Indonesia</span>
              </li>
            </ul>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Pilih Durasi Berlangganan</p>
              <div className="grid grid-cols-1 gap-2">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const active = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? "border-sky-500 bg-sky-50/70"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">{plan.label}</p>
                          <p className="text-xs text-slate-500">{plan.detail}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {plan.priceLabel}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            active ? "border-sky-500 bg-sky-500" : "border-slate-300"
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-white" />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {hasMayarLink ? (
              <div className="space-y-2.5">
                <a
                  href={mayarPaymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                >
                  <span>
                    Bayar {selectedPlan.priceLabel} via Mayar ({selectedPlan.shortLabel})
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleConfirmPayment}
                  className="w-full h-11 rounded-2xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-emerald-700 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
                >
                  {processing
                    ? "Mengaktifkan Paket..."
                    : `Sudah Bayar di Mayar? Aktifkan Paket ${selectedPlan.shortLabel}`}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleConfirmPayment}
                  className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  {processing
                    ? "Memproses Pembayaran..."
                    : `Bayar ${selectedPlan.priceLabel} via Mayar (${selectedPlan.shortLabel})`}
                </button>
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 text-center">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Pembayaran menggunakan link Mayar sesuai pilihan kartu berlangganan
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
