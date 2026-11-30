import { useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import type { WelcomeEmailResult } from "../types";
import {
  extractFirebaseErrorDetails,
  loginWithEmailPassword,
  loginWithGoogleAccount,
  loginWithGoogleRedirect,
  logoutUserAccount,
  mapFirebaseAuthError,
  registerWithEmailPassword,
  resendVerificationEmail,
} from "../services/userAccountService";

interface AuthSectionProps {
  pendingVerificationUser: User | null;
  pendingGoogleActivationUser?: User | null;
  activationEmailResult?: WelcomeEmailResult | null;
  activationEmailSentFlag?: boolean;
  activatingAccount?: boolean;
  externalError?: string | null;
  onClearExternalError?: () => void;
  checkingRedirect?: boolean;
  onVerificationRefreshed: () => Promise<void>;
  onRefreshGoogleActivation?: () => Promise<boolean>;
  onResendGoogleActivation?: () => Promise<WelcomeEmailResult | null>;
  onAuthSuccess?: () => void;
}

type AuthMode = "login" | "signup";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthSection({
  pendingVerificationUser,
  pendingGoogleActivationUser = null,
  activationEmailResult = null,
  activationEmailSentFlag = false,
  activatingAccount = false,
  externalError = null,
  onClearExternalError,
  checkingRedirect = false,
  onVerificationRefreshed,
  onRefreshGoogleActivation,
  onResendGoogleActivation,
  onAuthSuccess,
}: AuthSectionProps) {
  const [mode, setMode] = useState<AuthMode>("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [showGoogleRedirectAction, setShowGoogleRedirectAction] = useState(false);
  const [resending, setResending] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [welcomeStatus, setWelcomeStatus] = useState<WelcomeEmailResult | null>(null);

  const isInIframe = typeof window !== "undefined" && window.self !== window.top;
  const displayedError = errorMessage || externalError;

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
    setShowGoogleRedirectAction(false);
    onClearExternalError?.();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (mode === "signup" && trimmedName.length < 2) {
      setErrorMessage("Nama Lengkap minimal terdiri dari 2 karakter.");
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage("Masukkan alamat email yang valid (contoh: nama@domain.com).");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Kata sandi minimal 6 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const { welcomeEmail } = await registerWithEmailPassword({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
        });
        setWelcomeStatus(welcomeEmail);
        setInfoMessage(
          "Registrasi sukses! Kami telah mengirim tautan verifikasi ke email Anda."
        );
      } else {
        const user = await loginWithEmailPassword({
          email: trimmedEmail,
          password,
        });
        if (user.emailVerified) {
          onAuthSuccess?.();
        } else {
          setInfoMessage(
            "Email Anda belum diverifikasi. Silakan klik tautan verifikasi di kotak masuk Anda."
          );
        }
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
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
    try {
      const result = await loginWithGoogleAccount();
      if (result.redirecting) {
        setInfoMessage(
          "Mengalihkan ke halaman pemilihan akun Google/Gmail..."
        );
        return;
      }
      onAuthSuccess?.();
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Google login failed:", { code, message, error: err });
      setErrorMessage(mapFirebaseAuthError(err));
      setShowGoogleRedirectAction(true);
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setErrorMessage(null);
    setInfoMessage("Mengalihkan ke halaman pemilihan akun Google...");
    onClearExternalError?.();
    setGoogleSubmitting(true);
    try {
      await loginWithGoogleRedirect();
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Google redirect login failed:", {
        code,
        message,
        error: err,
      });
      setInfoMessage(null);
      setErrorMessage(mapFirebaseAuthError(err));
      setGoogleSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!pendingVerificationUser) return;
    setCheckingVerify(true);
    setErrorMessage(null);
    try {
      await pendingVerificationUser.reload();
      await pendingVerificationUser.getIdToken(true);
      await onVerificationRefreshed();
      if (!pendingVerificationUser.emailVerified) {
        setInfoMessage(
          "Verifikasi belum terdeteksi. Pastikan Anda sudah membuka tautan verifikasi di email (cek folder Spam/Promosi)."
        );
      } else {
        onAuthSuccess?.();
      }
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationUser) return;
    setResending(true);
    setErrorMessage(null);
    try {
      await resendVerificationEmail(pendingVerificationUser);
      setInfoMessage(
        `Tautan verifikasi baru telah dikirim ulang ke ${pendingVerificationUser.email}.`
      );
    } catch (err) {
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const handleSignOutPending = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setWelcomeStatus(null);
    onClearExternalError?.();
    await logoutUserAccount();
  };

  const handleCheckGoogleActivation = async () => {
    if (!onRefreshGoogleActivation || checkingVerify || resending || activatingAccount) return;
    setCheckingVerify(true);
    setErrorMessage(null);
    setInfoMessage(null);
    onClearExternalError?.();
    try {
      const activated = await onRefreshGoogleActivation();
      if (!activated) {
        setInfoMessage(
          "Status akun masih Menunggu Aktivasi. Silakan buka kotak masuk Gmail Anda dan klik tautan aktivasi di email Superlingo."
        );
      }
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Activation status check failed:", { code, message, error: err });
      setErrorMessage(message || "Gagal memeriksa status aktivasi akun.");
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendGoogleActivation = async () => {
    if (!onResendGoogleActivation || resending || activatingAccount || checkingVerify) return;
    setResending(true);
    setErrorMessage(null);
    setInfoMessage(null);
    onClearExternalError?.();
    try {
      const res = await onResendGoogleActivation();
      if (res?.sent) {
        setInfoMessage(
          `Pengiriman ulang berhasil! Silakan periksa kotak masuk (atau folder Spam/Promosi) di ${pendingGoogleActivationUser?.email || "Gmail Anda"}.`
        );
      } else if (!res) {
        setErrorMessage("Sesi login tidak ditemukan. Silakan masuk ulang dengan akun Google Anda.");
      }
    } catch (err) {
      const { code, message } = extractFirebaseErrorDetails(err);
      console.error("[AuthSection] Resend Google activation email failed:", {
        code,
        message,
        error: err,
      });
      setErrorMessage(message || "Gagal mengirim ulang email aktivasi.");
    } finally {
      setResending(false);
    }
  };

  if (pendingGoogleActivationUser) {
    const emailDispatched = Boolean(
      activationEmailResult ? activationEmailResult.sent : activationEmailSentFlag
    );
    const emailFailedReason =
      activationEmailResult && !activationEmailResult.sent
        ? activationEmailResult.error || activationEmailResult.message || null
        : null;
    const secondaryError =
      displayedError && displayedError.trim() !== (emailFailedReason || "").trim()
        ? displayedError
        : null;

    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800">
              Menunggu Aktivasi Akun Google
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 text-balance">
              Aktivasi Akun Superlingo Diperlukan
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Halo{" "}
              <span className="font-bold text-slate-900">
                {pendingGoogleActivationUser.displayName || "Pembelajar Superlingo"}
              </span>
              , pendaftaran dengan akun Google{" "}
              <span className="font-semibold text-slate-900">
                {pendingGoogleActivationUser.email}
              </span>{" "}
              telah tercatat. Untuk melanjutkan ke halaman utama{" "}
              <strong className="text-slate-900">www.superlingo.my.id</strong>, buka email
              aktivasi di kotak masuk Gmail Anda lalu klik tombol aktivasi.
            </p>
          </div>
        </div>

        {activatingAccount && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-xs sm:text-sm font-medium text-sky-800 flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
            <span>Mengaktifkan akun Superlingo Anda...</span>
          </div>
        )}

        {emailDispatched && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm text-emerald-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Email Aktivasi Terkirim</span>
            </p>
            <p className="text-emerald-800 leading-relaxed">
              Tautan aktivasi telah dikirim ke{" "}
              <strong>{pendingGoogleActivationUser.email}</strong>
              {activationEmailResult?.from ? ` dari ${activationEmailResult.from}` : ""}. Periksa
              kotak masuk (atau folder Spam/Promosi) lalu klik tombol aktivasi di email tersebut.
            </p>
          </div>
        )}

        {emailFailedReason && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm text-rose-800 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Pengiriman Email Aktivasi Gagal</span>
            </p>
            <p className="leading-relaxed">{emailFailedReason}</p>
          </div>
        )}

        {infoMessage && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-xs sm:text-sm font-medium text-sky-900">
            {infoMessage}
          </div>
        )}

        {secondaryError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-medium text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{secondaryError}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={handleCheckGoogleActivation}
            disabled={checkingVerify || resending || activatingAccount}
            className="flex-1 min-h-[44px] px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {checkingVerify ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{checkingVerify ? "Memeriksa Status..." : "Saya Sudah Aktivasi · Periksa Status"}</span>
          </button>

          <button
            type="button"
            onClick={handleResendGoogleActivation}
            disabled={resending || activatingAccount || checkingVerify}
            className="min-h-[44px] px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {resending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Mail className="w-4 h-4" />
            )}
            <span>{resending ? "Mengirim Ulang..." : "Kirim Ulang Email Aktivasi"}</span>
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Ingin mendaftar atau masuk dengan akun Google lain?
          </p>
          <button
            type="button"
            onClick={handleSignOutPending}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-rose-600 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar / Ganti Akun</span>
          </button>
        </div>
      </section>
    );
  }

  if (pendingVerificationUser) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-bold text-emerald-700">
              Registrasi Sukses
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 text-balance">
              Verifikasi Email untuk Masuk ke Dashboard
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Halo{" "}
              <span className="font-bold text-slate-900">
                {pendingVerificationUser.displayName || "Pembelajar Superlingo"}
              </span>
              , kami telah mengirimkan email verifikasi ke{" "}
              <span className="font-semibold text-slate-900">
                {pendingVerificationUser.email}
              </span>
              . Buka tautan di email tersebut lalu tekan tombol di bawah untuk membuka Dashboard Personal Anda.
            </p>
          </div>
        </div>

        {welcomeStatus && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs sm:text-sm text-sky-900 space-y-1">
            <p className="font-bold">
              Notifikasi Email: &ldquo;{welcomeStatus.subject}&rdquo;
            </p>
            <p className="text-sky-800 leading-relaxed">{welcomeStatus.message}</p>
          </div>
        )}

        {infoMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm font-medium text-emerald-800">
            {infoMessage}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-medium text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={handleCheckVerification}
            disabled={checkingVerify}
            className="flex-1 min-h-[44px] px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-bold border-b-4 border-sky-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {checkingVerify ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>Saya Sudah Verifikasi · Masuk Dashboard</span>
          </button>

          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resending}
            className="min-h-[44px] px-4 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {resending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Mail className="w-4 h-4" />
            )}
            <span>Kirim Ulang Email</span>
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Salah memasukkan email atau ingin masuk dengan akun lain?
          </p>
          <button
            type="button"
            onClick={handleSignOutPending}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-rose-600 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-bold text-sky-700">Akun &amp; Dashboard Personal</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
          {mode === "signup"
            ? "Buat Akun Belajar Superlingo"
            : "Masuk ke Dashboard Superlingo"}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {mode === "signup"
            ? "Simpan progres belajar per bahasa, jam latihan, skor terakhir, dan status paket berlangganan Anda secara aman."
            : "Lanjutkan progres belajar pribadi Anda dan pantau pencapaian bahasa dari perangkat mana saja."}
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
          {showGoogleRedirectAction && !isInIframe && (
            <button
              type="button"
              onClick={handleGoogleRedirectLogin}
              disabled={googleSubmitting}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-100/60 text-rose-800 text-xs font-bold transition-colors cursor-pointer"
            >
              Coba Lanjutkan dengan Google (Mode Redirect Halaman Penuh)
            </button>
          )}
          {showGoogleRedirectAction && isInIframe && typeof window !== "undefined" && (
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

        <div className="space-y-1.5">
          <label
            htmlFor="superlingo-auth-email"
            className="block text-xs font-bold text-slate-700"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="superlingo-auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              maxLength={200}
              required
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="superlingo-auth-password"
            className="block text-xs font-bold text-slate-700"
          >
            Password
          </label>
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
          disabled={submitting || googleSubmitting}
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
    </section>
  );
}
