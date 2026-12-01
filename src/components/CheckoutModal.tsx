import { useCallback, useEffect, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  buildMayarCheckoutUrl,
  getMayarPlan,
  MAYAR_PAYMENT_LINKS,
  MAYAR_SUBSCRIPTION_PLANS,
  MAYAR_TEST_PLAN,
} from "../../shared/mayar";
import {
  markMayarCheckoutPending,
  verifyMayarPaymentWithServer,
} from "../services/userAccountService";
import type { GalaxyPass, LanguageItem, SubscriptionPlanId } from "../types";

export { MAYAR_PAYMENT_LINKS, MAYAR_SUBSCRIPTION_PLANS as SUBSCRIPTION_PLANS };

export function isAdminPaymentTestModeActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const testModeParam = (params.get("testmode") || "").trim().toLowerCase();
    const testingParam = (params.get("testing") || "").trim().toLowerCase();
    return testModeParam === "secret1000" || testingParam === "true";
  } catch {
    return false;
  }
}

export const PENDING_MAYAR_STORAGE_KEY = "superlingo_pending_mayar_checkout";

export interface PendingMayarCheckout {
  orderRef: string;
  planId: SubscriptionPlanId;
  languageCode: string;
  languageName: string;
  email: string;
  startedAt: number;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageItem;
  activePass: GalaxyPass | null;
  hasActivePass: boolean;
  isAuthenticated: boolean;
  userUid?: string;
  userEmail?: string;
  userName?: string;
  onRequireAuth: () => void;
  onActivatePass: (
    pass: GalaxyPass,
    mayarMeta?: { mayarTransactionId?: string; mayarCustomerId?: string }
  ) => void;
  onOpenPaymentConfirmation?: () => void;
}

export function formatCountdown(expiresAt: number, now: number): string {
  const diff = Math.max(0, expiresAt - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function readPendingMayarCheckout(): PendingMayarCheckout | null {
  try {
    const raw = localStorage.getItem(PENDING_MAYAR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingMayarCheckout;
    if (!parsed || !parsed.planId || !parsed.orderRef) return null;
    // Expire stale pending checkouts older than 24h
    if (Date.now() - (parsed.startedAt || 0) > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(PENDING_MAYAR_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingMayarCheckout(): void {
  try {
    localStorage.removeItem(PENDING_MAYAR_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function CheckoutModal({
  isOpen,
  onClose,
  language,
  activePass,
  hasActivePass,
  isAuthenticated,
  userUid,
  userEmail,
  userName,
  onRequireAuth,
  onActivatePass,
  onOpenPaymentConfirmation,
}: CheckoutModalProps) {
  const isAdminTestMode = isAdminPaymentTestModeActive();
  const visiblePlans = isAdminTestMode ? [MAYAR_TEST_PLAN] : MAYAR_SUBSCRIPTION_PLANS;

  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>(() =>
    isAdminTestMode ? MAYAR_TEST_PLAN.id : "30_days"
  );
  const [pendingCheckout, setPendingCheckout] = useState<PendingMayarCheckout | null>(() =>
    readPendingMayarCheckout()
  );
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activationNotice, setActivationNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const checkInFlightRef = useRef(false);
  const lastCheckAtRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      const testModeNow = isAdminPaymentTestModeActive();
      const stored = readPendingMayarCheckout();
      if (stored && (testModeNow || stored.planId !== "test_1_day")) {
        setPendingCheckout(stored);
        setSelectedPlanId(stored.planId);
      } else {
        setPendingCheckout(null);
        setSelectedPlanId(testModeNow ? MAYAR_TEST_PLAN.id : "30_days");
      }
      setError(null);
      if (!hasActivePass) {
        setActivationNotice(null);
      }
    }
  }, [hasActivePass, isOpen]);

  useEffect(() => {
    if (!isOpen && !hasActivePass) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, hasActivePass]);

  const checkPaymentNow = useCallback(
    async (silent = false) => {
      if ((!isAuthenticated && !pendingCheckout?.email) || !pendingCheckout || hasActivePass) return;
      if (checkInFlightRef.current) return;

      const nowMs = Date.now();
      if (silent && nowMs - lastCheckAtRef.current < 3000) {
        return;
      }

      checkInFlightRef.current = true;
      lastCheckAtRef.current = nowMs;

      if (!silent) {
        setCheckingStatus(true);
        setError(null);
      }

      let txIdFromUrl: string | undefined;
      let refFromUrl: string | undefined;
      if (typeof window !== "undefined") {
        try {
          const urlParams = new URLSearchParams(window.location.search);
          txIdFromUrl =
            urlParams.get("transaction_id") ||
            urlParams.get("tx_id") ||
            urlParams.get("id") ||
            undefined;
          refFromUrl =
            urlParams.get("ref") ||
            urlParams.get("order_ref") ||
            undefined;
        } catch {
          // ignore URL parsing errors
        }
      }

      try {
        const result = await verifyMayarPaymentWithServer({
          planId: pendingCheckout.planId,
          languageCode: pendingCheckout.languageCode || language.code,
          languageName: pendingCheckout.languageName || language.name,
          orderRef: refFromUrl || pendingCheckout.orderRef,
          startedAt: pendingCheckout.startedAt,
          transactionId: txIdFromUrl,
          email: userEmail || pendingCheckout.email,
        });

        if (result.status === "paid") {
          const plan = getMayarPlan(result.planId || pendingCheckout.planId);
          clearPendingMayarCheckout();
          setPendingCheckout(null);
          setStatusMessage(null);
          setError(null);
          setActivationNotice(
            `Pembayaran ${plan.label} (${plan.priceLabel}) berhasil terkonfirmasi! Akses penuh Anda kini aktif.`
          );
          onActivatePass(
            {
              active: true,
              languageCode: result.languageCode || pendingCheckout.languageCode || language.code,
              languageName: result.languageName || pendingCheckout.languageName || language.name,
              activatedAt: result.activatedAt || Date.now(),
              expiresAt:
                result.expiresAt ||
                Date.now() + plan.durationDays * 24 * 60 * 60 * 1000,
              orderRef: result.orderRef || refFromUrl || pendingCheckout.orderRef,
              paymentMethod: "Mayar",
              customerEmail:
                (result.customerEmail || userEmail || pendingCheckout.email || "")
                  .trim()
                  .toLowerCase() || undefined,
              planId: plan.id,
              planLabel: result.plan || plan.label,
              durationDays: result.durationDays || plan.durationDays,
              priceIdr: result.priceIdr || plan.priceIdr,
            },
            {
              mayarTransactionId: result.mayarTransactionId,
              mayarCustomerId: result.mayarCustomerId,
            }
          );
          return;
        }

        if (!silent && result.message) {
          setStatusMessage(result.message);
        }
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : "Tidak dapat memeriksa status pembayaran Mayar."
          );
        }
      } finally {
        checkInFlightRef.current = false;
        if (!silent) {
          setCheckingStatus(false);
        }
      }
    },
    [hasActivePass, isAuthenticated, language.code, language.name, onActivatePass, pendingCheckout]
  );

  // Automatic verification polling & instant tab-focus recheck when returning from Mayar
  useEffect(() => {
    if (!isOpen || (!isAuthenticated && !pendingCheckout?.email) || !pendingCheckout || hasActivePass) return;

    void checkPaymentNow(true);
    const intervalId = window.setInterval(() => {
      void checkPaymentNow(true);
    }, 4500);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkPaymentNow(true);
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [checkPaymentNow, hasActivePass, isAuthenticated, isOpen, pendingCheckout]);

  if (!isOpen) return null;

  const selectedPlan = getMayarPlan(selectedPlanId);
  const mayarCheckoutUrl = buildMayarCheckoutUrl(selectedPlan.id, {
    email: userEmail,
    name: userName,
  });

  const previewExpiry = new Date(
    Date.now() + selectedPlan.durationDays * 24 * 60 * 60 * 1000
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleStartMayarCheckout = () => {
    if (!isAuthenticated || !userUid) return;
    const orderRef = `SLG-${selectedPlan.shortLabel.replace(/\s+/g, "").toUpperCase()}-${Date.now()
      .toString(36)
      .slice(-5)
      .toUpperCase()}`;
    const record: PendingMayarCheckout = {
      orderRef,
      planId: selectedPlan.id,
      languageCode: language.code,
      languageName: language.name,
      email: userEmail || "",
      startedAt: Date.now(),
    };
    try {
      localStorage.setItem(PENDING_MAYAR_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage errors
    }
    setPendingCheckout(record);
    setError(null);
    setStatusMessage(
      `Menunggu konfirmasi otomatis dari Mayar untuk ${userEmail || "akun Anda"}...`
    );
    void markMayarCheckoutPending({ uid: userUid, orderRef }).catch((err) => {
      console.error("Mayar pending status sync warning:", err);
    });
  };

  const handleCancelPending = () => {
    clearPendingMayarCheckout();
    setPendingCheckout(null);
    setStatusMessage(null);
    setError(null);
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
                {language.flag} {language.name} · Aktivasi otomatis via Mayar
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
            {activationNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{activationNotice}</span>
              </div>
            )}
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
                <span>Percakapan roleplay {language.name} &amp; latihan bicara tanpa batas</span>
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
                <p className="text-xs font-semibold text-sky-700">{selectedPlan.label}</p>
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
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  {isAdminTestMode
                    ? "Mode Testing Admin (Tersembunyi dari Publik)"
                    : "Pilih Durasi Berlangganan"}
                </p>
                {isAdminTestMode && (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                    Admin Test Rp 1.000
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {visiblePlans.map((plan) => {
                  const active = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      disabled={Boolean(pendingCheckout)}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:opacity-60 ${
                        active
                          ? isAdminTestMode
                            ? "border-amber-500 bg-amber-50/70"
                            : "border-sky-500 bg-sky-50/70"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? isAdminTestMode
                                ? "bg-amber-100 text-amber-700"
                                : "bg-sky-100 text-sky-700"
                              : "bg-slate-100 text-slate-700"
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
                            active
                              ? isAdminTestMode
                                ? "border-amber-500 bg-amber-500"
                                : "border-sky-500 bg-sky-500"
                              : "border-slate-300"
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

            {!isAuthenticated ? (
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  Masuk atau daftar akun terlebih dahulu agar pembayaran Mayar otomatis terhubung dan langsung mengaktifkan paket di akun Anda tanpa konfirmasi admin.
                </div>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  Masuk / Daftar Akun untuk Lanjut Bayar
                </button>
              </div>
            ) : pendingCheckout ? (
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-3">
                <div className="flex items-start gap-3">
                  <Loader2 className="w-5 h-5 text-sky-600 animate-spin shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-extrabold text-slate-900">
                      Menunggu Verifikasi Otomatis Mayar
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {statusMessage ||
                        `Selesaikan pembayaran pada halaman Mayar menggunakan email ${userEmail}. Paket akan aktif otomatis tanpa perlu konfirmasi admin.`}
                    </p>
                    <p className="text-[11px] font-semibold text-sky-700">
                      Ref: {pendingCheckout.orderRef} · {getMayarPlan(pendingCheckout.planId).label}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void checkPaymentNow(false)}
                    className="flex-1 h-10 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
                    <span>{checkingStatus ? "Memeriksa..." : "Periksa Status Pembayaran"}</span>
                  </button>

                  <a
                    href={buildMayarCheckoutUrl(pendingCheckout.planId, {
                      email: userEmail,
                      name: userName,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-3 rounded-xl bg-white hover:bg-slate-50 border border-sky-200 text-sky-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Buka Link Mayar</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCancelPending}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Ganti durasi paket / batalkan
                  </button>

                  {onOpenPaymentConfirmation && (
                    <button
                      type="button"
                      onClick={onOpenPaymentConfirmation}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Konfirmasi via WhatsApp Admin</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <a
                  href={mayarCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleStartMayarCheckout}
                  className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                >
                  <span>
                    Bayar {selectedPlan.priceLabel} via Mayar ({selectedPlan.shortLabel})
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  Email akun Anda (<span className="font-semibold text-slate-700">{userEmail}</span>) akan terisi otomatis. Setelah pembayaran lunas di Mayar, paket akan aktif atau dapat dikonfirmasi ke Admin.
                </p>
                {onOpenPaymentConfirmation && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={onOpenPaymentConfirmation}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Sudah bayar? Konfirmasi via WhatsApp ke Admin</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 text-center">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                Pembayaran aman via Mayar · Bantuan aktivasi WhatsApp tersedia 09.00–21.00 WIB
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
