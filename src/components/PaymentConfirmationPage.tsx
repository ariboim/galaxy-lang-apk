import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  LayoutDashboard,
  Mail,
  MessageCircle,
  RefreshCw,
  Smartphone,
  User,
  UserCheck,
} from "lucide-react";
import { getMayarPlan } from "../../shared/mayar";
import {
  buildMayarAdminWaConfirmationMessage,
  buildWhatsAppChatUrl,
  extractWhatsAppFromInternalEmail,
  isValidWhatsApp628,
  isWhatsAppInternalEmail,
  validateWhatsApp628Input,
} from "../../shared/whatsapp";
import { resolveAffiliatePartnerDisplayName } from "../services/affiliateService";
import { verifyMayarPaymentWithServer } from "../services/userAccountService";
import type { GalaxyPass, LanguageItem } from "../types";
import {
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
  authUserName?: string | null;
  authUserWhatsapp?: string | null;
  onActivatePass: (
    pass: GalaxyPass,
    mayarMeta?: { mayarTransactionId?: string; mayarCustomerId?: string }
  ) => void;
  onNavigateDashboard: () => void;
  onNavigateHome: () => void;
}

const ADMIN_WHATSAPP_NUMBER = "6289673686625";

const PACKAGE_OPTIONS = [
  { value: "30_days", label: "1 Bulan (30 Hari)" },
  { value: "60_days", label: "2 Bulan (60 Hari)" },
  { value: "90_days", label: "3 Bulan (90 Hari)" },
  { value: "180_days", label: "6 Bulan (180 Hari)" },
  { value: "365_days", label: "1 Tahun (365 Hari)" },
  { value: "family_30_days", label: "Family Pack (1 Bulan / 6 Akun)" },
] as const;

function resolveInitialPackageLabel(rawPlan?: string): string {
  const clean = (rawPlan || "").trim().toLowerCase();
  if (clean === "family_30_days" || clean.includes("family")) {
    return "Family Pack (1 Bulan / 6 Akun)";
  }
  if (clean === "365_days" || clean.includes("365") || clean.includes("tahun")) {
    return "1 Tahun (365 Hari)";
  }
  if (clean === "180_days" || clean.includes("180") || clean.includes("6 bulan")) {
    return "6 Bulan (180 Hari)";
  }
  if (clean === "90_days" || clean.includes("90") || clean.includes("3 bulan")) {
    return "3 Bulan (90 Hari)";
  }
  if (clean === "60_days" || clean.includes("60") || clean.includes("2 bulan")) {
    return "2 Bulan (60 Hari)";
  }
  return "1 Bulan (30 Hari)";
}

function readConfirmationQueryParams() {
  if (typeof window === "undefined") {
    return {
      status: "",
      email: "",
      whatsapp: "",
      name: "",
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
    whatsapp: (params.get("whatsapp") || params.get("wa") || params.get("phone") || "").trim(),
    name: (params.get("name") || params.get("customer_name") || "").trim(),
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
  authUserName,
  authUserWhatsapp,
  onActivatePass,
  onNavigateDashboard,
  onNavigateHome,
}: PaymentConfirmationPageProps) {
  const queryParams = useMemo(() => readConfirmationQueryParams(), []);
  const pendingCheckout = useMemo(() => readPendingMayarCheckout(), []);

  const detectedAuthEmail = useMemo(() => {
    return (
      queryParams.email ||
      (authUserEmail ? authUserEmail.trim().toLowerCase() : "") ||
      pendingCheckout?.email?.trim().toLowerCase() ||
      galaxyPass?.customerEmail?.trim().toLowerCase() ||
      ""
    );
  }, [authUserEmail, galaxyPass?.customerEmail, pendingCheckout?.email, queryParams.email]);

  const detectedWhatsapp = useMemo(() => {
    const candidates = [
      authUserWhatsapp,
      pendingCheckout?.whatsapp,
      queryParams.whatsapp,
      extractWhatsAppFromInternalEmail(authUserEmail),
      extractWhatsAppFromInternalEmail(pendingCheckout?.email),
      extractWhatsAppFromInternalEmail(queryParams.email),
    ];
    for (const item of candidates) {
      const clean = (item || "").trim().replace(/[\s-]+/g, "");
      if (isValidWhatsApp628(clean)) return clean;
    }
    return "";
  }, [
    authUserEmail,
    authUserWhatsapp,
    pendingCheckout?.email,
    pendingCheckout?.whatsapp,
    queryParams.email,
    queryParams.whatsapp,
  ]);

  const detectedRealMayarEmail = useMemo(() => {
    const queryEmail = queryParams.email;
    if (queryEmail && !isWhatsAppInternalEmail(queryEmail)) return queryEmail;
    const authEmail = (authUserEmail || "").trim().toLowerCase();
    if (authEmail && !isWhatsAppInternalEmail(authEmail)) return authEmail;
    const pendingEmail = (pendingCheckout?.email || "").trim().toLowerCase();
    if (pendingEmail && !isWhatsAppInternalEmail(pendingEmail)) return pendingEmail;
    return "";
  }, [authUserEmail, pendingCheckout?.email, queryParams.email]);

  const detectedName = useMemo(() => {
    return (
      (authUserName || "").trim() ||
      (pendingCheckout?.userName || "").trim() ||
      queryParams.name ||
      ""
    );
  }, [authUserName, pendingCheckout?.userName, queryParams.name]);

  const initialPackageLabel = useMemo(() => {
    return resolveInitialPackageLabel(queryParams.plan || pendingCheckout?.planId);
  }, [pendingCheckout?.planId, queryParams.plan]);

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

  const [buyerName, setBuyerName] = useState(detectedName);
  const [waValue, setWaValue] = useState(detectedWhatsapp);
  const [waConvertedNote, setWaConvertedNote] = useState(false);
  const [packageLabel, setPackageLabel] = useState(initialPackageLabel);
  const [mayarEmailValue, setMayarEmailValue] = useState(detectedRealMayarEmail);
  const [salesPromoName, setSalesPromoName] = useState(initialReferral.partnerName);
  const [detectedReferralCode, setDetectedReferralCode] = useState(initialReferral.code);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [autoActivatedNow, setAutoActivatedNow] = useState(false);
  const hasEditedSalesRef = useRef(false);
  const hasEditedNameRef = useRef(false);
  const hasEditedWaRef = useRef(false);
  const hasEditedEmailRef = useRef(false);

  useEffect(() => {
    if (detectedName && !hasEditedNameRef.current && !buyerName) {
      setBuyerName(detectedName);
    }
  }, [buyerName, detectedName]);

  useEffect(() => {
    if (detectedWhatsapp && !hasEditedWaRef.current && !waValue) {
      setWaValue(detectedWhatsapp);
    }
  }, [detectedWhatsapp, waValue]);

  useEffect(() => {
    if (detectedRealMayarEmail && !hasEditedEmailRef.current && !mayarEmailValue) {
      setMayarEmailValue(detectedRealMayarEmail);
    }
  }, [detectedRealMayarEmail, mayarEmailValue]);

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
    if (hasActivePass || (!detectedAuthEmail && !queryParams.transactionId)) return;
    let cancelled = false;
    void verifyMayarPaymentWithServer({
      planId: queryParams.plan || pendingCheckout?.planId,
      languageCode: pendingCheckout?.languageCode || activeLanguage.code,
      languageName: pendingCheckout?.languageName || activeLanguage.name,
      orderRef: queryParams.orderRef || pendingCheckout?.orderRef,
      startedAt: pendingCheckout?.startedAt,
      transactionId: queryParams.transactionId || undefined,
      email: detectedAuthEmail || undefined,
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
            customerEmail: res.customerEmail || detectedAuthEmail || undefined,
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
    detectedAuthEmail,
    hasActivePass,
    onActivatePass,
    pendingCheckout,
    queryParams.orderRef,
    queryParams.plan,
    queryParams.transactionId,
  ]);

  const cleanWaInput = waValue.trim().replace(/[\s-]+/g, "");
  const waValidation = useMemo(() => {
    if (!cleanWaInput) return null;
    return validateWhatsApp628Input(cleanWaInput);
  }, [cleanWaInput]);

  const cleanMayarEmail = mayarEmailValue.trim().toLowerCase();
  const cleanSalesPromo = salesPromoName.trim();
  const whatsappMessage = buildMayarAdminWaConfirmationMessage({
    name: buyerName,
    whatsapp: waValidation?.valid ? waValidation.normalized : cleanWaInput || "-",
    packageLabel,
    mayarEmail: cleanMayarEmail,
    partnerName: cleanSalesPromo,
  });

  const whatsappUrl =
    buildWhatsAppChatUrl(ADMIN_WHATSAPP_NUMBER, whatsappMessage) ||
    `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;

  const wibInfo = useMemo(() => getCurrentWibTimeInfo(), []);
  const canOpenWhatsApp = Boolean(waValidation?.valid);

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
              Di halaman Mayar Anda tetap bisa memakai email aktif untuk menerima struk. Lengkapi nomor WhatsApp akun Anda (<span className="font-bold text-slate-800">format 628...</span>) di bawah lalu kirim konfirmasi ke Admin agar paket Premium segera diaktifkan.
            </p>
          </div>

          {(hasActivePass || autoActivatedNow) && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
              <Crown className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-emerald-900">
                <p className="font-extrabold">Paket Premium Sudah Aktif</p>
                <p>
                  Akun Anda ({detectedWhatsapp || detectedRealMayarEmail || "sesi aktif"}) sudah berstatus Premium Active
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

          {/* 2. Form Data Konfirmasi (Kunci Aktivasi Nomor WA 628...) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-buyer-name"
                className="flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <User className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Nama Lengkap</span>
              </label>
              <input
                id="confirm-buyer-name"
                type="text"
                value={buyerName}
                onChange={(e) => {
                  hasEditedNameRef.current = true;
                  setBuyerName(e.target.value);
                }}
                maxLength={100}
                placeholder="Contoh: Ari Pratama"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="confirm-wa-number"
                className="flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>No. WA Akun Superlingo (Wajib format 628...)</span>
              </label>
              <input
                id="confirm-wa-number"
                type="tel"
                inputMode="numeric"
                value={waValue}
                onChange={(e) => {
                  hasEditedWaRef.current = true;
                  setWaConvertedNote(false);
                  setWaValue(e.target.value.replace(/[\s-]+/g, ""));
                }}
                placeholder="Contoh: 6289673686625"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />

              {waConvertedNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex items-start gap-2 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Nomor telah disesuaikan ke format <span className="font-bold">628...</span>. Pastikan nomor ini sama dengan nomor yang terdaftar di akun Superlingo Anda.
                  </span>
                </div>
              )}

              {waValidation && !waValidation.valid && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed font-medium">{waValidation.message}</p>
                  </div>
                  {waValidation.suggested628 && (
                    <button
                      type="button"
                      onClick={() => {
                        hasEditedWaRef.current = true;
                        setWaValue(waValidation.suggested628!);
                        setWaConvertedNote(true);
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Ubah ke {waValidation.suggested628}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-package-label"
                className="flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Paket / Durasi</span>
              </label>
              <select
                id="confirm-package-label"
                value={packageLabel}
                onChange={(e) => setPackageLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                {PACKAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-mayar-email"
                className="flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Email di Mayar (Opsional, jika berbeda)</span>
              </label>
              <input
                id="confirm-mayar-email"
                type="email"
                value={mayarEmailValue}
                onChange={(e) => {
                  hasEditedEmailRef.current = true;
                  setMayarEmailValue(e.target.value);
                }}
                placeholder="Contoh: emailstruk@gmail.com"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <p className="text-[11px] text-slate-500">
                Boleh dikosongkan. Jika Anda memakai email aktif di Mayar untuk menerima struk, isi agar admin mudah mencocokkan bukti bayar.
              </p>
            </div>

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

          {/* 4. Tombol Utama Konfirmasi Admin via WhatsApp */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 leading-relaxed">
              <p className="font-semibold text-slate-700 mb-1.5">Format pesan otomatis:</p>
              <pre className="whitespace-pre-wrap font-sans text-slate-800 break-words leading-relaxed">
                {whatsappMessage}
              </pre>
            </div>

            {canOpenWhatsApp ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-extrabold border-b-4 border-[#166534] active:translate-y-0.5 transition-all flex items-center justify-center gap-2.5"
              >
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span>Konfirmasi Admin via WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => document.getElementById("confirm-wa-number")?.focus()}
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Isi No. WA Akun (628...) untuk Lanjut ke WhatsApp</span>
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
