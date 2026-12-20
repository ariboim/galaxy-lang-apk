import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  BellRing,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  captureCurrentBrowserPushTarget,
  triggerLocalSwPreviewNotification,
} from "../services/notificationService";
import {
  ADMIN_SYNC_PING_STORAGE_KEY,
  activateUserPremiumViaAdmin,
  blockUserViaAdmin,
  changeAdminPasswordViaApi,
  confirmAdminTeamLeaderBonus,
  deleteUserViaAdmin,
  fetchAdminAffiliateRecap,
  fetchAdminNotifTestStatus,
  fetchAdminUsers,
  loginAdminSession,
  markAdminMonthlyPayrollPaid,
  recordAdminNotifLocalPreview,
  triggerAdminNotifTest,
  unblockUserViaAdmin,
  updateAdminAffiliateWithdrawalStatus,
  type AdminNotifTestStatusPayload,
} from "../services/userAccountService";
import type {
  AdminAffiliateRecapPayload,
  AffiliateWithdrawalStatus,
  TeamTierId,
} from "../../shared/affiliate";
import type {
  AdminDurationDays,
  AdminManagedUser,
  ClubChannelType,
  SubscriptionPlanId,
} from "../types";
import {
  extractWhatsAppFromInternalEmail,
  isWhatsAppInternalEmail,
  resolveAdminQuickActivationInput,
} from "../../shared/whatsapp";
import { formatIdrCurrency } from "../utils/affiliateReferral";
import { playClubMessageSound } from "../utils/notificationSound";
import { AdminAffiliateRecapSection } from "./AdminAffiliateRecapSection";
import { AdminCertificateTestSection } from "./AdminCertificateTestSection";
import { AppFooter } from "./AppFooter";

interface AdminDashboardPageProps {
  externalAdminToken?: string | null;
  externalAdminUsername?: string;
  onAdminAuthChange?: (token: string | null, username: string) => void;
  onOpenNotifTest?: () => void;
  onNavigateHome: () => void;
}

type AdminActivationChoice = "30" | "60" | "90" | "180" | "365" | "family_30_days";

const DURATION_OPTIONS: {
  value: AdminActivationChoice;
  days: AdminDurationDays;
  planId?: SubscriptionPlanId;
  label: string;
}[] = [
  { value: "30", days: 30, label: "30 Hari (1 Bulan)" },
  { value: "60", days: 60, label: "60 Hari (2 Bulan)" },
  { value: "90", days: 90, label: "90 Hari (3 Bulan)" },
  { value: "180", days: 180, label: "180 Hari (6 Bulan)" },
  { value: "365", days: 365, label: "365 Hari (12 Bulan / 1 Tahun)" },
  {
    value: "family_30_days",
    days: 30,
    planId: "family_30_days",
    label: "Family Pack (30 Hari)",
  },
];

function parseActivationChoice(choice: AdminActivationChoice | undefined): {
  days: AdminDurationDays;
  planId?: SubscriptionPlanId;
} {
  if (choice === "family_30_days") {
    return { days: 30, planId: "family_30_days" };
  }
  if (choice === "60") return { days: 60 };
  if (choice === "90") return { days: 90 };
  if (choice === "180") return { days: 180 };
  if (choice === "365") return { days: 365 };
  return { days: 30 };
}

type StatusFilter = "all" | "free" | "premium" | "expired" | "blocked";

const ADMIN_SNAPSHOT_STORAGE_KEY = "superlingo_admin_users_snapshot_v1";
const DAY_MS = 24 * 60 * 60 * 1000;

interface AdminMutationEntry {
  user: AdminManagedUser;
  pendingSync: boolean;
  mutatedAt: number;
}

interface AdminSessionSnapshot {
  mutations: Record<string, AdminMutationEntry>;
  deletedEmails: Record<string, number>;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeUserRecord(user: AdminManagedUser): AdminManagedUser {
  const nowMs = Date.now();
  const cleanEmail = normalizeEmail(user.email);
  const isBlocked = Boolean(user.isBlocked || user.status === "Diblokir");
  const expiresAtMs =
    typeof user.expiresAtMs === "number" && Number.isFinite(user.expiresAtMs)
      ? user.expiresAtMs
      : user.expiresAt
        ? Date.parse(user.expiresAt)
        : null;
  const validExpiresMs = expiresAtMs && Number.isFinite(expiresAtMs) ? expiresAtMs : null;

  let nextStatus: AdminManagedUser["status"] = user.status;
  if (isBlocked) {
    nextStatus = "Diblokir";
  } else if (user.isPremiumActive && validExpiresMs && validExpiresMs <= nowMs) {
    nextStatus = "Expired";
  } else if (user.isPremiumActive || user.status === "Premium Active") {
    nextStatus = validExpiresMs && validExpiresMs <= nowMs ? "Expired" : "Premium Active";
  }

  const isPremiumActive = !isBlocked && nextStatus === "Premium Active";
  const remainingDays =
    isPremiumActive && validExpiresMs
      ? Math.max(1, Math.ceil((validExpiresMs - nowMs) / DAY_MS))
      : isPremiumActive
        ? Math.max(1, user.remainingDays || 1)
        : 0;

  return {
    ...user,
    email: cleanEmail,
    status: nextStatus,
    isBlocked,
    isPremiumActive,
    expiresAtMs: validExpiresMs,
    remainingDays,
  };
}

function readAdminSessionSnapshot(): AdminSessionSnapshot {
  if (typeof window === "undefined") return { mutations: {}, deletedEmails: {} };
  try {
    const raw = window.sessionStorage.getItem(ADMIN_SNAPSHOT_STORAGE_KEY);
    if (!raw) return { mutations: {}, deletedEmails: {} };
    const parsed = JSON.parse(raw) as Partial<AdminSessionSnapshot>;
    const mutations: Record<string, AdminMutationEntry> = {};
    if (parsed.mutations && typeof parsed.mutations === "object") {
      for (const [k, v] of Object.entries(parsed.mutations)) {
        if (v && v.user && v.user.email) {
          const clean = normalizeEmail(k);
          mutations[clean] = {
            user: normalizeUserRecord(v.user),
            pendingSync: Boolean(v.pendingSync),
            mutatedAt: typeof v.mutatedAt === "number" ? v.mutatedAt : Date.now(),
          };
        }
      }
    }
    const deletedEmails: Record<string, number> = {};
    if (parsed.deletedEmails && typeof parsed.deletedEmails === "object") {
      for (const [k, v] of Object.entries(parsed.deletedEmails)) {
        if (typeof v === "number" && Number.isFinite(v)) {
          deletedEmails[normalizeEmail(k)] = v;
        }
      }
    }
    return { mutations, deletedEmails };
  } catch {
    return { mutations: {}, deletedEmails: {} };
  }
}

function writeAdminSessionSnapshot(snapshot: AdminSessionSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

function clearAdminSessionSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ADMIN_SNAPSHOT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function getRecordTimestampMs(user: AdminManagedUser): number {
  return Math.max(Date.parse(user.updatedAt || "") || 0, Date.parse(user.createdAt || "") || 0);
}

function mergeAdminUsersWithSnapshot(params: {
  serverUsers: AdminManagedUser[];
  existingUsers: AdminManagedUser[];
  storageMode: "supabase" | "memory";
}): AdminManagedUser[] {
  const snapshot = readAdminSessionSnapshot();
  const byEmail = new Map<string, AdminManagedUser>();
  const nowMs = Date.now();
  let snapshotChanged = false;

  for (const rawUser of params.serverUsers) {
    if (!rawUser?.email) continue;
    const user = normalizeUserRecord(rawUser);
    const deletedAtMs = snapshot.deletedEmails[user.email];
    const createdAtMs = Date.parse(user.createdAt || "") || 0;
    if (deletedAtMs && (!createdAtMs || createdAtMs <= deletedAtMs)) {
      continue;
    }
    if (deletedAtMs && createdAtMs > deletedAtMs) {
      delete snapshot.deletedEmails[user.email];
      snapshotChanged = true;
    }
    byEmail.set(user.email, user);
  }

  // In memory mode (e.g., Cloudflare Worker isolates without persistent DB), preserve previously known records
  if (params.storageMode === "memory") {
    for (const rawExisting of params.existingUsers) {
      if (!rawExisting?.email) continue;
      const existing = normalizeUserRecord(rawExisting);
      if (snapshot.deletedEmails[existing.email]) {
        const createdAtMs = Date.parse(existing.createdAt || "") || 0;
        if (!createdAtMs || createdAtMs <= snapshot.deletedEmails[existing.email]) {
          continue;
        }
      }
      const current = byEmail.get(existing.email);
      if (!current || getRecordTimestampMs(existing) > getRecordTimestampMs(current)) {
        byEmail.set(existing.email, existing);
      }
    }
  }

  for (const [email, entry] of Object.entries(snapshot.mutations)) {
    const serverEntry = byEmail.get(email);
    const localUser = normalizeUserRecord(entry.user);
    if (serverEntry) {
      const serverTs = getRecordTimestampMs(serverEntry);
      const localTs = Math.max(entry.mutatedAt, getRecordTimestampMs(localUser));
      if (
        params.storageMode === "supabase" &&
        (!entry.pendingSync ||
          serverTs >= entry.mutatedAt - 5000 ||
          (serverEntry.isPremiumActive === localUser.isPremiumActive &&
            serverEntry.isBlocked === localUser.isBlocked))
      ) {
        delete snapshot.mutations[email];
        snapshotChanged = true;
      } else if (localTs > serverTs || entry.pendingSync) {
        byEmail.set(email, localUser);
      }
    } else if (
      params.storageMode === "memory" ||
      entry.pendingSync ||
      nowMs - entry.mutatedAt < 20000
    ) {
      byEmail.set(email, localUser);
    } else {
      delete snapshot.mutations[email];
      snapshotChanged = true;
    }
  }

  if (snapshotChanged) {
    writeAdminSessionSnapshot(snapshot);
  }

  return Array.from(byEmail.values()).sort(
    (a, b) => getRecordTimestampMs(b) - getRecordTimestampMs(a)
  );
}

function formatDateId(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTimeId(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function previewExpiryText(user: AdminManagedUser, days: AdminDurationDays): string {
  const nowMs = Date.now();
  const baseMs =
    user.isPremiumActive && user.expiresAtMs && user.expiresAtMs > nowMs
      ? user.expiresAtMs
      : nowMs;
  const nextMs = baseMs + days * 24 * 60 * 60 * 1000;
  const formatted = new Date(nextMs).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return user.isPremiumActive && user.expiresAtMs && user.expiresAtMs > nowMs
    ? `Tambah dari tgl akhir -> ${formatted}`
    : `Mulai hari ini -> ${formatted}`;
}

export function AdminDashboardPage({
  externalAdminToken,
  externalAdminUsername,
  onAdminAuthChange,
  onOpenNotifTest,
  onNavigateHome,
}: AdminDashboardPageProps) {
  const [internalAdminToken, setInternalAdminToken] = useState<string | null>(
    externalAdminToken ?? null
  );
  const [internalAdminUsername, setInternalAdminUsername] = useState<string>(
    externalAdminUsername ?? ""
  );

  const adminToken =
    externalAdminToken !== undefined ? externalAdminToken : internalAdminToken;
  const adminUsername =
    externalAdminToken !== undefined
      ? externalAdminUsername || internalAdminUsername
      : internalAdminUsername;

  const setAdminToken = useCallback(
    (nextToken: string | null) => {
      setInternalAdminToken(nextToken);
      if (onAdminAuthChange) {
        onAdminAuthChange(
          nextToken,
          nextToken ? externalAdminUsername || internalAdminUsername : ""
        );
      }
    },
    [externalAdminUsername, internalAdminUsername, onAdminAuthChange]
  );

  const setAdminUsername = useCallback(
    (nextUsername: string) => {
      setInternalAdminUsername(nextUsername);
    },
    []
  );

  // Login form state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<"supabase" | "memory">("supabase");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Filtering & selection state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedDurations, setSelectedDurations] = useState<
    Record<string, AdminActivationChoice>
  >({});
  const [activatingEmail, setActivatingEmail] = useState<string | null>(null);
  const [blockTargetUser, setBlockTargetUser] = useState<AdminManagedUser | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<AdminManagedUser | null>(null);
  const [blockingEmail, setBlockingEmail] = useState<string | null>(null);
  const [unblockingEmail, setUnblockingEmail] = useState<string | null>(null);
  const [deletingEmail, setDeletingEmail] = useState<string | null>(null);

  // Quick activation by WhatsApp (628...) with legacy email fallback
  const [quickEmail, setQuickEmail] = useState("");
  const [quickConvertedNote, setQuickConvertedNote] = useState(false);
  const [quickDuration, setQuickDuration] = useState<AdminActivationChoice>("30");
  const [quickActivating, setQuickActivating] = useState(false);

  // Admin Push Notification test state (Admin-only)
  const [notifStatus, setNotifStatus] = useState<AdminNotifTestStatusPayload | null>(null);
  const [notifStatusLoading, setNotifStatusLoading] = useState(false);
  const [affiliateRecap, setAffiliateRecap] = useState<AdminAffiliateRecapPayload | null>(null);
  const [affiliateRecapLoading, setAffiliateRecapLoading] = useState(false);
  const [affiliateRecapError, setAffiliateRecapError] = useState<string | null>(null);
  const [updatingWithdrawalId, setUpdatingWithdrawalId] = useState<string | null>(null);
  const [confirmingTeamBonusKey, setConfirmingTeamBonusKey] = useState<string | null>(null);
  const [markingPayrollKey, setMarkingPayrollKey] = useState<string | null>(null);
  const [notifTestScope, setNotifTestScope] = useState<
    "webhook_pipeline" | "active_subscriptions" | "target" | "current_device"
  >("webhook_pipeline");
  const [notifTestChannel, setNotifTestChannel] = useState<ClubChannelType>("group");
  const [notifTargetInput, setNotifTargetInput] = useState("");
  const [notifMessageInput, setNotifMessageInput] = useState("");
  const [notifTesting, setNotifTesting] = useState(false);
  const [notifTestResult, setNotifTestResult] = useState<{
    status: "sending" | "success" | "error";
    title: string;
    detail: string;
    checkedAt?: string;
  } | null>(null);

  // Change password modal state
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [showChangePasswords, setShowChangePasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    title: string;
    detail: string;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const activeFetchIdRef = useRef(0);
  const usersRef = useRef<AdminManagedUser[]>([]);

  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  const showToast = useCallback(
    (kind: "success" | "error", title: string, detail: string) => {
      setToast({ kind, title, detail });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 6000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
    };
  }, []);

  const loadUsers = useCallback(
    async (options: { silent?: boolean; force?: boolean; tokenOverride?: string } = {}) => {
      const token = options.tokenOverride || adminToken;
      if (!token) return;
      if (fetchAbortRef.current && !options.force) return;

      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }

      const controller = new AbortController();
      fetchAbortRef.current = controller;
      const fetchId = ++activeFetchIdRef.current;

      if (options.silent) {
        setRefreshing(true);
      } else {
        setLoadingUsers(true);
      }

      try {
        const res = await fetchAdminUsers(token, controller.signal);
        if (activeFetchIdRef.current !== fetchId) {
          return;
        }

        const merged = mergeAdminUsersWithSnapshot({
          serverUsers: res.users,
          existingUsers: usersRef.current,
          storageMode: res.storageMode,
        });

        setUsers(merged);
        usersRef.current = merged;
        setStorageMode(res.storageMode);
        setLastSyncedAt(res.fetchedAt);
        const hasPendingSync = Object.values(readAdminSessionSnapshot().mutations).some(
          (entry) => entry.pendingSync
        );
        if (res.supabaseError) {
          setUsersError(`Catatan Supabase: ${res.supabaseError}`);
        } else if (!hasPendingSync) {
          setUsersError(null);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        if (activeFetchIdRef.current !== fetchId) {
          return;
        }
        const msg = err instanceof Error ? err.message : "Gagal memuat data pengguna.";
        if (msg.toLowerCase().includes("sesi admin") || msg.toLowerCase().includes("kedaluwarsa")) {
          setAdminToken(null);
          setLoginError("Sesi admin telah berakhir. Silakan login kembali.");
        } else {
          setUsersError(msg);
        }
      } finally {
        if (activeFetchIdRef.current === fetchId) {
          fetchAbortRef.current = null;
          setLoadingUsers(false);
          setRefreshing(false);
        }
      }
    },
    [adminToken]
  );

  const loadNotifStatus = useCallback(async () => {
    if (!adminToken) return;
    setNotifStatusLoading(true);
    try {
      const status = await fetchAdminNotifTestStatus(adminToken);
      setNotifStatus(status);
    } catch {
      // keep existing status safely without interrupting user list sync
    } finally {
      setNotifStatusLoading(false);
    }
  }, [adminToken]);

  const loadAffiliateRecap = useCallback(
    async (isManual = false) => {
      if (!adminToken) return;
      setAffiliateRecapLoading(true);
      if (isManual) {
        setAffiliateRecapError(null);
      }
      try {
        const recap = await fetchAdminAffiliateRecap(adminToken);
        setAffiliateRecap(recap);
        setAffiliateRecapError(null);
        if (isManual) {
          showToast(
            "success",
            "Rekap Mitra Diperbarui",
            `${recap.totals.totalPartners} mitra terdaftar · ${recap.totals.totalClosings} closing sah berhasil dimuat ulang.`
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat rekap program mitra.";
        if (
          msg.toLowerCase().includes("sesi admin") ||
          msg.toLowerCase().includes("kedaluwarsa")
        ) {
          setAdminToken(null);
          setLoginError("Sesi admin telah berakhir. Silakan login kembali.");
          return;
        }
        setAffiliateRecapError(msg);
        if (isManual) {
          showToast("error", "Gagal Memuat Rekap Mitra", msg);
        }
      } finally {
        setAffiliateRecapLoading(false);
      }
    },
    [adminToken, setAdminToken, showToast]
  );

  const handleUpdateAffiliateWithdrawalStatus = async (
    withdrawalId: string,
    status: AffiliateWithdrawalStatus,
    adminNote?: string
  ) => {
    if (!adminToken) return;
    setUpdatingWithdrawalId(withdrawalId);
    try {
      const res = await updateAdminAffiliateWithdrawalStatus(adminToken, {
        withdrawalId,
        status,
        adminNote,
      });
      setAffiliateRecap((prev) => {
        if (!prev) return prev;
        const nextWithdrawals = prev.withdrawals.map((w) =>
          w.id === res.withdrawal.id ? res.withdrawal : w
        );
        const pendingItems = nextWithdrawals.filter(
          (w) => w.status === "pending_admin" || w.status === "processing"
        );
        return {
          ...prev,
          withdrawals: nextWithdrawals,
          totals: {
            ...prev.totals,
            pendingWithdrawalsCount: pendingItems.length,
            pendingWithdrawalsIdr: pendingItems.reduce(
              (sum, item) => sum + (item.amountIdr || 0),
              0
            ),
          },
        };
      });
      const statusText =
        status === "completed"
          ? "Penarikan Komisi Selesai"
          : status === "processing"
            ? "Penarikan Sedang Diproses"
            : "Penarikan Ditolak";
      showToast(
        "success",
        statusText,
        `Status pengajuan penarikan ${res.withdrawal.partnerName} (${formatIdrCurrency(
          res.withdrawal.amountIdr
        )}) berhasil diperbarui.`
      );
      void loadAffiliateRecap();
    } catch (err) {
      showToast(
        "error",
        "Gagal Memperbarui Status Penarikan",
        err instanceof Error ? err.message : "Terjadi kesalahan saat memperbarui penarikan."
      );
    } finally {
      setUpdatingWithdrawalId(null);
    }
  };

  const handleConfirmTeamLeaderBonus = async (
    leaderPartnerCode: string,
    tierId: TeamTierId,
    periodKey?: string
  ) => {
    if (!adminToken) return;
    const actionKey = periodKey
      ? `${periodKey}::${leaderPartnerCode}::${tierId}`
      : `${leaderPartnerCode}::${tierId}`;
    setConfirmingTeamBonusKey(actionKey);
    try {
      const res = await confirmAdminTeamLeaderBonus(adminToken, {
        leaderPartnerCode,
        tierId,
        periodKey,
      });
      setAffiliateRecap((prev) => {
        if (!prev) return prev;
        const activeKey = prev.activePeriod?.periodKey;
        const isCurrentPeriod = !periodKey || !activeKey || periodKey === activeKey;
        return {
          ...prev,
          partners: isCurrentPeriod
            ? prev.partners.map((p) =>
                p.partnerCode === leaderPartnerCode
                  ? { ...p, teamLeader: res.teamLeader }
                  : p
              )
            : prev.partners,
        };
      });
      showToast(
        "success",
        "Bonus Team Leader Dikonfirmasi",
        `${res.confirmation.tierName} untuk ${res.confirmation.leaderName} (${formatIdrCurrency(
          res.confirmation.bonusAmountIdr
        )}) berhasil dikonfirmasi.`
      );
      void loadAffiliateRecap(false);
    } catch (err) {
      showToast(
        "error",
        "Gagal Konfirmasi Bonus Tim",
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengonfirmasi bonus Team Leader."
      );
    } finally {
      setConfirmingTeamBonusKey(null);
    }
  };

  const handleMarkMonthlyPayrollPaid = async (
    periodKey: string,
    partnerCode: string,
    paid: boolean
  ) => {
    if (!adminToken) return;
    const actionKey = `${periodKey}::${partnerCode}`;
    setMarkingPayrollKey(actionKey);
    try {
      const res = await markAdminMonthlyPayrollPaid(adminToken, {
        periodKey,
        partnerCode,
        paid,
      });
      if (res.record) {
        setAffiliateRecap((prev) => {
          if (!prev?.monthlyPayroll) return prev;
          return {
            ...prev,
            monthlyPayroll: prev.monthlyPayroll.map((periodSummary) => {
              if (periodSummary.period.periodKey !== periodKey) {
                return periodSummary;
              }
              const nextRecords = periodSummary.records.map((rec) =>
                rec.partnerCode === partnerCode ? res.record! : rec
              );
              return {
                ...periodSummary,
                paidPartnersCount: nextRecords.filter(
                  (rec) => rec.payrollStatus === "Sudah Dibayar"
                ).length,
                records: nextRecords,
              };
            }),
          };
        });
      }
      showToast(
        "success",
        paid ? "Penggajian Ditandai Sudah Dibayar" : "Status Penggajian Dikembalikan",
        paid
          ? `Penggajian periode ${periodKey} untuk mitra ?href:${partnerCode} telah ditandai lunas.`
          : `Status penggajian periode ${periodKey} untuk mitra ?href:${partnerCode} dikembalikan.`
      );
      void loadAffiliateRecap(false);
    } catch (err) {
      showToast(
        "error",
        "Gagal Memperbarui Status Penggajian",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan status penggajian."
      );
    } finally {
      setMarkingPayrollKey(null);
    }
  };

  // Real-time auto-refresh on login, every 3s while visible, on tab focus/online, BroadcastChannel, and storage ping
  useEffect(() => {
    if (!adminToken) return;

    void loadUsers({ silent: false, force: true });
    void loadNotifStatus();
    void loadAffiliateRecap();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadUsers({ silent: true });
      }
    }, 3000);

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadUsers({ silent: true, force: true });
        void loadAffiliateRecap(false);
      }
    };

    const handleOnline = () => {
      void loadUsers({ silent: true, force: true });
      void loadAffiliateRecap(false);
    };

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === ADMIN_SYNC_PING_STORAGE_KEY) {
        void loadUsers({ silent: true, force: true });
        void loadAffiliateRecap(false);
      }
    };

    window.addEventListener("focus", handleFocusOrVisibility);
    window.addEventListener("online", handleOnline);
    window.addEventListener("storage", handleStorageEvent);
    document.addEventListener("visibilitychange", handleFocusOrVisibility);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("superlingo-admin-sync");
        channel.onmessage = () => {
          void loadUsers({ silent: true, force: true });
          void loadAffiliateRecap(false);
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocusOrVisibility);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("storage", handleStorageEvent);
      document.removeEventListener("visibilitychange", handleFocusOrVisibility);
      if (channel) {
        channel.close();
      }
    };
  }, [adminToken, loadAffiliateRecap, loadNotifStatus, loadUsers]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const cleanUser = loginUsername.trim();
    if (!cleanUser || !loginPassword) {
      setLoginError("Masukkan username dan password.");
      return;
    }

    setLoggingIn(true);
    try {
      const session = await loginAdminSession(cleanUser, loginPassword);
      setInternalAdminUsername(session.username);
      setInternalAdminToken(session.token);
      if (onAdminAuthChange) {
        onAdminAuthChange(session.token, session.username);
      }
      setLoginPassword("");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login admin gagal.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
      fetchAbortRef.current = null;
    }
    clearAdminSessionSnapshot();
    setInternalAdminToken(null);
    setInternalAdminUsername("");
    if (onAdminAuthChange) {
      onAdminAuthChange(null, "");
    }
    setLoginUsername("");
    setLoginPassword("");
    setUsers([]);
    usersRef.current = [];
    setUsersError(null);
    setToast(null);
    setChangePasswordOpen(false);
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
    setChangePasswordError(null);
    setBlockTargetUser(null);
    setDeleteTargetUser(null);
    setBlockingEmail(null);
    setUnblockingEmail(null);
    setDeletingEmail(null);
    setNotifStatus(null);
    setNotifTestResult(null);
    setNotifTesting(false);
    setAffiliateRecap(null);
    setAffiliateRecapError(null);
  };

  const handleRunPushNotificationTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || notifTesting) return;

    const cleanTarget = notifTargetInput.trim();
    if (notifTestScope === "target" && !cleanTarget) {
      setNotifTestResult({
        status: "error",
        title: "Target Belum Diisi",
        detail: "Masukkan user_id atau email terdaftar untuk target uji coba, atau pilih mode Webhook / Subscription Aktif.",
      });
      return;
    }

    setNotifTesting(true);
    playClubMessageSound();
    setNotifTestResult({
      status: "sending",
      title: "Sedang Mengirim...",
      detail:
        notifTestScope === "webhook_pipeline"
          ? "Menjalankan pengujian melalui jalur webhook (/api/notifications/webhook) & push_subscriptions (batas waktu 12 detik)..."
          : "Mengirim push notification ke perangkat terdaftar (batas waktu 12 detik)...",
    });

    try {
      let targetSubscription: unknown = undefined;
      let targetToken: string | undefined = undefined;
      let resolvedScope: "target" | "active_subscriptions" | "webhook_pipeline" =
        notifTestScope === "current_device" ? "target" : notifTestScope;

      if (notifTestScope === "current_device") {
        const captured = await captureCurrentBrowserPushTarget();
        if (captured.permission !== "granted") {
          setNotifTestResult({
            status: "error",
            title: "Izin Notifikasi Belum Aktif",
            detail: captured.message,
            checkedAt: new Date().toISOString(),
          });
          return;
        }
        if (captured.subscription) {
          targetSubscription = captured.subscription;
        } else if (captured.tokenDisplay) {
          targetToken = captured.tokenDisplay;
        }
      }

      const isBrowserOnlyWithoutServerTarget =
        notifTestScope === "current_device" && !targetSubscription && !targetToken;

      const res = isBrowserOnlyWithoutServerTarget
        ? {
            ok: false,
            dispatchedCount: 0,
            serverConfigured: Boolean(
              notifStatus?.config.webPushConfigured || notifStatus?.config.fcmConfigured
            ),
            canLocalPreview: true,
            previewPayload: {
              title:
                notifTestChannel === "dm"
                  ? "Admin Test (DM) (via Club)"
                  : "Superlingo Club",
              body:
                notifMessageInput.trim() ||
                "Uji coba Push Notification dari Dashboard Admin Superlingo.",
              tag: `superlingo-admin-test-${Date.now()}`,
              url: "/?tab=dashboard&club=group",
              channelType: notifTestChannel,
              messageId: `local_${Date.now()}`,
              isTest: true,
            },
            logs: notifStatus?.logs || [],
          }
        : await triggerAdminNotifTest(adminToken, {
            mode: notifTestChannel,
            targetScope: resolvedScope,
            targetUserId: notifTestScope === "target" ? cleanTarget : undefined,
            targetToken,
            targetSubscription,
            senderName:
              notifTestChannel === "dm" ? "Admin Test (DM)" : "Superlingo Admin",
            messageContent: notifMessageInput.trim() || undefined,
            allowLocalPreviewFallback: notifTestScope === "current_device",
          });

      if (res.ok) {
        const msg =
          res.entry?.detail ||
          `Push notification berhasil terkirim ke ${res.dispatchedCount} perangkat aktif.`;
        setNotifTestResult({
          status: "success",
          title: "Berhasil Terkirim",
          detail: msg,
          checkedAt: new Date().toISOString(),
        });
        showToast("success", "Test Push Notification Berhasil", msg);
        void loadNotifStatus();
        return;
      }

      if (
        (res.canLocalPreview || isBrowserOnlyWithoutServerTarget) &&
        res.previewPayload
      ) {
        const preview = await triggerLocalSwPreviewNotification(res.previewPayload);
        await recordAdminNotifLocalPreview(adminToken, {
          mode: notifTestChannel,
          target: "Browser Admin",
          previewOk: preview.ok,
          detail: preview.detail,
        }).catch(() => {});
        setNotifTestResult({
          status: preview.ok ? "success" : "error",
          title: preview.ok
            ? "Berhasil (Pratinjau Service Worker Lokal)"
            : "Gagal Menampilkan Pratinjau",
          detail: preview.detail,
          checkedAt: new Date().toISOString(),
        });
        void loadNotifStatus();
        return;
      }

      const failReason =
        res.entry?.detail ||
        "Gagal mengirim push notification. Periksa konfigurasi VAPID/FCM, SUPABASE_WEBHOOK_SECRET, atau tabel push_subscriptions.";
      setNotifTestResult({
        status: "error",
        title: "Pengiriman Gagal",
        detail: failReason,
        checkedAt: new Date().toISOString(),
      });
      void loadNotifStatus();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan atau timeout saat menguji notifikasi push.";
      if (
        msg.toLowerCase().includes("sesi admin") ||
        msg.toLowerCase().includes("kedaluwarsa")
      ) {
        setAdminToken(null);
        setLoginError("Sesi admin telah berakhir. Silakan login kembali.");
      } else {
        setNotifTestResult({
          status: "error",
          title: "Gagal / Timeout",
          detail: msg,
          checkedAt: new Date().toISOString(),
        });
      }
    } finally {
      setNotifTesting(false);
    }
  };

  const openChangePasswordModal = () => {
    setCurrentPasswordInput("");
    setNewPasswordInput("");
    setConfirmPasswordInput("");
    setChangePasswordError(null);
    setShowChangePasswords(false);
    setChangePasswordOpen(true);
  };

  const handleChangePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setChangePasswordError(null);

    if (!currentPasswordInput) {
      setChangePasswordError("Password saat ini wajib diisi.");
      return;
    }
    if (newPasswordInput.length < 8) {
      setChangePasswordError("Password baru minimal 8 karakter.");
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setChangePasswordError("Konfirmasi password baru tidak sama.");
      return;
    }
    if (newPasswordInput === currentPasswordInput) {
      setChangePasswordError("Password baru harus berbeda dari password saat ini.");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await changeAdminPasswordViaApi(adminToken, {
        currentPassword: currentPasswordInput,
        newPassword: newPasswordInput,
        confirmPassword: confirmPasswordInput,
      });
      setAdminToken(res.token);
      setChangePasswordOpen(false);
      setCurrentPasswordInput("");
      setNewPasswordInput("");
      setConfirmPasswordInput("");
      showToast(
        "success",
        "Password Admin Diperbarui",
        res.warning ? `${res.message} (${res.warning})` : res.message
      );
    } catch (err) {
      setChangePasswordError(
        err instanceof Error ? err.message : "Gagal memperbarui password admin."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleActivateUser = async (
    email: string,
    choice: AdminActivationChoice,
    name?: string,
    isQuick = false,
    whatsapp?: string
  ) => {
    if (!adminToken) return;
    const cleanEmail = normalizeEmail(email);
    const { days: durationDays, planId } = parseActivationChoice(choice);
    if (isQuick) {
      setQuickActivating(true);
    } else {
      setActivatingEmail(cleanEmail);
    }

    try {
      const res = await activateUserPremiumViaAdmin(adminToken, {
        ...(cleanEmail ? { email: cleanEmail } : {}),
        ...(whatsapp ? { whatsapp } : {}),
        durationDays,
        planId,
        name,
      });

      const activatedUser = normalizeUserRecord(res.user);
      const snapshotKey = activatedUser.email || cleanEmail;
      const snapshot = readAdminSessionSnapshot();
      delete snapshot.deletedEmails[snapshotKey];
      snapshot.mutations[snapshotKey] = {
        user: activatedUser,
        pendingSync: Boolean(res.warning || res.storageMode === "memory"),
        mutatedAt: Date.now(),
      };
      writeAdminSessionSnapshot(snapshot);

      setUsers((prev) => {
        const idx = prev.findIndex((u) => normalizeEmail(u.email) === activatedUser.email);
        const next =
          idx >= 0
            ? prev.map((u, i) => (i === idx ? activatedUser : u))
            : [activatedUser, ...prev];
        usersRef.current = next;
        return next;
      });
      setStorageMode(res.storageMode);
      setLastSyncedAt(new Date().toISOString());

      if (isQuick) {
        setQuickEmail("");
        setQuickConvertedNote(false);
      }

      if (
        isQuick ||
        statusFilter === "free" ||
        statusFilter === "expired" ||
        statusFilter === "blocked"
      ) {
        setStatusFilter("premium");
      }

      const trimmedQuery = searchQuery.trim().toLowerCase();
      if (
        trimmedQuery &&
        !activatedUser.email.includes(trimmedQuery) &&
        !activatedUser.name.trim().toLowerCase().includes(trimmedQuery)
      ) {
        setSearchQuery("");
      }

      if (res.warning) {
        setUsersError(res.warning);
      } else {
        setUsersError(null);
      }

      let affiliateNote = "";
      if (res.affiliateCommission?.credited && res.affiliateCommission.partnerCode) {
        const commText = formatIdrCurrency(res.affiliateCommission.commissionIdr || 0);
        affiliateNote = ` Komisi 20% (${commText}) otomatis disetujui untuk mitra ${res.affiliateCommission.partnerCode}.`;
      } else if (
        res.affiliateCommission?.duplicatePrevented &&
        res.affiliateCommission.partnerCode
      ) {
        affiliateNote = ` Komisi 20% mitra ${res.affiliateCommission.partnerCode} sudah tercatat sebelumnya (duplikasi dicegah).`;
      }

      showToast(
        res.warning ? "error" : "success",
        res.extendedFromExisting ? "Masa Aktif Premium Diperpanjang" : "Premium Active Berhasil",
        res.warning
          ? `${res.message}${affiliateNote} (${res.warning})`
          : `${res.message}${affiliateNote}`
      );

      void loadAffiliateRecap();

      if (!res.warning && res.storageMode === "supabase") {
        window.setTimeout(() => {
          void loadUsers({ silent: true, force: true });
        }, 500);
      }
    } catch (err) {
      showToast(
        "error",
        "Gagal Mengaktifkan Premium",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan aktivasi."
      );
    } finally {
      setActivatingEmail(null);
      setQuickActivating(false);
    }
  };

  const quickParsed = useMemo(() => {
    if (!quickEmail.trim()) return null;
    return resolveAdminQuickActivationInput(quickEmail);
  }, [quickEmail]);

  const quickMatchedUser = useMemo(() => {
    if (!quickParsed || !quickParsed.ok) return null;
    if (quickParsed.kind === "whatsapp") {
      return (
        users.find((u) => {
          const uWa = (u.whatsapp || "").trim() || extractWhatsAppFromInternalEmail(u.email);
          return uWa === quickParsed.whatsapp || normalizeEmail(u.email) === quickParsed.fallbackEmail;
        }) || null
      );
    }
    return users.find((u) => normalizeEmail(u.email) === quickParsed.email) || null;
  }, [quickParsed, users]);

  const handleQuickIdentifierChange = (raw: string) => {
    setQuickConvertedNote(false);
    // Automatically strip spaces and hyphens while preserving 08 / + / @ so warning or email fallback works clearly
    const next = raw.includes("@") ? raw.trim() : raw.replace(/[\s-]+/g, "");
    setQuickEmail(next);
  };

  const handleQuickConvertTo628 = (suggested628: string) => {
    setQuickEmail(suggested628);
    setQuickConvertedNote(true);
  };

  const handleQuickActivateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = resolveAdminQuickActivationInput(quickEmail);
    if (!parsed.ok) {
      showToast(
        "error",
        "Format Nomor WA Belum Sesuai",
        parsed.validation.message ||
          "Gunakan nomor WhatsApp format 628... (contoh: 6289673686625) atau email akun lama."
      );
      return;
    }
    if (parsed.kind === "whatsapp") {
      const matched = users.find((u) => {
        const uWa = (u.whatsapp || "").trim() || extractWhatsAppFromInternalEmail(u.email);
        return uWa === parsed.whatsapp || normalizeEmail(u.email) === parsed.fallbackEmail;
      });
      await handleActivateUser(
        matched?.email || parsed.fallbackEmail,
        quickDuration,
        matched?.name,
        true,
        parsed.whatsapp
      );
      return;
    }
    const matched = users.find((u) => normalizeEmail(u.email) === parsed.email);
    await handleActivateUser(parsed.email, quickDuration, matched?.name, true);
  };

  const handleConfirmBlockUser = async () => {
    if (!adminToken || !blockTargetUser) return;
    const target = blockTargetUser;
    const cleanEmail = normalizeEmail(target.email);
    setBlockingEmail(cleanEmail);

    try {
      const res = await blockUserViaAdmin(adminToken, cleanEmail);
      const updatedBlockedUser = normalizeUserRecord(
        res.user || {
          ...target,
          email: cleanEmail,
          status: "Diblokir",
          isBlocked: true,
          isPremiumActive: false,
          remainingDays: 0,
          planLabel: "Diblokir",
          updatedAt: new Date().toISOString(),
        }
      );

      const snapshot = readAdminSessionSnapshot();
      delete snapshot.deletedEmails[cleanEmail];
      snapshot.mutations[cleanEmail] = {
        user: updatedBlockedUser,
        pendingSync: Boolean(res.warning || res.storageMode === "memory"),
        mutatedAt: Date.now(),
      };
      writeAdminSessionSnapshot(snapshot);

      setUsers((prev) => {
        const exists = prev.some((u) => normalizeEmail(u.email) === cleanEmail);
        const next = exists
          ? prev.map((u) => (normalizeEmail(u.email) === cleanEmail ? updatedBlockedUser : u))
          : [updatedBlockedUser, ...prev];
        usersRef.current = next;
        return next;
      });
      setLastSyncedAt(new Date().toISOString());
      setBlockTargetUser(null);
      if (res.warning) {
        setUsersError(res.warning);
      }
      showToast(
        res.warning ? "error" : "success",
        "Pengguna Diblokir",
        res.warning ? `${res.message} (${res.warning})` : res.message
      );
      if (!res.warning && res.storageMode === "supabase") {
        window.setTimeout(() => {
          void loadUsers({ silent: true, force: true });
        }, 500);
      }
    } catch (err) {
      showToast(
        "error",
        "Gagal Memblokir Pengguna",
        err instanceof Error ? err.message : "Terjadi kesalahan saat memblokir pengguna."
      );
    } finally {
      setBlockingEmail(null);
    }
  };

  const handleUnblockUser = async (target: AdminManagedUser) => {
    if (!adminToken) return;
    const cleanEmail = normalizeEmail(target.email);
    setUnblockingEmail(cleanEmail);

    try {
      const res = await unblockUserViaAdmin(adminToken, cleanEmail);
      const restoredUser = normalizeUserRecord(
        res.user || {
          ...target,
          email: cleanEmail,
          isBlocked: false,
          status: target.isPremiumActive ? "Premium Active" : "Free / Trial",
          updatedAt: new Date().toISOString(),
        }
      );

      const snapshot = readAdminSessionSnapshot();
      delete snapshot.deletedEmails[cleanEmail];
      snapshot.mutations[cleanEmail] = {
        user: restoredUser,
        pendingSync: Boolean(res.warning || res.storageMode === "memory"),
        mutatedAt: Date.now(),
      };
      writeAdminSessionSnapshot(snapshot);

      setUsers((prev) => {
        const next = prev.map((u) =>
          normalizeEmail(u.email) === cleanEmail ? restoredUser : u
        );
        usersRef.current = next;
        return next;
      });
      setLastSyncedAt(new Date().toISOString());
      if (res.warning) {
        setUsersError(res.warning);
      }
      showToast(
        res.warning ? "error" : "success",
        "Blokir Pengguna Dibuka",
        res.warning ? `${res.message} (${res.warning})` : res.message
      );
      if (!res.warning && res.storageMode === "supabase") {
        window.setTimeout(() => {
          void loadUsers({ silent: true, force: true });
        }, 500);
      }
    } catch (err) {
      showToast(
        "error",
        "Gagal Membuka Blokir",
        err instanceof Error ? err.message : "Terjadi kesalahan saat membuka blokir pengguna."
      );
    } finally {
      setUnblockingEmail(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!adminToken || !deleteTargetUser) return;
    const target = deleteTargetUser;
    const cleanEmail = normalizeEmail(target.email);
    setDeletingEmail(cleanEmail);

    try {
      const res = await deleteUserViaAdmin(adminToken, cleanEmail);

      const snapshot = readAdminSessionSnapshot();
      delete snapshot.mutations[cleanEmail];
      snapshot.deletedEmails[cleanEmail] = Date.now();
      writeAdminSessionSnapshot(snapshot);

      setUsers((prev) => {
        const next = prev.filter((u) => normalizeEmail(u.email) !== cleanEmail);
        usersRef.current = next;
        return next;
      });
      setLastSyncedAt(new Date().toISOString());
      setDeleteTargetUser(null);
      if (res.warning) {
        setUsersError(res.warning);
      }
      showToast(
        res.warning ? "error" : "success",
        "Akun Pengguna Dihapus",
        res.warning ? `${res.message} (${res.warning})` : res.message
      );
      if (!res.warning && res.storageMode === "supabase") {
        window.setTimeout(() => {
          void loadUsers({ silent: true, force: true });
        }, 500);
      }
    } catch (err) {
      showToast(
        "error",
        "Gagal Menghapus Pengguna",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghapus akun pengguna."
      );
    } finally {
      setDeletingEmail(null);
    }
  };

  const stats = useMemo(() => {
    const total = users.length;
    const blockedCount = users.filter((u) => u.isBlocked || u.status === "Diblokir").length;
    const premiumCount = users.filter(
      (u) => !u.isBlocked && u.status === "Premium Active"
    ).length;
    const pendingCount = users.filter(
      (u) => !u.isBlocked && u.status !== "Diblokir" && u.status !== "Premium Active"
    ).length;
    return { total, premiumCount, pendingCount, blockedCount };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      const blocked = Boolean(user.isBlocked || user.status === "Diblokir");
      if (statusFilter === "free" && (blocked || user.status !== "Free / Trial")) return false;
      if (statusFilter === "premium" && (blocked || user.status !== "Premium Active")) return false;
      if (statusFilter === "expired" && (blocked || user.status !== "Expired")) return false;
      if (statusFilter === "blocked" && !blocked) return false;
      if (q) {
        const uWa = (user.whatsapp || "").trim() || extractWhatsAppFromInternalEmail(user.email);
        return (
          normalizeEmail(user.email).includes(q) ||
          user.name.trim().toLowerCase().includes(q) ||
          uWa.includes(q.replace(/[\s-]+/g, ""))
        );
      }
      return true;
    });
  }, [searchQuery, statusFilter, users]);

  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/1796017701864_ec9fc373.jpg"
                alt="Superlingo"
                className="w-9 h-9 rounded-xl object-contain mix-blend-multiply"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
                Superlingo Admin
              </span>
            </div>

            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Portal Aktivasi Premium</span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Login Dashboard Admin
              </h1>
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-bold text-slate-700"
                >
                  Username
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full min-h-[44px] pl-10 pr-12 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                {loggingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>{loggingIn ? "Memverifikasi..." : "Masuk ke Dashboard Admin"}</span>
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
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
              Aktivasi Premium ({adminUsername})
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenNotifTest && (
              <button
                type="button"
                onClick={onOpenNotifTest}
                className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-sky-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5 text-sky-700" />
                <span className="hidden sm:inline">Uji Notifikasi</span>
              </button>
            )}

            <button
              type="button"
              onClick={openChangePasswordModal}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Ganti Password</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void loadUsers({ silent: true, force: true });
                void loadAffiliateRecap();
              }}
              disabled={loadingUsers}
              className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing || loadingUsers ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Change Password Modal */}
      {changePasswordOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-change-password-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>Keamanan Akun Admin</span>
                </div>
                <h2
                  id="admin-change-password-title"
                  className="text-lg font-extrabold text-slate-900"
                >
                  Ganti Password Admin
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
                disabled={changingPassword}
                aria-label="Tutup modal ganti password"
                className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {changePasswordError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{changePasswordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="admin-current-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Password Saat Ini
                </label>
                <input
                  id="admin-current-password"
                  type={showChangePasswords ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  placeholder="Masukkan password saat ini"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="admin-new-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Password Baru (minimal 8 karakter)
                </label>
                <input
                  id="admin-new-password"
                  type={showChangePasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Konfirmasi Password Baru
                </label>
                <input
                  id="admin-confirm-password"
                  type={showChangePasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-sm text-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowChangePasswords((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {showChangePasswords ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>{showChangePasswords ? "Sembunyikan password" : "Tampilkan password"}</span>
              </button>

              <div className="pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setChangePasswordOpen(false)}
                  disabled={changingPassword}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {changingPassword ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  <span>{changingPassword ? "Menyimpan..." : "Simpan Password Baru"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Block User Confirmation Modal */}
      {blockTargetUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-block-user-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                  <Ban className="w-4 h-4 shrink-0" />
                  <span>Konfirmasi Blokir Pengguna</span>
                </div>
                <h2
                  id="admin-block-user-title"
                  className="text-lg font-extrabold text-slate-900"
                >
                  Blokir Akses Pengguna?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBlockTargetUser(null)}
                disabled={Boolean(blockingEmail)}
                aria-label="Tutup modal konfirmasi blokir"
                className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1">
              <p className="text-sm font-bold text-slate-900 break-all">
                {blockTargetUser.email}
              </p>
              <p className="text-xs text-slate-600">
                {blockTargetUser.name} · Status saat ini:{" "}
                <span className="font-bold text-slate-800">{blockTargetUser.status}</span>
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Status pengguna akan berubah menjadi <span className="font-bold text-rose-700">Diblokir</span>. Pengguna tidak dapat login maupun mendaftar ulang dengan email ini hingga Anda mengklik tombol <span className="font-bold text-emerald-700">Buka Blokir</span>.
            </p>

            <div className="pt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockTargetUser(null)}
                disabled={Boolean(blockingEmail)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmBlockUser()}
                disabled={Boolean(blockingEmail)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {blockingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Ban className="w-4 h-4" />
                )}
                <span>{blockingEmail ? "Memblokir..." : "Ya, Blokir Pengguna"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTargetUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-delete-user-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Penghapusan Permanen</span>
                </div>
                <h2
                  id="admin-delete-user-title"
                  className="text-lg font-extrabold text-slate-900"
                >
                  Hapus Akun &amp; Reset Langganan?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetUser(null)}
                disabled={Boolean(deletingEmail)}
                aria-label="Tutup modal konfirmasi hapus"
                className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-1">
              <p className="text-sm font-bold text-slate-900 break-all">
                {deleteTargetUser.email}
              </p>
              <p className="text-xs text-slate-600">
                {deleteTargetUser.name} · Status saat ini:{" "}
                <span className="font-bold text-slate-800">{deleteTargetUser.status}</span>
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Akun beserta seluruh data langganan lamanya (<span className="font-bold text-slate-800">Premium / transaksi sebelumnya</span>) akan dihapus penuh dari Supabase &amp; Auth. Jika pengguna mendaftar ulang dengan email ini nanti, status akun akan dimulai bersih sebagai <span className="font-bold text-slate-800">Free / Trial</span>.
            </p>

            <div className="pt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetUser(null)}
                disabled={Boolean(deletingEmail)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteUser()}
                disabled={Boolean(deletingEmail)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {deletingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>{deletingEmail ? "Menghapus..." : "Ya, Hapus Permanen"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-50">
          <div
            role="status"
            className={`rounded-2xl border p-4 shadow-lg flex items-start gap-3 ${
              toast.kind === "success"
                ? "border-emerald-200 bg-white text-slate-900"
                : "border-rose-200 bg-white text-rose-900"
            }`}
          >
            {toast.kind === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0 space-y-0.5">
              <p className="text-xs font-extrabold">{toast.title}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{toast.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Summary Header + KPIs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Aktivasi &amp; Masa Aktif Pengguna
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Sinkronisasi real-time aktif</span>
              <span aria-hidden="true">·</span>
              <span>
                Sumber data: {storageMode === "supabase" ? "Supabase Database" : "Memori Sesi Server"}
              </span>
              {lastSyncedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Diperbarui {formatDateTimeId(lastSyncedAt)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Total Pengguna Terdaftar</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{stats.total}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Crown className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Premium Active</span>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">
              {stats.premiumCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Free / Expired</span>
            </div>
            <p className="text-2xl font-extrabold text-amber-700 tabular-nums">
              {stats.pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Diblokir</span>
            </div>
            <p className="text-2xl font-extrabold text-rose-700 tabular-nums">
              {stats.blockedCount}
            </p>
          </div>
        </div>

        {/* Quick Activation by WhatsApp (with legacy email fallback) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-extrabold text-slate-900">
              Aktivasi Cepat Berdasarkan Nomor WA
            </h2>
            <p className="text-xs text-slate-500">
              Jika status masih aktif, durasi otomatis ditambahkan dari tanggal kedaluwarsa sebelumnya.
            </p>
          </div>

          <form
            onSubmit={handleQuickActivateSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1">
              <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="tel"
                autoComplete="off"
                value={quickEmail}
                onChange={(e) => handleQuickIdentifierChange(e.target.value)}
                placeholder="Tempel nomor WA pembeli (format 628..., contoh: 6289673686625)"
                className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm text-slate-900"
              />
            </div>

            <select
              aria-label="Pilih durasi aktivasi cepat"
              value={quickDuration}
              onChange={(e) => setQuickDuration(e.target.value as AdminActivationChoice)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
            >
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={quickActivating}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
            >
              {quickActivating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CalendarPlus className="w-4 h-4" />
              )}
              <span>Aktifkan Premium</span>
            </button>
          </form>

          {quickConvertedNote && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Nomor sudah disesuaikan otomatis ke format <span className="font-bold">628...</span>. Pastikan data preview akun di bawah sudah sesuai sebelum menekan Aktifkan Premium.
              </span>
            </div>
          )}

          {quickParsed && !quickParsed.ok && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5 text-xs text-amber-950">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-medium">
                  {quickParsed.validation.message}
                </p>
              </div>
              {quickParsed.validation.suggested628 && (
                <button
                  type="button"
                  onClick={() => handleQuickConvertTo628(quickParsed.validation.suggested628!)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Ubah ke {quickParsed.validation.suggested628}</span>
                </button>
              )}
            </div>
          )}

          {quickParsed && quickParsed.ok && (
            <div
              className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                quickMatchedUser?.isBlocked || quickMatchedUser?.status === "Diblokir"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : quickMatchedUser
                    ? "border-sky-200 bg-sky-50/70 text-slate-800"
                    : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              {quickMatchedUser ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900">
                      Preview Akun Ditemukan
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        quickMatchedUser.isBlocked || quickMatchedUser.status === "Diblokir"
                          ? "bg-rose-100 text-rose-800"
                          : quickMatchedUser.status === "Premium Active"
                            ? "bg-emerald-100 text-emerald-800"
                            : quickMatchedUser.status === "Expired"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {quickMatchedUser.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
                    <p>
                      <span className="text-slate-500">Nama:</span>{" "}
                      <span className="font-bold text-slate-900">{quickMatchedUser.name}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">No. WA:</span>{" "}
                      <span className="font-bold text-slate-900 tabular-nums">
                        {quickMatchedUser.whatsapp ||
                          extractWhatsAppFromInternalEmail(quickMatchedUser.email) ||
                          "Belum tersimpan"}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500">Kedaluwarsa saat ini:</span>{" "}
                      <span className="font-bold text-slate-900">
                        {quickMatchedUser.expiresAt
                          ? formatDateId(quickMatchedUser.expiresAt)
                          : "Belum aktif"}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500">Estimasi aktif:</span>{" "}
                      <span className="font-bold text-emerald-800">
                        {previewExpiryText(
                          quickMatchedUser,
                          parseActivationChoice(quickDuration).days
                        )}
                      </span>
                    </p>
                  </div>
                  {!isWhatsAppInternalEmail(quickMatchedUser.email) && (
                    <p className="text-[11px] text-slate-500">
                      ID Akun lama: <span className="font-medium">{quickMatchedUser.email}</span>
                    </p>
                  )}
                  {(quickMatchedUser.isBlocked || quickMatchedUser.status === "Diblokir") && (
                    <p className="text-[11px] font-bold text-rose-700">
                      Akun ini sedang diblokir. Klik &quot;Buka Blokir&quot; terlebih dahulu sebelum aktivasi.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">
                    Preview Aktivasi Baru (Belum tampil di daftar lokal)
                  </p>
                  <p>
                    {quickParsed.kind === "whatsapp" ? (
                      <>
                        Sistem akan mencari nomor WA{" "}
                        <span className="font-bold tabular-nums">{quickParsed.whatsapp}</span>{" "}
                        di server terlebih dahulu. Jika belum terdaftar, aktivasi diarahkan ke akun internal WA tersebut selama{" "}
                        <span className="font-bold">
                          {parseActivationChoice(quickDuration).days} hari
                        </span>
                        .
                      </>
                    ) : (
                      <>
                        Aktivasi fallback email lama:{" "}
                        <span className="font-bold">{quickParsed.email}</span> selama{" "}
                        <span className="font-bold">
                          {parseActivationChoice(quickDuration).days} hari
                        </span>
                        .
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Akun lama yang belum memiliki nomor WA tetap dapat dicari memakai email terdaftar.
          </p>
        </section>

        {/* Admin-Only Push Notification Test */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700">
                <BellRing className="w-4 h-4 shrink-0" />
                <span>Uji Sistem Push Notification (Khusus Admin)</span>
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                Test Push Notification
              </h2>
              <p className="text-xs text-slate-500">
                Uji pengiriman melalui <code className="font-mono font-semibold">/api/notifications/webhook</code> (<code className="font-mono">x-webhook-secret</code>) dan subscription aktif di <code className="font-mono font-semibold">push_subscriptions</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span
                className={`px-2.5 py-1 rounded-lg border ${
                  notifStatus?.config.webhookConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                Webhook Secret: {notifStatus?.config.webhookConfigured ? "Siap" : "Belum Set"}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border ${
                  notifStatus?.config.webPushConfigured || notifStatus?.config.fcmConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                VAPID / FCM:{" "}
                {notifStatus?.config.webPushConfigured || notifStatus?.config.fcmConfigured
                  ? "Siap"
                  : "Belum Set"}
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 tabular-nums">
                {notifStatusLoading
                  ? "Memuat..."
                  : `${notifStatus?.registeredDeviceCount ?? 0} Perangkat Aktif`}
              </span>
              {onOpenNotifTest && (
                <button
                  type="button"
                  onClick={onOpenNotifTest}
                  className="px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 cursor-pointer"
                >
                  Konsol &amp; Log Lengkap
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleRunPushNotificationTest} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor="admin-notif-scope"
                  className="block text-[11px] font-bold text-slate-600"
                >
                  Mekanisme / Target Uji
                </label>
                <select
                  id="admin-notif-scope"
                  value={notifTestScope}
                  onChange={(e) =>
                    setNotifTestScope(
                      e.target.value as
                        | "webhook_pipeline"
                        | "active_subscriptions"
                        | "target"
                        | "current_device"
                    )
                  }
                  disabled={notifTesting}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs font-bold text-slate-800"
                >
                  <option value="webhook_pipeline">
                    Jalur Webhook + push_subscriptions
                  </option>
                  <option value="active_subscriptions">
                    Semua Subscription Aktif (push_subscriptions)
                  </option>
                  <option value="target">
                    Target user_id / Email Tertentu
                  </option>
                  <option value="current_device">
                    Perangkat Browser Admin Ini
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="admin-notif-channel"
                  className="block text-[11px] font-bold text-slate-600"
                >
                  Tipe Notifikasi Chat
                </label>
                <select
                  id="admin-notif-channel"
                  value={notifTestChannel}
                  onChange={(e) =>
                    setNotifTestChannel(e.target.value === "dm" ? "dm" : "group")
                  }
                  disabled={notifTesting}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs font-bold text-slate-800"
                >
                  <option value="group">Grup Chat (Superlingo Club)</option>
                  <option value="dm">Private Chat (1-on-1 DM)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="admin-notif-message"
                  className="block text-[11px] font-bold text-slate-600"
                >
                  Pesan Uji Coba (Opsional)
                </label>
                <input
                  id="admin-notif-message"
                  type="text"
                  value={notifMessageInput}
                  onChange={(e) => setNotifMessageInput(e.target.value)}
                  disabled={notifTesting}
                  placeholder="Kosongkan untuk teks uji standar"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs sm:text-sm text-slate-900"
                />
              </div>
            </div>

            {notifTestScope === "target" && (
              <div className="space-y-1">
                <label
                  htmlFor="admin-notif-target"
                  className="block text-[11px] font-bold text-slate-600"
                >
                  Target user_id atau Email Terdaftar di push_subscriptions
                </label>
                <input
                  id="admin-notif-target"
                  type="text"
                  list="admin-push-subscribers-list"
                  value={notifTargetInput}
                  onChange={(e) => setNotifTargetInput(e.target.value)}
                  disabled={notifTesting}
                  placeholder="Masukkan uid Firebase atau email (contoh: user@gmail.com)"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs sm:text-sm text-slate-900"
                />
                {notifStatus?.subscribers && notifStatus.subscribers.length > 0 && (
                  <datalist id="admin-push-subscribers-list">
                    {notifStatus.subscribers.map((sub) => (
                      <option
                        key={sub.uid}
                        value={sub.email || sub.uid}
                      >
                        {`${sub.displayName} (${sub.deviceCount} perangkat)`}
                      </option>
                    ))}
                  </datalist>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
              <p className="text-[11px] text-slate-500">
                {notifTestScope === "current_device" ? (
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>Menguji notifikasi langsung ke browser admin yang sedang dipakai.</span>
                  </span>
                ) : (
                  <span>
                    Menggunakan timeout otomatis 12 detik agar dashboard tetap responsif.
                  </span>
                )}
              </p>

              <button
                type="submit"
                disabled={notifTesting}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                {notifTesting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {notifTesting ? "Sedang Mengirim..." : "Test Push Notification"}
                </span>
              </button>
            </div>
          </form>

          {notifTestResult && (
            <div
              role="status"
              className={`rounded-xl border p-3.5 text-xs flex items-start gap-2.5 ${
                notifTestResult.status === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : notifTestResult.status === "sending"
                    ? "border-sky-200 bg-sky-50 text-sky-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {notifTestResult.status === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : notifTestResult.status === "sending" ? (
                <Loader2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold">{notifTestResult.title}</span>
                  {notifTestResult.checkedAt && (
                    <span className="text-[11px] opacity-75 tabular-nums">
                      ({formatDateTimeId(notifTestResult.checkedAt)})
                    </span>
                  )}
                </div>
                <p className="leading-relaxed">{notifTestResult.detail}</p>
              </div>
            </div>
          )}
        </section>

        {/* Partner Affiliate Closing & 20% Commission Recap */}
        <AdminAffiliateRecapSection
          recap={affiliateRecap}
          loading={affiliateRecapLoading}
          error={affiliateRecapError}
          onRefresh={() => void loadAffiliateRecap(true)}
          onUpdateWithdrawalStatus={handleUpdateAffiliateWithdrawalStatus}
          updatingWithdrawalId={updatingWithdrawalId}
          onConfirmTeamBonus={handleConfirmTeamLeaderBonus}
          confirmingTeamBonusKey={confirmingTeamBonusKey}
          onMarkPayrollPaid={handleMarkMonthlyPayrollPaid}
          markingPayrollKey={markingPayrollKey}
        />

        {/* Admin-Only E-Certificate Preview & Print Simulation (Client-side only, zero DB impact) */}
        <AdminCertificateTestSection />

        {usersError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{usersError}</span>
          </div>
        )}

        {/* Filter Bar + Table */}
        <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "free", label: "Baru Daftar / Free" },
                  { id: "premium", label: "Premium Active" },
                  { id: "expired", label: "Expired" },
                  { id: "blocked", label: "Diblokir" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari email atau nama..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-sky-500 focus:outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>
          </div>

          {loadingUsers ? (
            <div className="p-5 space-y-3 animate-pulse">
              <div className="h-12 bg-slate-100 rounded-xl" />
              <div className="h-12 bg-slate-100 rounded-xl" />
              <div className="h-12 bg-slate-100 rounded-xl" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                {users.length === 0
                  ? "Belum ada pengguna terdaftar yang tersinkronisasi"
                  : "Tidak ada pengguna yang cocok dengan filter"}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {users.length === 0
                  ? "Pengguna baru yang mendaftar atau login akan muncul otomatis di sini setiap 10 detik. Anda juga dapat langsung mengaktifkan akun melalui form Aktivasi Cepat Nomor WA di atas."
                  : "Coba ubah kata kunci pencarian atau pilih tab filter status lainnya."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Data Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-500">
                      <th className="py-3 px-5">Pengguna &amp; Email</th>
                      <th className="py-3 px-4">Status Akun</th>
                      <th className="py-3 px-4">Masa Aktif Premium</th>
                      <th className="py-3 px-5 text-right">Aktivasi / Perpanjang Paket</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredUsers.map((user) => {
                      const chosenOption =
                        selectedDurations[user.email] ||
                        (user.planId === "family_30_days" ? "family_30_days" : "30");
                      const chosenDays = parseActivationChoice(chosenOption).days;
                      const isBlocked = Boolean(user.isBlocked || user.status === "Diblokir");
                      const isActivating = activatingEmail === user.email;
                      const isBlocking = blockingEmail === user.email;
                      const isUnblocking = unblockingEmail === user.email;
                      const isDeleting = deletingEmail === user.email;
                      const rowBusy = isActivating || isBlocking || isUnblocking || isDeleting;
                      return (
                        <tr key={user.email} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-5 align-middle">
                            <p className="font-bold text-slate-900 break-all">
                              {user.whatsapp ||
                                extractWhatsAppFromInternalEmail(user.email) ||
                                user.email}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                              <span>{user.name}</span>
                              {user.whatsapp &&
                                !isWhatsAppInternalEmail(user.email) && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="break-all">{user.email}</span>
                                  </>
                                )}
                              {user.createdAt && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    Daftar {formatDateId(user.createdAt)}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                            {isBlocked ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 border border-rose-200 text-xs font-extrabold text-rose-700">
                                <Ban className="w-3.5 h-3.5 shrink-0" />
                                <span>Diblokir</span>
                              </span>
                            ) : user.status === "Premium Active" ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                                  <Crown className="w-4 h-4 shrink-0" />
                                  <span>Premium Active</span>
                                </span>
                                {user.familyRole === "family_master" && (
                                  <p className="text-[11px] font-bold text-emerald-700">
                                    Family Master
                                  </p>
                                )}
                                {user.familyRole === "family_member" && (
                                  <p className="text-[11px] font-bold text-sky-700">
                                    Family Member
                                  </p>
                                )}
                              </div>
                            ) : user.status === "Expired" ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>Expired</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                                <Clock className="w-4 h-4 shrink-0 text-amber-600" />
                                <span>Free / Trial</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-middle tabular-nums">
                            {isBlocked ? (
                              <span className="text-xs font-semibold text-rose-600">
                                Akses ditangguhkan
                              </span>
                            ) : user.expiresAt ? (
                              <div>
                                <p className="font-bold text-slate-900">
                                  {formatDateId(user.expiresAt)}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {user.isPremiumActive
                                    ? `Sisa ${user.remainingDays} hari`
                                    : "Masa aktif berakhir"}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Belum aktif</span>
                            )}
                          </td>

                          <td className="py-3.5 px-5 align-middle text-right">
                            <div className="inline-flex flex-col items-end gap-1">
                              <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                {isBlocked ? (
                                  <button
                                    type="button"
                                    disabled={rowBusy}
                                    onClick={() => void handleUnblockUser(user)}
                                    title={`Buka blokir ${user.email}`}
                                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                  >
                                    {isUnblocking ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Unlock className="w-3.5 h-3.5" />
                                    )}
                                    <span>{isUnblocking ? "Membuka..." : "Buka Blokir"}</span>
                                  </button>
                                ) : (
                                  <>
                                    <select
                                      aria-label={`Pilih durasi untuk ${user.email}`}
                                      value={chosenOption}
                                      disabled={rowBusy}
                                      onChange={(e) =>
                                        setSelectedDurations((prev) => ({
                                          ...prev,
                                          [user.email]: e.target.value as AdminActivationChoice,
                                        }))
                                      }
                                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
                                    >
                                      {DURATION_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>

                                    <button
                                      type="button"
                                      disabled={rowBusy}
                                      onClick={() =>
                                        void handleActivateUser(user.email, chosenOption, user.name)
                                      }
                                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                    >
                                      {isActivating ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                      )}
                                      <span>
                                        {user.isPremiumActive ? "Perpanjang" : "Aktifkan"}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={rowBusy}
                                      onClick={() => setBlockTargetUser(user)}
                                      title={`Blokir ${user.email}`}
                                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                    >
                                      {isBlocking ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Ban className="w-3.5 h-3.5" />
                                      )}
                                      <span>Blokir</span>
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  disabled={rowBusy}
                                  onClick={() => setDeleteTargetUser(user)}
                                  title={`Hapus akun ${user.email}`}
                                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                >
                                  {isDeleting ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>Hapus</span>
                                </button>
                              </div>
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {isBlocked
                                  ? 'Klik "Buka Blokir" untuk mengembalikan akses login pengguna.'
                                  : previewExpiryText(user, chosenDays)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-slate-200">
                {filteredUsers.map((user) => {
                  const chosenOption =
                    selectedDurations[user.email] ||
                    (user.planId === "family_30_days" ? "family_30_days" : "30");
                  const chosenDays = parseActivationChoice(chosenOption).days;
                  const isBlocked = Boolean(user.isBlocked || user.status === "Diblokir");
                  const isActivating = activatingEmail === user.email;
                  const isBlocking = blockingEmail === user.email;
                  const isUnblocking = unblockingEmail === user.email;
                  const isDeleting = deletingEmail === user.email;
                  const cardBusy = isActivating || isBlocking || isUnblocking || isDeleting;
                  return (
                    <div key={user.email} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 break-all">{user.email}</p>
                          <p className="text-xs text-slate-500">
                            {user.name}
                            {user.createdAt ? ` · Daftar ${formatDateId(user.createdAt)}` : ""}
                          </p>
                        </div>
                        {isBlocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 border border-rose-200 text-xs font-extrabold text-rose-700 shrink-0">
                            <Ban className="w-3.5 h-3.5" />
                            <span>Diblokir</span>
                          </span>
                        ) : user.status === "Premium Active" ? (
                          <div className="text-right shrink-0 space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700">
                              <Crown className="w-3.5 h-3.5" />
                              <span>Premium Active</span>
                            </span>
                            {user.familyRole === "family_master" && (
                              <p className="text-[11px] font-bold text-emerald-700">
                                Family Master
                              </p>
                            )}
                            {user.familyRole === "family_member" && (
                              <p className="text-[11px] font-bold text-sky-700">
                                Family Member
                              </p>
                            )}
                          </div>
                        ) : user.status === "Expired" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-700 shrink-0">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Expired</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 shrink-0">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            <span>Free / Trial</span>
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 tabular-nums">
                        <span>Masa aktif: </span>
                        <span className="font-bold text-slate-900">
                          {isBlocked
                            ? "Diblokir oleh Administrator"
                            : user.expiresAt
                              ? `${formatDateId(user.expiresAt)}${
                                  user.isPremiumActive ? ` (Sisa ${user.remainingDays} hari)` : " (Habis)"
                                }`
                              : "Belum aktif"}
                        </span>
                      </div>

                      {!isBlocked && (
                        <div className="flex flex-wrap gap-1.5">
                          {DURATION_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={cardBusy}
                              onClick={() =>
                                setSelectedDurations((prev) => ({
                                  ...prev,
                                  [user.email]: opt.value,
                                }))
                              }
                              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                                chosenOption === opt.value
                                  ? "border-sky-600 bg-sky-50 text-sky-700"
                                  : "border-slate-200 bg-white text-slate-700"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {isBlocked
                            ? 'Klik "Buka Blokir" untuk mengizinkan login kembali.'
                            : previewExpiryText(user, chosenDays)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {isBlocked ? (
                            <button
                              type="button"
                              disabled={cardBusy}
                              onClick={() => void handleUnblockUser(user)}
                              className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              {isUnblocking ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5" />
                              )}
                              <span>{isUnblocking ? "Membuka..." : "Buka Blokir"}</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={cardBusy}
                                onClick={() => setBlockTargetUser(user)}
                                className="min-h-[40px] px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                              >
                                {isBlocking ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Ban className="w-3.5 h-3.5" />
                                )}
                                <span>Blokir</span>
                              </button>
                              <button
                                type="button"
                                disabled={cardBusy}
                                onClick={() => void handleActivateUser(user.email, chosenOption, user.name)}
                                className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                              >
                                {isActivating ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>{user.isPremiumActive ? "Perpanjang" : "Aktifkan"}</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={cardBusy}
                            onClick={() => setDeleteTargetUser(user)}
                            className="min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
