import { useEffect, useState } from "react";
import { CheckCircle2, Clock, CreditCard, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import type { GalaxyPass, LanguageItem } from "../types";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageItem;
  activePass: GalaxyPass | null;
  hasActivePass: boolean;
  onActivatePass: (pass: GalaxyPass) => void;
}

const PAYMENT_METHODS = [
  { id: "QRIS", label: "QRIS (Instant)", detail: "GoPay, OVO, Dana, ShopeePay, BCA" },
  { id: "VA", label: "Virtual Account", detail: "BCA, Mandiri, BNI, BRI" },
  { id: "CARD", label: "Debit / Credit Card", detail: "Visa, Mastercard, JCB" },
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
  const [selectedMethod, setSelectedMethod] = useState("QRIS");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen && !hasActivePass) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, hasActivePass]);

  if (!isOpen) return null;

  const previewExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(
    "id-ID",
    { day: "numeric", month: "long", year: "numeric" }
  );

  const handleConfirmPayment = async () => {
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          languageCode: language.code,
          languageName: language.name,
          paymentMethod: selectedMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Payment confirmation failed.");
      }

      onActivatePass({
        active: true,
        languageCode: data.languageCode,
        languageName: data.languageName,
        activatedAt: data.activatedAt,
        expiresAt: data.expiresAt,
        orderRef: data.orderRef,
        paymentMethod: data.paymentMethod,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete checkout.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Galaxy 30-Day Pass Checkout"
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              {hasActivePass ? <CheckCircle2 className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {hasActivePass ? "Galaxy 30-Day Pass Active" : "Unlock Galaxy 30-Day Pass"}
              </h2>
              <p className="text-sm text-slate-500">
                {language.flag} {language.name} · 30 days unlimited AI tutor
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
                Active Pass · Ref {activePass.orderRef}
              </p>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                {formatCountdown(activePass.expiresAt, now)}
              </p>
              <p className="text-xs text-slate-600">
                Valid until{" "}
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
                <span>Unlimited {language.name} roleplay conversations & voice speaking</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Unlimited "Explain My Mistake" native coaching in Indonesian</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Full Unit 1 & Unit 2 journey path unlocked</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
            >
              Continue Learning {language.name}
            </button>
          </div>
        ) : (
          <div className="py-5 space-y-5">
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-sky-700">
                  1x Free Trial Completed · Upgrade to Continue
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  Rp150.000 <span className="text-sm font-semibold text-slate-500">/ 30 Hari</span>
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
                Access duration: +30 days from activation
              </span>
              <span className="font-semibold text-slate-900">Ends {previewExpiry}</span>
            </div>

            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>All {language.name} lessons, speaking nodes & reward chests</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>24/7 native human-like AI tutor with Tap to Speak</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Instant "Explain My Mistake" feedback in Indonesian</span>
              </li>
            </ul>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Select Payment Method</p>
              <div className="grid grid-cols-1 gap-2">
                {PAYMENT_METHODS.map((method) => {
                  const active = selectedMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? "border-sky-500 bg-sky-50/70"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                          {method.id === "CARD" ? (
                            <CreditCard className="w-4 h-4" />
                          ) : (
                            <Smartphone className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{method.label}</p>
                          <p className="text-xs text-slate-500">{method.detail}</p>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          active ? "border-sky-500 bg-sky-500" : "border-slate-300"
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-white" />}
                      </span>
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

            <button
              type="button"
              disabled={processing}
              onClick={handleConfirmPayment}
              className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
            >
              {processing ? "Confirming Payment..." : `Pay Rp150.000 & Activate 30-Day Pass`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              One-time 30-day pass · Ready for payment link / webhook integration
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
