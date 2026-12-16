import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { getMayarPlan, resolvePlanFromAmountAndHint } from "../../shared/mayar";
import {
  MayarVerificationError,
  verifyMayarPaymentWithServer,
  type MayarVerificationErrorKind,
} from "../services/userAccountService";
import type { GalaxyPass, LanguageItem } from "../types";
import { AppFooter } from "./AppFooter";
import { clearPendingMayarCheckout, readPendingMayarCheckout } from "./CheckoutModal";

interface PaymentSuccessPageProps {
  activeLanguage: LanguageItem;
  hasActivePass: boolean;
  galaxyPass: GalaxyPass | null;
  authUserEmail?: string | null;
  isAuthenticated: boolean;
  onActivatePass: (
    pass: GalaxyPass,
    mayarMeta?: { mayarTransactionId?: string; mayarCustomerId?: string }
  ) => void;
  onNavigateDashboard: () => void;
  onNavigateLearn: () => void;
  onOpenCheckout: () => void;
  onOpenPaymentConfirmation?: () => void;
}

type VerificationViewState =
  | "checking"
  | "activated"
  | "pending"
  | "failed"
  | "error";

interface ParsedReturnParams {
  rawStatus: string;
  isExplicitNegative: boolean;
  transactionId?: string;
  orderRef?: string;
  email: string;
  phone: string;
  planHint?: string;
  amount: number;
}

function parseMayarReturnParams(): ParsedReturnParams {
  if (typeof window === "undefined") {
    return {
      rawStatus: "",
      isExplicitNegative: false,
      email: "",
      phone: "",
      amount: 0,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const rawStatus = (
    params.get("mayar_status") ||
    params.get("payment_status") ||
    params.get("status") ||
    params.get("payment") ||
    ""
  )
    .trim()
    .toLowerCase();

  const isExplicitNegative =
    rawStatus === "failed" ||
    rawStatus === "expired" ||
    rawStatus === "canceled" ||
    rawStatus === "cancelled" ||
    rawStatus === "unpaid";

  const transactionId =
    (
      params.get("transaction_id") ||
      params.get("tx_id") ||
      params.get("invoice_id") ||
      params.get("payment_id") ||
      params.get("id") ||
      ""
    ).trim() || undefined;

  const orderRef =
    (params.get("order_ref") || params.get("order_id") || params.get("ref") || "").trim() ||
    undefined;

  const email = (
    params.get("email") ||
    params.get("customer_email") ||
    ""
  )
    .trim()
    .toLowerCase();

  const phone = (
    params.get("whatsapp") ||
    params.get("phone") ||
    params.get("mobile") ||
    ""
  ).trim();

  const planHint =
    (params.get("plan_id") || params.get("plan") || "").trim() || undefined;

  const rawAmount = Number(params.get("amount") || params.get("nominal") || 0);
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? Math.round(rawAmount) : 0;

  return {
    rawStatus,
    isExplicitNegative,
    transactionId,
    orderRef,
    email,
    phone,
    planHint,
    amount,
  };
}

export function PaymentSuccessPage({
  activeLanguage,
  hasActivePass,
  galaxyPass,
  authUserEmail,
  isAuthenticated,
  onActivatePass,
  onNavigateDashboard,
  onNavigateLearn,
  onOpenCheckout,
  onOpenPaymentConfirmation,
}: PaymentSuccessPageProps) {
  const initialParams = useMemo(() => parseMayarReturnParams(), []);
  const pendingCheckout = useMemo(() => readPendingMayarCheckout(), []);

  const initialEmail =
    initialParams.email ||
    pendingCheckout?.email ||
    (authUserEmail ? authUserEmail.trim().toLowerCase() : "");

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [viewState, setViewState] = useState<VerificationViewState>(() => {
    if (initialParams.isExplicitNegative) return "failed";
    if (hasActivePass && galaxyPass) return "activated";
    return "checking";
  });
  const [statusMessage, setStatusMessage] = useState<string>(() => {
    if (initialParams.isExplicitNegative) {
      return "Pembayaran di Mayar belum selesai atau dibatalkan.";
    }
    if (hasActivePass && galaxyPass) {
      return `${galaxyPass.planLabel || "Superlingo Pass"} sudah aktif di akun Anda.`;
    }
    return "Memverifikasi status transaksi Mayar secara otomatis...";
  });
  const [needsEmailInput, setNeedsEmailInput] = useState(false);
  const [errorKind, setErrorKind] = useState<MayarVerificationErrorKind | null>(null);
  const [supabaseSynced, setSupabaseSynced] = useState<boolean | null>(null);
  const [redirectSeconds, setRedirectSeconds] = useState<number | null>(() =>
    hasActivePass && galaxyPass ? 3 : null
  );
  const [autoRedirectPaused, setAutoRedirectPaused] = useState(false);

  const verifyInFlightRef = useRef(false);
  const hasAutoCheckedRef = useRef(false);

  const runVerification = useCallback(
    async (overrideEmail?: string) => {
      if (verifyInFlightRef.current) return;
      verifyInFlightRef.current = true;
      setErrorKind(null);
      setViewState("checking");
      setStatusMessage("Memeriksa konfirmasi pembayaran dari Mayar...");

      const targetEmail = (overrideEmail ?? emailInput).trim().toLowerCase();
      const guessedPlanId = initialParams.planHint
        ? getMayarPlan(initialParams.planHint).id
        : initialParams.amount > 0
          ? resolvePlanFromAmountAndHint(initialParams.amount, initialParams.planHint || "")
          : pendingCheckout?.planId;

      const targetLangCode = pendingCheckout?.languageCode || activeLanguage.code;
      const targetLangName = pendingCheckout?.languageName || activeLanguage.name;
      const targetOrderRef = initialParams.orderRef || pendingCheckout?.orderRef;

      try {
        const result = await verifyMayarPaymentWithServer({
          planId: guessedPlanId,
          languageCode: targetLangCode,
          languageName: targetLangName,
          orderRef: targetOrderRef,
          startedAt: pendingCheckout?.startedAt,
          transactionId: initialParams.transactionId,
          email: targetEmail || undefined,
          timeoutMs: 8000,
        });

        if (result.status === "paid") {
          clearPendingMayarCheckout();
          const activatedPlan = getMayarPlan(result.planId || guessedPlanId || "30_days");
          const pass: GalaxyPass = {
            active: true,
            languageCode: result.languageCode || targetLangCode,
            languageName: result.languageName || targetLangName,
            activatedAt: result.activatedAt || Date.now(),
            expiresAt:
              result.expiresAt ||
              Date.now() + activatedPlan.durationDays * 24 * 60 * 60 * 1000,
            orderRef: result.orderRef || targetOrderRef || "MAYAR",
            paymentMethod: "Mayar",
            customerEmail:
              (result.customerEmail || targetEmail || authUserEmail || "").trim().toLowerCase() ||
              undefined,
            planId: activatedPlan.id,
            planLabel: result.plan || activatedPlan.label,
            durationDays: result.durationDays || activatedPlan.durationDays,
            priceIdr: result.priceIdr || activatedPlan.priceIdr,
            familyRole:
              result.familyRole ||
              (activatedPlan.id === "family_30_days" ? "family_master" : undefined),
            familyMasterEmail: result.familyMasterEmail,
          };

          if (result.customerEmail && !targetEmail) {
            setEmailInput(result.customerEmail);
          }

          onActivatePass(pass, {
            mayarTransactionId: result.mayarTransactionId,
            mayarCustomerId: result.mayarCustomerId,
          });
          setSupabaseSynced(Boolean(result.supabaseSynced));
          setNeedsEmailInput(false);
          setErrorKind(null);
          setViewState("activated");
          setStatusMessage(
            `${activatedPlan.label} (${activatedPlan.priceLabel}) berhasil dikonfirmasi${
              result.supabaseSynced ? " & tersimpan di Supabase" : ""
            } dan langsung aktif!`
          );
          setRedirectSeconds(3);
          return;
        }

        setNeedsEmailInput(Boolean(result.needsEmail) || !targetEmail);
        setErrorKind(null);
        setViewState("pending");
        setStatusMessage(
          result.message ||
            "Pembayaran belum tercatat lunas di Mayar. Jika baru saja menyelesaikan transaksi, tunggu beberapa detik lalu klik Periksa Lagi."
        );
      } catch (err) {
        setViewState("error");
        setErrorKind(
          err instanceof MayarVerificationError ? err.kind : "server"
        );
        setStatusMessage(
          err instanceof Error
            ? err.message
            : "Gagal memeriksa status pembayaran ke server. Silakan coba lagi."
        );
      } finally {
        verifyInFlightRef.current = false;
      }
    },
    [
      activeLanguage.code,
      activeLanguage.name,
      emailInput,
      initialParams.amount,
      initialParams.orderRef,
      initialParams.planHint,
      initialParams.transactionId,
      onActivatePass,
      pendingCheckout,
    ]
  );

  useEffect(() => {
    if (initialParams.isExplicitNegative) return;
    if (hasActivePass && galaxyPass) {
      setViewState("activated");
      setStatusMessage(`${galaxyPass.planLabel || "Superlingo Pass"} sudah aktif di perangkat ini.`);
      setRedirectSeconds((prev) => (prev === null ? 3 : prev));
      return;
    }
    if (hasAutoCheckedRef.current) return;
    hasAutoCheckedRef.current = true;

    if (!initialEmail && !initialParams.transactionId && !isAuthenticated) {
      setViewState("pending");
      setNeedsEmailInput(true);
      setStatusMessage(
        "Masukkan email yang Anda gunakan saat membayar di Mayar untuk memeriksa status pembayaran dan mengaktifkan paket."
      );
      return;
    }

    void runVerification(initialEmail);
  }, [
    galaxyPass,
    hasActivePass,
    initialEmail,
    initialParams.isExplicitNegative,
    initialParams.transactionId,
    isAuthenticated,
    runVerification,
  ]);

  // Countdown redirect once activated
  useEffect(() => {
    if (viewState !== "activated" || autoRedirectPaused || redirectSeconds === null) {
      return;
    }
    if (redirectSeconds <= 0) {
      onNavigateDashboard();
      return;
    }
    const timer = window.setTimeout(() => {
      setRedirectSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoRedirectPaused, onNavigateDashboard, redirectSeconds, viewState]);

  const handleManualEmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = emailInput.trim().toLowerCase();
    if (!clean && !initialParams.transactionId) {
      setStatusMessage("Masukkan alamat email yang Anda gunakan saat membayar di Mayar.");
      return;
    }
    void runVerification(clean);
  };

  const activeExpiryFormatted =
    galaxyPass?.expiresAt && galaxyPass.expiresAt > Date.now()
      ? new Date(galaxyPass.expiresAt).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : null;

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-slate-900 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/1796017701864_ec9fc373.jpg"
              alt="Superlingo"
              className="w-10 h-10 rounded-xl object-contain mix-blend-multiply"
            />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-sky-600">
                Superlingo · Konfirmasi Mayar
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {viewState === "activated"
                  ? "Pembayaran Berhasil & Paket Aktif!"
                  : viewState === "failed"
                    ? "Pembayaran Belum Selesai"
                    : viewState === "error"
                      ? "Kendala Cek Status Pembayaran"
                      : viewState === "checking"
                        ? "Memverifikasi Pembayaran..."
                        : "Konfirmasi Aktivasi Paket"}
              </h1>
            </div>
          </div>
        </div>

        {viewState === "checking" && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 flex items-start gap-3.5">
            <Loader2 className="w-6 h-6 text-sky-600 animate-spin shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">{statusMessage}</p>
              <p className="text-xs text-slate-600">
                Proses ini berlangsung otomatis dan cepat tanpa perlu konfirmasi admin.
              </p>
            </div>
          </div>
        )}

        {viewState === "activated" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-extrabold text-emerald-900">
                    {galaxyPass?.planLabel || "Superlingo Pass"} · Status AKTIF
                  </p>
                  <p className="text-xs text-emerald-800 leading-relaxed">{statusMessage}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-emerald-200/70 text-xs">
                <div className="rounded-xl bg-white/80 px-3 py-2">
                  <p className="text-slate-500">Status Paket</p>
                  <p className="font-extrabold text-emerald-700 flex items-center gap-1 mt-0.5">
                    <Crown className="w-3.5 h-3.5" />
                    <span>
                      {supabaseSynced ? "Aktif · Supabase Synced" : "Aktif Penuh"}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-white/80 px-3 py-2">
                  <p className="text-slate-500">Berlaku Hingga</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {activeExpiryFormatted || "Aktif"}
                  </p>
                </div>
                {galaxyPass?.orderRef && (
                  <div className="rounded-xl bg-white/80 px-3 py-2 sm:col-span-2">
                    <p className="text-slate-500">Referensi / Transaksi</p>
                    <p className="font-semibold text-slate-800 mt-0.5 break-all">
                      {galaxyPass.orderRef}
                      {initialParams.transactionId ? ` · ${initialParams.transactionId}` : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {redirectSeconds !== null && !autoRedirectPaused && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                  Mengalihkan otomatis ke Dashboard dalam {redirectSeconds} detik...
                </span>
                <button
                  type="button"
                  onClick={() => setAutoRedirectPaused(true)}
                  className="text-sky-700 hover:text-sky-900 underline font-bold cursor-pointer"
                >
                  Tahan
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAutoRedirectPaused(true);
                  onNavigateDashboard();
                }}
                className="flex-1 h-12 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Buka Dashboard Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoRedirectPaused(true);
                  onNavigateLearn();
                }}
                className="h-12 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold inline-flex items-center justify-center cursor-pointer"
              >
                Mulai Belajar
              </button>
            </div>
          </div>
        )}

        {(viewState === "pending" || viewState === "error" || viewState === "failed") && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                viewState === "failed" || viewState === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
                <p className="font-bold">
                  {viewState === "failed"
                    ? "Transaksi belum berstatus lunas"
                    : viewState === "error"
                      ? errorKind === "network"
                        ? "Koneksi jaringan ke server terputus"
                        : errorKind === "timeout"
                          ? "Server verifikasi lambat / timeout"
                          : "Respons API verifikasi tidak valid"
                      : "Menunggu sinkronisasi pembayaran"}
                </p>
                <p>{statusMessage}</p>
              </div>
            </div>

            {viewState !== "failed" && (
              <form onSubmit={handleManualEmailSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="mayar-verify-email"
                    className="block text-xs font-bold text-slate-700"
                  >
                    {needsEmailInput
                      ? "Email Pembayaran di Mayar"
                      : "Email yang digunakan saat bayar di Mayar"}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="mayar-verify-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="contoh: nama@gmail.com"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Periksa &amp; Aktifkan Paket</span>
                </button>
              </form>
            )}

            {onOpenPaymentConfirmation && viewState !== "failed" && (
              <button
                type="button"
                onClick={onOpenPaymentConfirmation}
                className="w-full h-11 px-4 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Konfirmasi Pembayaran ke Admin via WhatsApp</span>
              </button>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {viewState === "failed" && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateLearn();
                    onOpenCheckout();
                  }}
                  className="flex-1 h-11 px-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center cursor-pointer"
                >
                  Pilih Paket &amp; Bayar Ulang
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="flex-1 h-11 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold inline-flex items-center justify-center cursor-pointer"
              >
                Ke Dashboard
              </button>
              <button
                type="button"
                onClick={onNavigateLearn}
                className="flex-1 h-11 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold inline-flex items-center justify-center cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        )}

        {(initialParams.transactionId || initialParams.orderRef || initialParams.phone) && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-[11px] text-slate-600 space-y-1">
            {initialParams.orderRef && (
              <p>
                Order Ref: <span className="font-semibold text-slate-800">{initialParams.orderRef}</span>
              </p>
            )}
            {initialParams.transactionId && (
              <p>
                ID Transaksi:{" "}
                <span className="font-semibold text-slate-800">{initialParams.transactionId}</span>
              </p>
            )}
            {initialParams.phone && (
              <p>
                WhatsApp: <span className="font-semibold text-slate-800">{initialParams.phone}</span>
              </p>
            )}
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 text-center">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Verifikasi pembayaran resmi terhubung ke Mayar &amp; Supabase Superlingo</span>
        </p>
        </div>
      </div>
      <AppFooter />
    </div>
  );
}
