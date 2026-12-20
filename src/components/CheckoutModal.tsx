import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  buildMayarCheckoutUrl,
  getMayarPlan,
  MAYAR_PAYMENT_LINKS,
  MAYAR_SUBSCRIPTION_PLANS,
  MAYAR_TEST_PLAN,
} from "../../shared/mayar";
import { extractWhatsAppFromInternalEmail } from "../../shared/whatsapp";
import {
  buildRegular3mMayarCheckoutUrl,
  buildRegular3mWhatsAppUrl,
  REGULAR_3M_BENEFITS,
} from "./Regular3MonthsPromo";
import { recordAffiliateClosing } from "../services/affiliateService";
import { markMayarCheckoutPending } from "../services/userAccountService";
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
  userName?: string;
  whatsapp?: string;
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
  userWhatsapp?: string;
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

export function resolvePendingPlanId(
  planId: SubscriptionPlanId | string | undefined,
  orderRef?: string
): SubscriptionPlanId {
  const normalizedRef = (orderRef || "").toUpperCase();
  if (
    planId === "family_30_days" ||
    normalizedRef.includes("6AKUN") ||
    normalizedRef.includes("FAMILY")
  ) {
    return "family_30_days";
  }
  return getMayarPlan(planId).id;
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
    return {
      ...parsed,
      planId: resolvePendingPlanId(parsed.planId, parsed.orderRef),
    };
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
  userWhatsapp,
  onRequireAuth,
  onActivatePass,
  onOpenPaymentConfirmation,
}: CheckoutModalProps) {
  const isAdminTestMode = isAdminPaymentTestModeActive();
  const visiblePlans = isAdminTestMode ? [MAYAR_TEST_PLAN] : MAYAR_SUBSCRIPTION_PLANS;

  const [selectedPlanId, setSelectedPlanId] = useState<SubscriptionPlanId>(() =>
    isAdminTestMode ? MAYAR_TEST_PLAN.id : "30_days"
  );
  const [isRegular3mSelected, setIsRegular3mSelected] = useState(false);
  const [showRegular3mLinkPending, setShowRegular3mLinkPending] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<PendingMayarCheckout | null>(() =>
    readPendingMayarCheckout()
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (isOpen) {
      const testModeNow = isAdminPaymentTestModeActive();
      const stored = readPendingMayarCheckout();
      setIsRegular3mSelected(false);
      setShowRegular3mLinkPending(false);
      if (stored && (testModeNow || stored.planId !== "test_1_day")) {
        setPendingCheckout(stored);
        setSelectedPlanId(stored.planId);
      } else {
        setPendingCheckout(null);
        setSelectedPlanId(testModeNow ? MAYAR_TEST_PLAN.id : "30_days");
      }
    }
  }, [hasActivePass, isOpen]);

  useEffect(() => {
    if (!isOpen && !hasActivePass) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, hasActivePass]);

  if (!isOpen) return null;

  const selectedPlan = getMayarPlan(selectedPlanId);
  const regular3mMayarUrl = buildRegular3mMayarCheckoutUrl({
    email: userEmail,
    name: userName,
  });
  const resolvedUserWa =
    (userWhatsapp || "").trim() || extractWhatsAppFromInternalEmail(userEmail || "");
  const realUserEmail =
    userEmail && !extractWhatsAppFromInternalEmail(userEmail) ? userEmail : undefined;
  const regular3mWhatsAppUrl = buildRegular3mWhatsAppUrl({
    email: realUserEmail,
    name: userName,
    whatsapp: resolvedUserWa || undefined,
  });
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
    const resolvedWa = (userWhatsapp || "").trim() || extractWhatsAppFromInternalEmail(userEmail || "");
    const record: PendingMayarCheckout = {
      orderRef,
      planId: selectedPlan.id,
      languageCode: language.code,
      languageName: language.name,
      email: userEmail || "",
      ...(userName ? { userName } : {}),
      ...(resolvedWa ? { whatsapp: resolvedWa } : {}),
      startedAt: Date.now(),
    };
    try {
      localStorage.setItem(PENDING_MAYAR_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage errors
    }
    setPendingCheckout(record);
    void markMayarCheckoutPending({ uid: userUid, orderRef }).catch((err) => {
      console.error("Mayar pending status sync warning:", err);
    });
    void recordAffiliateClosing({
      buyerUid: userUid,
      buyerName: userName,
      buyerEmail: userEmail,
      planId: selectedPlan.id,
      durationDays: selectedPlan.durationDays,
      orderRef,
      markApproved: false,
    });
  };

  const handleCancelPending = () => {
    clearPendingMayarCheckout();
    setPendingCheckout(null);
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
                {language.flag} {language.name} · Pembayaran via Mayar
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
                <p className="text-xs font-semibold text-sky-700">
                  {isRegular3mSelected ? "Regular 3 Bulan · Hemat / Promo" : selectedPlan.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {isRegular3mSelected ? "Rp100.000" : selectedPlan.priceLabel}{" "}
                  <span className="text-sm font-semibold text-slate-500">
                    {isRegular3mSelected ? "(~Rp34.000/bulan)" : `/ ${selectedPlan.shortLabel}`}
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
                Durasi akses: +{isRegular3mSelected ? 90 : selectedPlan.durationDays} hari sejak aktivasi
              </span>
              <span className="font-semibold text-slate-900">
                Berakhir{" "}
                {isRegular3mSelected
                  ? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : previewExpiry}
              </span>
            </div>

            <ul className="space-y-2 text-sm text-slate-700">
              {isRegular3mSelected ? (
                REGULAR_3M_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-slate-800">{benefit}</span>
                  </li>
                ))
              ) : (
                <>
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
                  {selectedPlan.id === "family_30_days" && (
                    <li className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-emerald-800">
                        Berlaku hingga 6 akun (1 Master + 5 Anggota via email) — otomatis aktif Premium
                      </span>
                    </li>
                  )}
                </>
              )}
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
                {!isAdminTestMode && (
                  <button
                    type="button"
                    disabled={Boolean(pendingCheckout)}
                    onClick={() => {
                      setIsRegular3mSelected(true);
                      setShowRegular3mLinkPending(false);
                    }}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:opacity-60 ${
                      isRegular3mSelected
                        ? "border-amber-500 bg-amber-50/80"
                        : "border-amber-200 bg-amber-50/30 hover:border-amber-300"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isRegular3mSelected
                            ? "bg-amber-100 text-amber-700"
                            : "bg-amber-100/70 text-amber-700"
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900">Regular 3 Bulan</p>
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            Hemat / Promo
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">~Rp34.000/bulan</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                        Rp100.000
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isRegular3mSelected
                            ? "border-amber-500 bg-amber-500"
                            : "border-slate-300"
                        }`}
                      >
                        {isRegular3mSelected && (
                          <span className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </span>
                    </div>
                  </button>
                )}
                {visiblePlans.map((plan) => {
                  const active = !isRegular3mSelected && selectedPlanId === plan.id;
                  const isFamily = plan.id === "family_30_days";
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      disabled={Boolean(pendingCheckout)}
                      onClick={() => {
                        setIsRegular3mSelected(false);
                        setShowRegular3mLinkPending(false);
                        setSelectedPlanId(plan.id);
                      }}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:opacity-60 ${
                        active
                          ? isAdminTestMode
                            ? "border-amber-500 bg-amber-50/70"
                            : isFamily
                              ? "border-emerald-500 bg-emerald-50/70"
                              : "border-sky-500 bg-sky-50/70"
                          : isFamily
                            ? "border-emerald-200 bg-emerald-50/25 hover:border-emerald-300"
                            : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            active
                              ? isAdminTestMode
                                ? "bg-amber-100 text-amber-700"
                                : isFamily
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-sky-100 text-sky-700"
                              : isFamily
                                ? "bg-emerald-100/70 text-emerald-700"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isFamily ? <Users className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-slate-900">{plan.label}</p>
                            {isFamily && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                6 Akun · Rp 50rb/org
                              </span>
                            )}
                          </div>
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
                                : isFamily
                                  ? "border-emerald-500 bg-emerald-500"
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

            {isRegular3mSelected ? (
              <div className="space-y-2.5">
                {regular3mMayarUrl ? (
                  <a
                    href={regular3mMayarUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                  >
                    <span>Bayar Rp100.000 via Mayar (Regular 3 Bulan)</span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowRegular3mLinkPending(true)}
                      className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm border-b-4 border-sky-700 active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Bayar Rp100.000 via Mayar (Regular 3 Bulan)</span>
                      <ExternalLink className="w-4 h-4 shrink-0" />
                    </button>
                    {showRegular3mLinkPending && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Link pembayaran Mayar untuk paket Regular 3 Bulan sedang disiapkan. Silakan gunakan tombol konfirmasi WhatsApp Admin di bawah untuk pembayaran &amp; aktivasi manual.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-600 text-center leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  Di halaman Mayar Anda tetap bisa memakai email aktif untuk menerima struk. Setelah bayar, wajib klik tombol Konfirmasi Admin di bawah agar akun (nomor WA 628...) segera diaktifkan.
                </p>

                <a
                  href={regular3mWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Konfirmasi Admin via WhatsApp</span>
                </a>
              </div>
            ) : !isAuthenticated ? (
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  Masuk atau daftar akun terlebih dahulu sebelum melakukan pembayaran via Mayar agar aktivasi Premium dapat dihubungkan ke email akun Anda.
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
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-extrabold text-slate-900">
                    Selesaikan &amp; Konfirmasi Pembayaran
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Di halaman Mayar Anda tetap bisa memakai email aktif untuk menerima struk. Setelah bayar, wajib klik tombol Konfirmasi Admin di bawah agar akun (nomor WA 628...) segera diaktifkan.
                  </p>
                  <p className="text-[11px] font-semibold text-sky-700">
                    Ref: {pendingCheckout.orderRef} ·{" "}
                    {
                      getMayarPlan(
                        resolvePendingPlanId(pendingCheckout.planId, pendingCheckout.orderRef)
                      ).label
                    }
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {onOpenPaymentConfirmation && (
                    <button
                      type="button"
                      onClick={onOpenPaymentConfirmation}
                      className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Konfirmasi Admin via WhatsApp</span>
                    </button>
                  )}

                  <a
                    href={buildMayarCheckoutUrl(
                      resolvePendingPlanId(pendingCheckout.planId, pendingCheckout.orderRef),
                      {
                        email: userEmail,
                        name: userName,
                      }
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-sky-200 text-sky-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Buka Link Mayar</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleCancelPending}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Ganti durasi paket / batalkan
                  </button>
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
                <p className="text-[11px] text-slate-600 text-center leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  Di halaman Mayar Anda tetap bisa memakai email aktif untuk menerima struk. Setelah bayar, wajib klik tombol Konfirmasi Admin di bawah agar akun (nomor WA 628...) segera diaktifkan.
                </p>
                {onOpenPaymentConfirmation && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isAuthenticated && userUid) {
                        void recordAffiliateClosing({
                          buyerUid: userUid,
                          buyerName: userName,
                          buyerEmail: userEmail,
                          planId: selectedPlan.id,
                          durationDays: selectedPlan.durationDays,
                          orderRef: `WA-${selectedPlan.shortLabel.replace(/\s+/g, "").toUpperCase()}`,
                          markApproved: false,
                        });
                      }
                      onOpenPaymentConfirmation();
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Konfirmasi Admin via WhatsApp</span>
                  </button>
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
