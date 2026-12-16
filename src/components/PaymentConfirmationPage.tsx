import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Edit3,
  LayoutDashboard,
  Mail,
  MessageCircle,
  UserCheck,
} from "lucide-react";
import { getMayarPlan } from "../../shared/mayar";
import { resolveAffiliatePartnerDisplayName } from "../services/affiliateService";
import { verifyMayarPaymentWithServer } from "../services/userAccountService";
import type { GalaxyPass, LanguageItem } from "../types";
import {
  buildPaymentConfirmationMessage,
  captureReferralFromUrl,
  formatPartnerFallbackName,
  readCapturedReferralInfo,
} from "../utils/affiliateReferral";
import { AppFooter } from "./AppFooter";
import { clearPendingMayarCheckout, readPendingMayarCheckout } from "./CheckoutModal";

interface PaymentConfirmationPageProps {
  activeLanguage: LanguageItem;
  hasActivePass: boolean;
  galaxyPass: GalaxyPass | null;
  authUserEmail?: string | null;
  onActivatePass: (
    pass: GalaxyPass,
    mayarMeta?: { mayarTransactionId?: string; mayarCustomerId?: string }
  ) => void;
  onNavigateDashboard: () => void;
  onNavigateHome: () => void;
}

const ADMIN_WHATSAPP_NUMBER = "6289673686625";

function readConfirmationQueryParams() {
  if (typeof window === "undefined") {
    return {
      status: "",
      email: "",
      transactionId: "",
      orderRef: "",
      plan: "",
    };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    status: (
      params.get("status") ||
      params.get("payment_status") ||
      params.get("mayar_status") ||
      params.get("payment") ||
      ""
    )
      .trim()
      .toLowerCase(),
    email: (params.get("email") || params.get("customer_email") || "")
      .trim()
      .toLowerCase(),
    transactionId: (
      params.get("transaction_id") ||
      params.get("tx_id") ||
      params.get("invoice_id") ||
      params.get("payment_id") ||
      params.get("id") ||
      ""
    ).trim(),
    orderRef: (
      params.get("order_ref") ||
      params.get("order_id") ||
      params.get("ref") ||
      ""
    ).trim(),
    plan: (params.get("plan_id") || params.get("plan") || "").trim(),
  };
}

function getCurrentWibTimeInfo(): { formatted: string; isWithinHours: boolean } {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "numeric",
    hour12: false,
  }).format(now);
  const hour = Number(hourStr);
  return {
    formatted: `${formatted} WIB`,
    isWithinHours: Number.isFinite(hour) && hour >= 9 && hour < 21,
  };
}

export function PaymentConfirmationPage({
  activeLanguage,
  hasActivePass,
  galaxyPass,
  authUserEmail,
  onActivatePass,
  onNavigateDashboard,
  onNavigateHome,
}: PaymentConfirmationPageProps) {
  const queryParams = useMemo(() => readConfirmationQueryParams(), []);
  const pendingCheckout = useMemo(() => readPendingMayarCheckout(), []);

  const detectedEmail = useMemo(() => {
    return (
      queryParams.email ||
      (authUserEmail ? authUserEmail.trim().toLowerCase() : "") ||
      pendingCheckout?.email?.trim().toLowerCase() ||
      galaxyPass?.customerEmail?.trim().toLowerCase() ||
      ""
    );
  }, [authUserEmail, galaxyPass?.customerEmail, pendingCheckout?.email, queryParams.email]);

  const initialReferral = useMemo(() => {
    try {
      const codeFromUrlOrStorage = captureReferralFromUrl() || "";
      const cachedInfo = readCapturedReferralInfo();
      const resolvedCode = codeFromUrlOrStorage || cachedInfo?.code || "";
      const initialName =
        (cachedInfo && cachedInfo.code === resolvedCode && cachedInfo.partnerName) ||
        (resolvedCode ? formatPartnerFallbackName(resolvedCode) : "");
      return {
        code: resolvedCode,
        partnerName: initialName,
      };
    } catch {
      return { code: "", partnerName: "" };
    }
  }, []);

  const [emailValue, setEmailValue] = useState(detectedEmail);
  const [salesPromoName, setSalesPromoName] = useState(initialReferral.partnerName);
  const [detectedReferralCode, setDetectedReferralCode] = useState(initialReferral.code);
  const [editingEmail, setEditingEmail] = useState(!detectedEmail);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [autoActivatedNow, setAutoActivatedNow] = useState(false);
  const hasEditedSalesRef = useRef(false);

  useEffect(() => {
    if (detectedEmail && !emailValue) {
      setEmailValue(detectedEmail);
      setEditingEmail(false);
    }
  }, [detectedEmail, emailValue]);

  useEffect(() => {
    let cancelled = false;
    try {
      void resolveAffiliatePartnerDisplayName(initialReferral.code || undefined)
        .then((resolved) => {
          if (cancelled || !resolved) return;
          if (!hasEditedSalesRef.current) {
            setDetectedReferralCode(resolved.partnerCode);
            if (resolved.partnerName) {
              setSalesPromoName(resolved.partnerName);
            }
          }
        })
        .catch(() => {
          // Keep synchronous local referral fallback safely without error
        });
    } catch {
      // Ignore referral lookup failure
    }
    return () => {
      cancelled = true;
    };
  }, [authUserEmail, initialReferral.code]);

  // Silent check so if Mayar webhook / Admin already activated the account, sync locally too
  useEffect(() => {
    if (hasActivePass || (!detectedEmail && !queryParams.transactionId)) return;
    let cancelled = false;
    void verifyMayarPaymentWithServer({
      planId: queryParams.plan || pendingCheckout?.planId,
      languageCode: pendingCheckout?.languageCode || activeLanguage.code,
      languageName: pendingCheckout?.languageName || activeLanguage.name,
      orderRef: queryParams.orderRef || pendingCheckout?.orderRef,
      startedAt: pendingCheckout?.startedAt,
      transactionId: queryParams.transactionId || undefined,
      email: detectedEmail || undefined,
      timeoutMs: 6000,
    })
      .then((res) => {
        if (cancelled || res.status !== "paid") return;
        clearPendingMayarCheckout();
        const plan = getMayarPlan(res.planId || pendingCheckout?.planId || "30_days");
        onActivatePass(
          {
            active: true,
            languageCode: res.languageCode || activeLanguage.code,
            languageName: res.languageName || activeLanguage.name,
            activatedAt: res.activatedAt || Date.now(),
            expiresAt:
              res.expiresAt ||
              Date.now() + (res.durationDays || plan.durationDays) * 24 * 60 * 60 * 1000,
            orderRef: res.orderRef || queryParams.orderRef || "MAYAR",
            paymentMethod: res.paymentMethod || "Mayar",
            customerEmail: res.customerEmail || detectedEmail || undefined,
            planId: plan.id,
            planLabel: res.plan || plan.label,
            durationDays: res.durationDays || plan.durationDays,
            priceIdr: res.priceIdr || plan.priceIdr,
            familyRole:
              res.familyRole ||
              (plan.id === "family_30_days" ? "family_master" : undefined),
            familyMasterEmail: res.familyMasterEmail,
          },
          {
            mayarTransactionId: res.mayarTransactionId,
            mayarCustomerId: res.mayarCustomerId,
          }
        );
        setAutoActivatedNow(true);
      })
      .catch(() => {
        // Confirmation page remains focused on WhatsApp admin confirmation
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeLanguage.code,
    activeLanguage.name,
    detectedEmail,
    hasActivePass,
    onActivatePass,
    pendingCheckout,
    queryParams.orderRef,
    queryParams.plan,
    queryParams.transactionId,
  ]);

  const cleanEmailForMessage = emailValue.trim().toLowerCase();
  const cleanSalesPromo = salesPromoName.trim();
  const whatsappMessage = buildPaymentConfirmationMessage({
    email: cleanEmailForMessage,
    partnerName: cleanSalesPromo,
  });
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;
  const wibInfo = useMemo(() => getCurrentWibTimeInfo(), []);
  const canOpenWhatsApp = Boolean(cleanEmailForMessage);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <img
              src="/assets/aistudio/1796017701864_ec9fc373.jpg"
              alt="Superlingo"
              className="w-9 h-9 rounded-xl object-contain mix-blend-multiply"
            />
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              Superlingo
            </span>
          </button>

          <button
            type="button"
            onClick={onNavigateDashboard}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4 text-sky-600" />
            <span>Dashboard Akun</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          {/* 1. Status Pembayaran Berhasil */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Konfirmasi Pembayaran Mayar</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              Pembayaran Berhasil / Terima Kasih!
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              Terima kasih telah menyelesaikan transaksi di Mayar. Silakan konfirmasi pembayaran Anda kepada admin melalui WhatsApp agar paket premium dapat segera diaktifkan pada akun Superlingo Anda.
            </p>
          </div>

          {(hasActivePass || autoActivatedNow) && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
              <Crown className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-emerald-900">
                <p className="font-extrabold">Paket Premium Sudah Aktif</p>
                <p>
                  Akun Anda ({cleanEmailForMessage || "sesi aktif"}) sudah berstatus Premium Active
                  {galaxyPass?.expiresAt
                    ? ` hingga ${new Date(galaxyPass.expiresAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}`
                    : ""}
                  .
                </p>
              </div>
            </div>
          )}

          {/* 2. Email Terdeteksi Otomatis */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                <span>
                  {detectedEmail ? "Email Terdeteksi Otomatis" : "Email Akun / Pembayaran Mayar"}
                </span>
              </div>

              {!editingEmail && (
                <button
                  type="button"
                  onClick={() => setEditingEmail(true)}
                  className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Ubah</span>
                </button>
              )}
            </div>

            {editingEmail ? (
              <div className="space-y-2">
                <input
                  type="email"
                  value={emailValue}
                  onChange={(e) => setEmailValue(e.target.value)}
                  placeholder="Masukkan email akun / pembayaran Mayar Anda"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <p className="text-xs text-slate-500">
                  Pastikan email sama dengan email yang Anda gunakan saat mendaftar di Superlingo &amp; membayar di Mayar.
                </p>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-extrabold text-slate-900 break-all">
                  {cleanEmailForMessage}
                </p>
                {queryParams.status && (
                  <span className="text-xs font-semibold text-emerald-700 shrink-0">
                    Status: {queryParams.status}
                  </span>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="superlingo-sales-promo-name"
                  className="flex items-center gap-2 text-xs font-bold text-slate-600"
                >
                  <UserCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Nama Sales / Mitra (Opsional)</span>
                </label>
                {detectedReferralCode && cleanSalesPromo && (
                  <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                    Terdeteksi dari link mitra
                  </span>
                )}
              </div>
              <input
                id="superlingo-sales-promo-name"
                type="text"
                value={salesPromoName}
                onChange={(e) => {
                  hasEditedSalesRef.current = true;
                  setSalesPromoName(e.target.value);
                }}
                maxLength={100}
                placeholder="Masukkan nama sales / mitra (jika ada)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <p className="text-xs text-slate-500">
                {detectedReferralCode
                  ? "Nama Sales/Mitra terisi otomatis dari link afiliasi dan langsung masuk ke format pesan konfirmasi."
                  : "Jika diisi atau berasal dari link mitra, nama Sales/Mitra otomatis tercatat dalam template pesan konfirmasi admin."}
              </p>
            </div>
          </div>

          {/* 3. Informasi Jam Operasional Admin */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-900">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Jam Operasional Admin</span>
              </span>
              <span className="tabular-nums text-amber-800">
                Sekarang {wibInfo.formatted}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium">
              Jam kerja admin setiap hari pukul 09.00 s.d. 21.00 WIB. Pembayaran/konfirmasi di atas pukul 21.00 WIB atau tanggal merah akan diaktifkan pada jam kerja keesokan harinya.
            </p>
          </div>

          {/* 4. Tombol Utama Konfirmasi ke Admin via WhatsApp */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 leading-relaxed">
              <p className="font-semibold text-slate-700 mb-1">Format pesan otomatis:</p>
              <p className="italic text-slate-800 break-words">&ldquo;{whatsappMessage}&rdquo;</p>
              <p className="mt-2 font-bold italic text-slate-800">
                sertakan bukti transfer/screenshot pembayaran saat konfirmasi ke admin
              </p>
            </div>

            {canOpenWhatsApp ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-extrabold border-b-4 border-[#166534] active:translate-y-0.5 transition-all flex items-center justify-center gap-2.5"
              >
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span>Konfirmasi ke Admin via WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setEditingEmail(true)}
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Isi Email Pembayaran untuk Lanjut ke WhatsApp</span>
              </button>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedMessage ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Pesan Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Format Pesan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onNavigateDashboard}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-sky-600" />
                <span>Cek Status di Dashboard</span>
              </button>

              <button
                type="button"
                onClick={onNavigateHome}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </button>
            </div>
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
