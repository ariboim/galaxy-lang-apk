import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MessageCircle,
  ShieldAlert,
  Smartphone,
  User as UserIcon,
  UserPlus,
  X,
} from "lucide-react";
import {
  extractWhatsAppFromInternalEmail,
  resolveLoginIdentifier,
  validateWhatsApp628Input,
  whatsappToInternalEmail,
  type WhatsAppValidationResult,
} from "../../shared/whatsapp";
import {
  BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
  extractFirebaseErrorDetails,
  isBlockedOrDeletedError,
  loginWithEmailPassword,
  loginWithGoogleAccount,
  loginWithGoogleRedirect,
  mapFirebaseAuthError,
  mapPasswordResetError,
  registerWithEmailPassword,
  requestPasswordResetEmail,
} from "../services/userAccountService";
import { readCapturedReferral } from "../utils/affiliateReferral";

const ADMIN_WHATSAPP_NUMBER = "6289673686625";

interface BlockedAccountAlertInfo {
  message: string;
  email?: string;
}

interface AuthSectionProps {
  externalError?: string | null;
  onClearExternalError?: () => void;
  blockedNotice?: BlockedAccountAlertInfo | null;
  onDismissBlockedNotice?: () => void;
  onBlockedAccount?: (message: string, email?: string) => void;
  checkingRedirect?: boolean;
  onAuthSuccess?: () => void;
  onReRegistered?: () => void;
}

type AuthMode = "login" | "signup";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SHOW_GOOGLE_AUTH_OPTION = false;

export function AuthSection({
  externalError = null,
  onClearExternalError,
  blockedNotice = null,
  onDismissBlockedNotice,
  onBlockedAccount,
  checkingRedirect = false,
  onAuthSuccess,
  onReRegistered,
}: AuthSectionProps) {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [fullName, setFullName] = useState("");
  const [whatsappInput, setWhatsappInput] = useState("");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [waWarning, setWaWarning] = useState<WhatsAppValidationResult | null>(null);
  const [waConvertedNotice, setWaConvertedNotice] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [showForgotPasswordBox, setShowForgotPasswordBox] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [showGoogleRedirectAction, setShowGoogleRedirectAction] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [localBlockedModal, setLocalBlockedModal] =
    useState<BlockedAccountAlertInfo | null>(null);

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;
  const displayedError = errorMessage || externalError;
  const activeIdentifierLabel =
    mode === "signup" ? whatsappInput.trim() : loginIdentifier.trim();

  const activeBlockedModal: BlockedAccountAlertInfo | null =
    blockedNotice ||
    localBlockedModal ||
    (displayedError && isBlockedOrDeletedError(new Error(displayedError))
      ? {
          message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
          email: activeIdentifierLabel || undefined,
        }
      : null);

  const adminWhatsAppUrl = (() => {
    const rawAccount = activeBlockedModal?.email || "";
    const waDisplay = extractWhatsAppFromInternalEmail(rawAccount) || rawAccount;
    const accountEmailText = waDisplay ? ` (${waDisplay})` : "";
    const text = `Halo Admin Superlingo, akun saya${accountEmailText} saat ini muncul pesan terblokir / terhapus saat mencoba masuk. Mohon bantuannya untuk pengecekan akun. Terima kasih.`;
    return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  })();

  const adminResetPasswordWaUrl = (() => {
    const cleanId = loginIdentifier.trim();
    const text = `Halo Admin Superlingo, saya lupa password akun saya dengan nomor WhatsApp ${cleanId || "(isi nomor 628...)"}. Mohon dibantu reset password. Terima kasih.`;
    return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  })();

  const handleCloseBlockedModal = () => {
    setLocalBlockedModal(null);
    onDismissBlockedNotice?.();
    if (errorMessage && isBlockedOrDeletedError(new Error(errorMessage))) {
      setErrorMessage(null);
    }
    if (externalError && isBlockedOrDeletedError(new Error(externalError))) {
      onClearExternalError?.();
    }
  };

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
    setWaWarning(null);
    setWaConvertedNotice(null);
    setLocalBlockedModal(null);
    setShowForgotPasswordBox(false);
    setShowGoogleRedirectAction(false);
    onClearExternalError?.();
    onDismissBlockedNotice?.();
  };

  const handleWhatsappSignupChange = (val: string) => {
    setWhatsappInput(val);
    setWaConvertedNotice(null);
    if (errorMessage) setErrorMessage(null);

    const trimmed = val.trim();
    if (!trimmed) {
      setWaWarning(null);
      return;
    }

    const check = validateWhatsApp628Input(trimmed);
    if (!check.valid) {
      setWaWarning(check);
    } else {
      setWaWarning(null);
    }
  };

  const handleLoginIdentifierChange = (val: string) => {
    setLoginIdentifier(val);
    setWaConvertedNotice(null);
    if (errorMessage) setErrorMessage(null);

    const trimmed = val.trim();
    if (!trimmed || trimmed.includes("@")) {
      setWaWarning(null);
      return;
    }

    // Only show polite 628 warning immediately if user starts with 08, +, spaces, dashes, or non-digits
    if (
      trimmed.startsWith("08") ||
      trimmed.startsWith("+") ||
      /[^\d]/.test(trimmed) ||
      (trimmed.length >= 3 && !trimmed.startsWith("628"))
    ) {
      const check = validateWhatsApp628Input(trimmed);
      setWaWarning(check.valid ? null : check);
    } else {
      setWaWarning(null);
    }
  };

  const handleConvertSuggested628 = (suggested: string) => {
    if (mode === "signup") {
      setWhatsappInput(suggested);
    } else {
      setLoginIdentifier(suggested);
    }
    setWaWarning(null);
    setErrorMessage(null);
    setWaConvertedNotice(
      `Nomor telah diubah ke format 628 (${suggested}). Mohon selalu gunakan awalan 628 agar komunikasi dengan tim dan Team Leader berjalan lancar.`
    );
  };

  const sendPasswordResetRequest = async (rawEmail: string) => {
    const trimmed = rawEmail.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setForgotEmail(trimmed);
      setShowForgotPasswordBox(true);
      setErrorMessage(
        trimmed
          ? "Format email tidak valid. Masukkan alamat email akun yang benar (contoh: nama@domain.com)."
          : "Masukkan alamat email akun Anda untuk menerima tautan reset password."
      );
      return;
    }

    setErrorMessage(null);
    setInfoMessage(null);
    onClearExternalError?.();
    setResettingPassword(true);
    try {
      await requestPasswordResetEmail(trimmed);
      setLoginIdentifier(trimmed);
      setForgotEmail(trimmed);
      setShowForgotPasswordBox(false);
      setInfoMessage(
        `Tautan reset password telah dikirim ke ${trimmed}. Silakan periksa kotak masuk (Inbox) atau folder Spam Anda.`
      );
    } catch (err) {
      setErrorMessage(mapPasswordResetError(err));
    } finally {
      setResettingPassword(false);
    }
  };

  const handleForgotPasswordClick = () => {
    if (submitting || googleSubmitting || resettingPassword) return;
    const trimmed = loginIdentifier.trim();
    if (EMAIL_REGEX.test(trimmed) && !extractWhatsAppFromInternalEmail(trimmed)) {
      void sendPasswordResetRequest(trimmed);
      return;
    }
    setErrorMessage(null);
    setInfoMessage(null);
    onClearExternalError?.();
    setForgotEmail(trimmed.includes("@") ? trimmed : "");
    setShowForgotPasswordBox(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    onClearExternalError?.();

    const trimmedName = fullName.trim();

    if (mode === "signup") {
      if (trimmedName.length < 2) {
        setErrorMessage("Nama Lengkap minimal terdiri dari 2 karakter.");
        return;
      }

      const waCheck = validateWhatsApp628Input(whatsappInput);
      if (!waCheck.valid) {
        setWaWarning(waCheck);
        setWaConvertedNotice(null);
        return;
      }
      setWaWarning(null);

      if (password.length < 6) {
        setErrorMessage("Kata sandi minimal 6 karakter.");
        return;
      }

      const internalEmail = whatsappToInternalEmail(waCheck.normalized);
      const referredByCode = readCapturedReferral() || undefined;

      setSubmitting(true);
      try {
        const regRes = await registerWithEmailPassword({
          fullName: trimmedName,
          email: internalEmail,
          whatsapp: waCheck.normalized,
          password,
          referredByCode,
        });
        if (regRes.reRegistered) {
          onReRegistered?.();
        }
        onAuthSuccess?.();
      } catch (err) {
        if (isBlockedOrDeletedError(err)) {
          setLocalBlockedModal({
            message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
            email: waCheck.normalized,
          });
          setErrorMessage(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
          onBlockedAccount?.(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE, waCheck.normalized);
        } else {
          setErrorMessage(mapFirebaseAuthError(err));
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login mode: supports WhatsApp 628... OR existing email accounts seamlessly
    const resolved = resolveLoginIdentifier(loginIdentifier);
    if (!resolved.ok) {
      setWaWarning(resolved.validation);
      setWaConvertedNotice(null);
      return;
    }
    if (!resolved.isWhatsAppLogin && !EMAIL_REGEX.test(resolved.email)) {
      setErrorMessage("Masukkan nomor WhatsApp (awalan 628) atau alamat email yang valid.");
      return;
    }
    setWaWarning(null);

    if (password.length < 6) {
      setErrorMessage("Kata sandi minimal 6 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmailPassword({
        email: resolved.email,
        password,
      });
      onAuthSuccess?.();
    } catch (err) {
      if (isBlockedOrDeletedError(err)) {
        const displayId = resolved.whatsapp || resolved.email;
        setLocalBlockedModal({
          message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
          email: displayId,
        });
        setErrorMessage(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
        onBlockedAccount?.(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE, displayId);
      } else {
        setErrorMessage(mapFirebaseAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setShowGoogleRedirectAction(false);
    onClearExternalError?.();
    setGoogleSubmitting(true);
    const intent = mode === "signup" ? "register" : "login";
    try {
      const result = await loginWithGoogleAccount(intent);
      if (result.redirecting) {
        setInfoMessage("Mengalihkan ke halaman pemilihan akun Google/Gmail...");
        return;
      }
      if (result.reRegistered) {
        onReRegistered?.();
      }
      onAuthSuccess?.();
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Google login failed:", { code, message, error: err });
      if (isBlockedOrDeletedError(err)) {
        const cleanId = activeIdentifierLabel || undefined;
        setLocalBlockedModal({
          message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
          email: cleanId,
        });
        setErrorMessage(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
        onBlockedAccount?.(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE, cleanId);
      } else {
        const mapped = mapFirebaseAuthError(err);
        setErrorMessage(mapped);
        setShowGoogleRedirectAction(true);
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setErrorMessage(null);
    setInfoMessage("Mengalihkan ke halaman pemilihan akun Google...");
    onClearExternalError?.();
    setGoogleSubmitting(true);
    const intent = mode === "signup" ? "register" : "login";
    try {
      await loginWithGoogleRedirect(intent);
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Google redirect login failed:", {
        code,
        message,
        error: err,
      });
      setInfoMessage(null);
      if (isBlockedOrDeletedError(err)) {
        const cleanId = activeIdentifierLabel || undefined;
        setLocalBlockedModal({
          message: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
          email: cleanId,
        });
        setErrorMessage(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
        onBlockedAccount?.(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE, cleanId);
      } else {
        setErrorMessage(mapFirebaseAuthError(err));
      }
      setGoogleSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 space-y-6">
      {activeBlockedModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="superlingo-blocked-account-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-rose-600 uppercase tracking-wide">
                    Peringatan Akses Akun
                  </p>
                  <h2
                    id="superlingo-blocked-account-title"
                    className="text-lg font-extrabold text-slate-900"
                  >
                    Akses Masuk Ditolak
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseBlockedModal}
                aria-label="Tutup peringatan akun terblokir"
                className="min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 space-y-2">
              <p className="text-sm font-bold text-rose-900 leading-relaxed">
                {activeBlockedModal.message}
              </p>
              {activeBlockedModal.email && (
                <p className="text-xs font-medium text-rose-700 break-all">
                  Akun: {extractWhatsAppFromInternalEmail(activeBlockedModal.email) || activeBlockedModal.email}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={adminWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Hubungi Admin via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleCloseBlockedModal}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-bold text-sky-700">Akun &amp; Dashboard Personal</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
          {mode === "signup"
            ? "Buat Akun Belajar Superlingo"
            : "Masuk ke Dashboard Superlingo"}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {mode === "signup"
            ? "Daftar sekarang untuk langsung membuka 1x Free Trial belajar bahasa serta menyimpan progres, jam latihan, dan skor Anda."
            : "Lanjutkan progres belajar pribadi Anda menggunakan nomor WhatsApp (628...) atau email yang sudah terdaftar."}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-2xl">
        <button
          type="button"
          onClick={() => handleModeSwitch("signup")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            mode === "signup"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          <span>Daftar Akun</span>
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch("login")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            mode === "login"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <LogIn className="w-4 h-4 shrink-0" />
          <span>Masuk (Login)</span>
        </button>
      </div>

      {checkingRedirect && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-xs sm:text-sm font-medium text-sky-800 flex items-center gap-2.5">
          <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
          <span>Memeriksa status login Google Anda...</span>
        </div>
      )}

      {infoMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm font-medium text-emerald-800">
          {infoMessage}
        </div>
      )}

      {displayedError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-medium text-rose-700 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayedError}</span>
          </div>
          {SHOW_GOOGLE_AUTH_OPTION && showGoogleRedirectAction && !isInIframe && (
            <button
              type="button"
              onClick={handleGoogleRedirectLogin}
              disabled={googleSubmitting}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-100/60 text-rose-800 text-xs font-bold transition-colors cursor-pointer"
            >
              Coba Lanjutkan dengan Google (Mode Redirect Halaman Penuh)
            </button>
          )}
          {SHOW_GOOGLE_AUTH_OPTION &&
            showGoogleRedirectAction &&
            isInIframe &&
            typeof window !== "undefined" && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center min-h-[40px] px-3.5 py-2.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-100/60 text-rose-800 text-xs font-bold transition-colors"
              >
                Buka di Tab Browser Penuh untuk Login Google
              </a>
            )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === "signup" && (
          <div className="space-y-1.5">
            <label
              htmlFor="superlingo-full-name"
              className="block text-xs font-bold text-slate-700"
            >
              Nama Lengkap
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="superlingo-full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Ari Pratama"
                maxLength={100}
                required
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor={mode === "signup" ? "superlingo-auth-whatsapp" : "superlingo-auth-login-id"}
            className="block text-xs font-bold text-slate-700"
          >
            {mode === "signup" ? "Nomor WhatsApp" : "Nomor WhatsApp / Email"}
          </label>
          <div className="relative">
            {mode === "signup" ? (
              <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            ) : (
              <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            {mode === "signup" ? (
              <input
                id="superlingo-auth-whatsapp"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={whatsappInput}
                onChange={(e) => handleWhatsappSignupChange(e.target.value)}
                placeholder="Contoh: 6289673686625"
                maxLength={24}
                required
                aria-invalid={Boolean(waWarning)}
                aria-describedby={waWarning ? "superlingo-wa-warning-card" : undefined}
                className={`w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl border bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums ${
                  waWarning
                    ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/20"
                    : "border-slate-200 focus:border-sky-500 focus:ring-sky-500/20"
                }`}
              />
            ) : (
              <input
                id="superlingo-auth-login-id"
                type="text"
                autoComplete="username"
                value={loginIdentifier}
                onChange={(e) => handleLoginIdentifierChange(e.target.value)}
                placeholder="Contoh: 6289673686625 atau nama@email.com"
                maxLength={200}
                required
                aria-invalid={Boolean(waWarning)}
                aria-describedby={waWarning ? "superlingo-wa-warning-card" : undefined}
                className={`w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl border bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 text-sm text-slate-900 placeholder:text-slate-400 ${
                  waWarning
                    ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/20"
                    : "border-slate-200 focus:border-sky-500 focus:ring-sky-500/20"
                }`}
              />
            )}
          </div>

          {!waWarning && !waConvertedNotice && mode === "signup" && (
            <p className="text-[11px] font-medium text-slate-500">
              Wajib format internasional diawali <strong className="text-slate-700">628</strong> (10–15 digit angka, tanpa spasi atau tanda &ldquo;+&rdquo;).
            </p>
          )}

          {waWarning && (
            <div
              id="superlingo-wa-warning-card"
              role="alert"
              className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 sm:p-4 space-y-2.5 text-amber-950"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-extrabold text-amber-900">
                    Periksa Format Nomor WhatsApp
                  </p>
                  <p className="text-xs font-medium text-amber-900/90 leading-relaxed">
                    {waWarning.message}
                  </p>
                </div>
              </div>
              {waWarning.suggested628 && (
                <button
                  type="button"
                  onClick={() => handleConvertSuggested628(waWarning.suggested628!)}
                  className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 active:translate-y-0.5 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer tabular-nums"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Ubah ke {waWarning.suggested628}</span>
                </button>
              )}
            </div>
          )}

          {waConvertedNotice && !waWarning && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{waConvertedNotice}</p>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="superlingo-auth-password"
              className="block text-xs font-bold text-slate-700"
            >
              Password
            </label>
            {mode === "login" && (
              <button
                type="button"
                onClick={handleForgotPasswordClick}
                disabled={submitting || googleSubmitting || resettingPassword}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 disabled:opacity-60 cursor-pointer inline-flex items-center gap-1"
              >
                {resettingPassword && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>{resettingPassword ? "Mengirim..." : "Lupa Password?"}</span>
              </button>
            )}
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="superlingo-auth-password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              minLength={6}
              required
              className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900 placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || googleSubmitting || resettingPassword}
          className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-extrabold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : mode === "signup" ? (
            <UserPlus className="w-4 h-4" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          <span>
            {mode === "signup" ? "Daftar Sekarang" : "Masuk ke Dashboard"}
          </span>
        </button>
      </form>

      {mode === "login" && showForgotPasswordBox && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-slate-900">
              Reset Password Akun
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Untuk akun berbasis <strong>nomor WhatsApp (628...)</strong>, silakan hubungi Admin via WhatsApp untuk bantuan reset password. Untuk akun lama berbasis email, masukkan email Anda di bawah.
            </p>
          </div>

          <a
            href={adminResetPasswordWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Minta Bantuan Reset Password via Admin WA</span>
          </a>

          <div className="relative pt-1">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none mt-0.5" />
            <input
              id="superlingo-reset-email"
              type="email"
              autoComplete="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void sendPasswordResetRequest(forgotEmail);
                }
              }}
              placeholder="Atau masukkan email lama: nama@email.com"
              maxLength={200}
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void sendPasswordResetRequest(forgotEmail)}
              disabled={resettingPassword || submitting}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {resettingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {resettingPassword ? "Mengirim Tautan..." : "Kirim Tautan Reset Email"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForgotPasswordBox(false);
                setErrorMessage(null);
              }}
              disabled={resettingPassword}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {SHOW_GOOGLE_AUTH_OPTION && (
        <>
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-xs font-semibold text-slate-400">
              atau lanjutkan dengan
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={submitting || googleSubmitting || checkingRedirect}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {googleSubmitting || checkingRedirect ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            )}
            <span>Lanjutkan dengan Google</span>
          </button>
        </>
      )}
    </section>
  );
}
