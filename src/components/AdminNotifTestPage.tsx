import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import {
  captureCurrentBrowserPushTarget,
  triggerLocalSwPreviewNotification,
} from "../services/notificationService";
import {
  fetchAdminNotifTestStatus,
  loginAdminSession,
  recordAdminNotifLocalPreview,
  triggerAdminNotifTest,
  type AdminNotifTestStatusPayload,
} from "../services/userAccountService";
import type { AdminNotifTestLogEntry, ClubChannelType } from "../types";
import { playClubMessageSound } from "../utils/notificationSound";
import { AppFooter } from "./AppFooter";

interface AdminNotifTestPageProps {
  adminToken: string | null;
  adminUsername: string;
  onAuthChange: (token: string | null, username: string) => void;
  onBackToAdmin: () => void;
  onNavigateHome: () => void;
}

function formatLogTime(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "-";
  return new Date(ms).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function AdminNotifTestPage({
  adminToken,
  adminUsername,
  onAuthChange,
  onBackToAdmin,
  onNavigateHome,
}: AdminNotifTestPageProps) {
  // Login gate state (when opened directly at /admin/notif-test without session)
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Console state
  const [statusData, setStatusData] =
    useState<AdminNotifTestStatusPayload | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [logs, setLogs] = useState<AdminNotifTestLogEntry[]>([]);

  // Test form state (strictly isolated mock inputs)
  const [targetUserId, setTargetUserId] = useState("");
  const [targetToken, setTargetToken] = useState("");
  const [capturedSubscription, setCapturedSubscription] =
    useState<PushSubscriptionJSON | null>(null);
  const [capturingDevice, setCapturingDevice] = useState(false);
  const [senderName, setSenderName] = useState("Alya (Demo)");
  const [messageContent, setMessageContent] = useState("");
  const [runningMode, setRunningMode] = useState<ClubChannelType | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    if (!adminToken) return;
    setLoadingStatus(true);
    try {
      const res = await fetchAdminNotifTestStatus(adminToken);
      setStatusData(res);
      setLogs(res.logs || []);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat status notifikasi.";
      if (
        msg.toLowerCase().includes("sesi admin") ||
        msg.toLowerCase().includes("kedaluwarsa")
      ) {
        onAuthChange(null, "");
        setLoginError("Sesi admin telah berakhir. Silakan login kembali.");
      } else {
        setFeedback({ tone: "error", text: msg });
      }
    } finally {
      setLoadingStatus(false);
    }
  }, [adminToken, onAuthChange]);

  useEffect(() => {
    if (!adminToken) return;
    void loadStatus();
  }, [adminToken, loadStatus]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const cleanUser = loginUsername.trim();
    if (!cleanUser || !loginPassword) {
      setLoginError("Masukkan username dan password admin.");
      return;
    }
    setLoggingIn(true);
    try {
      const session = await loginAdminSession(cleanUser, loginPassword);
      onAuthChange(session.token, session.username);
      setLoginPassword("");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login admin gagal.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleUseCurrentDevice = async () => {
    if (capturingDevice) return;
    setCapturingDevice(true);
    setFeedback(null);
    try {
      const captured = await captureCurrentBrowserPushTarget();
      if (captured.subscription) {
        setCapturedSubscription(captured.subscription);
      }
      if (captured.tokenDisplay) {
        setTargetToken(captured.tokenDisplay);
      } else if (captured.permission === "granted" && !targetUserId.trim()) {
        setTargetUserId("admin-browser-preview");
      }
      setFeedback({
        tone: captured.permission === "granted" ? "success" : "error",
        text: captured.message,
      });
    } finally {
      setCapturingDevice(false);
    }
  };

  const handleRunSimulation = async (mode: ClubChannelType) => {
    if (!adminToken || runningMode) return;
    setRunningMode(mode);
    setFeedback(null);
    playClubMessageSound();

    try {
      const trimmedUserId = targetUserId.trim();
      const trimmedToken = targetToken.trim();
      const isLocalAdminPreviewOnly =
        trimmedUserId === "admin-browser-preview" &&
        !trimmedToken &&
        !capturedSubscription;

      const res = await triggerAdminNotifTest(adminToken, {
        mode,
        targetUserId: trimmedUserId || undefined,
        targetToken: trimmedToken || undefined,
        targetSubscription: capturedSubscription || undefined,
        senderName:
          senderName.trim() ||
          (mode === "dm" ? "Alya (Demo)" : "Raka (Demo)"),
        messageContent: messageContent.trim() || undefined,
        allowLocalPreviewFallback: true,
      });

      if (res.logs) {
        setLogs(res.logs);
      }

      if (res.ok) {
        setFeedback({
          tone: "success",
          text:
            res.entry?.detail ||
            `Simulasi ${mode === "dm" ? "Private Chat" : "Pesan Grup"} berhasil dikirim.`,
        });
        return;
      }

      if ((res.canLocalPreview || isLocalAdminPreviewOnly) && res.previewPayload) {
        const preview = await triggerLocalSwPreviewNotification(res.previewPayload);
        const updated = await recordAdminNotifLocalPreview(adminToken, {
          mode,
          target: trimmedUserId || "Browser Admin",
          previewOk: preview.ok,
          detail: preview.detail,
        }).catch(() => null);
        if (updated?.logs) {
          setLogs(updated.logs);
        }
        setFeedback({
          tone: preview.ok ? "info" : "error",
          text: preview.detail,
        });
        return;
      }

      setFeedback({
        tone: "error",
        text:
          res.entry?.detail ||
          "Pengiriman simulasi gagal. Periksa user_id atau token tujuan.",
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menjalankan simulasi notifikasi.";
      if (
        msg.toLowerCase().includes("sesi admin") ||
        msg.toLowerCase().includes("kedaluwarsa")
      ) {
        onAuthChange(null, "");
        setLoginError("Sesi admin telah berakhir. Silakan login kembali.");
      } else {
        setFeedback({ tone: "error", text: msg });
      }
    } finally {
      setRunningMode(null);
    }
  };

  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Superlingo</span>
            </button>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Admin Notif Test</span>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <img
                src="/assets/aistudio/1796017701864_ec9fc373.jpg"
                alt="Superlingo"
                className="w-14 h-14 object-contain mix-blend-multiply"
              />
              <div className="space-y-1">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  Admin Push Test Console
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Area khusus role Admin untuk menguji Web Notification &amp; FCM Superlingo Club.
                </p>
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Username Admin
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Masukkan username admin"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Password Admin
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full h-11 rounded-xl border border-slate-300 pl-3.5 pr-11 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Tampilkan password"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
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
                disabled={loggingIn}
                className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {loggingIn ? "Memverifikasi..." : "Masuk ke Konsol Notifikasi"}
                </span>
              </button>
            </form>
          </div>
        </main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <img
                src="/assets/aistudio/1796017701864_ec9fc373.jpg"
                alt="Superlingo"
                className="w-8 h-8 rounded-lg object-contain mix-blend-multiply"
              />
              <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
                Superlingo Admin
              </span>
            </button>
            <span className="hidden sm:inline text-slate-300">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-slate-500 truncate">
              Uji Push Notification ({adminUsername})
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToAdmin}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard Admin</span>
            </button>

            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={loadingStatus}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingStatus ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onAuthChange(null, "")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header & Isolation Safeguard Banner */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700 uppercase tracking-wide">
                <BellRing className="w-4 h-4" />
                <span>Simulasi Web Notification (Admin Only)</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                Uji Pengiriman Push Notifikasi Superlingo Club
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Gunakan konsol ini untuk menguji payload grup chat maupun private chat 1-on-1 serta verifikasi deep-link saat notifikasi diklik.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-bold">
              <span
                className={`px-2.5 py-1.5 rounded-xl border ${
                  statusData?.config.webPushConfigured
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                Web Push VAPID:{" "}
                {statusData?.config.webPushConfigured ? "Siap" : "Belum Set"}
              </span>
              <span
                className={`px-2.5 py-1.5 rounded-xl border ${
                  statusData?.config.fcmConfigured
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-slate-100 border-slate-200 text-slate-600"
                }`}
              >
                FCM Server:{" "}
                {statusData?.config.fcmConfigured ? "Siap" : "Opsional"}
              </span>
              <span className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 tabular-nums">
                {statusData?.registeredDeviceCount ?? 0} Perangkat Terdaftar
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-950 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Mode Terisolasi Aman:</strong> Halaman ini memakai data mock dan hanya mengirim ke{" "}
              <code className="font-mono font-bold">user_id</code> atau token perangkat yang Anda masukkan. Tidak akan memicu notifikasi ke seluruh member sungguhan.
            </p>
          </div>
        </section>

        {/* Target Input + Trigger Buttons */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                1. Target Perangkat &amp; Payload Mock
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Isi <code className="font-mono">user_id</code> (atau email terdaftar) atau tempel token FCM / Push Subscription.
              </p>
            </div>
            <button
              type="button"
              disabled={capturingDevice}
              onClick={() => void handleUseCurrentDevice()}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-sky-800 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {capturingDevice ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Smartphone className="w-3.5 h-3.5" />
              )}
              <span>Gunakan Perangkat Ini</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Target user_id atau Email Terdaftar
              </label>
              <input
                type="text"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="Contoh: uid_firebase atau email@contoh.com"
                className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Nama Pengirim Mock
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Alya (Demo)"
                className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              FCM Token atau JSON Web Push Subscription (Opsional jika user_id diisi)
            </label>
            <textarea
              rows={2}
              value={targetToken}
              onChange={(e) => {
                setTargetToken(e.target.value);
                setCapturedSubscription(null);
              }}
              placeholder='Tempel token FCM atau {"endpoint":"https://...","keys":{...}}'
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Kutipan Isi Pesan Simulasi (Opsional)
            </label>
            <input
              type="text"
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              placeholder="Kosongkan untuk memakai teks contoh otomatis"
              className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-start gap-2 ${
                feedback.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : feedback.tone === "info"
                    ? "border-sky-200 bg-sky-50 text-sky-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {feedback.tone === "error" ? (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={runningMode !== null}
              onClick={() => void handleRunSimulation("group")}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {runningMode === "group" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe className="w-4 h-4" />
              )}
              <span>Simulasikan Pesan Grup Masuk</span>
            </button>

            <button
              type="button"
              disabled={runningMode !== null}
              onClick={() => void handleRunSimulation("dm")}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {runningMode === "dm" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageCircle className="w-4 h-4" />
              )}
              <span>Simulasikan Private Chat Masuk</span>
            </button>
          </div>
        </section>

        {/* Activity Log */}
        <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                2. Log Aktivitas Pengiriman
              </h2>
              <p className="text-xs text-slate-500">
                Riwayat status pengiriman FCM / Web Push ke perangkat uji.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {logs.length} entri
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
              Belum ada aktivitas simulasi. Masukkan target di atas lalu klik salah satu tombol simulasi.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                          entry.status === "Sukses"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {entry.mode === "dm" ? "Private Chat" : "Grup Club"}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase">
                        {entry.transport}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {formatLogTime(entry.timestampIso)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate">
                      Target: {entry.target}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {entry.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
