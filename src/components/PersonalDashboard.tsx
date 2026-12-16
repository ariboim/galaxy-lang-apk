import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  Award,
  BadgePercent,
  Bell,
  BellOff,
  BookOpenCheck,
  Camera,
  Check,
  Clock,
  Crown,
  Edit3,
  Eye,
  Globe,
  Loader2,
  Lock,
  LogOut,
  MessageSquareHeart,
  PlayCircle,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";
import type {
  FamilyPackStatusPayload,
  GalaxyPass,
  LanguageItem,
  LanguageProgressDoc,
  SubscriptionTier,
  UserProfileDoc,
} from "../types";
import type { AdvanceCertificateRecord } from "../utils/advanceCertificate";
import {
  compressAndCropProfilePhoto,
  deriveSubscriptionTier,
  fetchOwnProfilePhotoFromBackend,
  removeProfilePhoto,
  saveProfilePhoto,
  updateFullNameInFirestore,
} from "../services/userAccountService";
import {
  ProtectedAvatarViewerModal,
  ProtectedProfileAvatar,
} from "./ProtectedProfileAvatar";
import {
  disableUserPushNotifications,
  enableUserPushNotifications,
  fetchUserNotificationStatus,
  getBrowserNotificationPermission,
  isPushSupportedInBrowser,
  syncExistingPushSubscriptionSilently,
} from "../services/notificationService";
import { FamilyPackDashboardSection } from "./FamilyPackDashboardSection";

interface PersonalDashboardProps {
  profile: UserProfileDoc | null;
  languageProgressList: LanguageProgressDoc[];
  activeLanguage: LanguageItem;
  activePass?: GalaxyPass | null;
  hasActivePass?: boolean;
  isKidsMode?: boolean;
  loading: boolean;
  clubOnlineCount?: number | null;
  clubSummaryLoading?: boolean;
  onSelectLanguage: (langCode: string) => void;
  onStartLearning: () => void;
  onOpenSubscription: () => void;
  onOpenUpgradePage: () => void;
  onOpenClub: () => void;
  onOpenVideoLessons: () => void;
  isAffiliatePartner?: boolean;
  onOpenAffiliate?: () => void;
  earnedCertificates?: AdvanceCertificateRecord[];
  onOpenCertificate?: (record: AdvanceCertificateRecord) => void;
  onSignOut: () => Promise<void>;
}

const LEVEL_LABELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function formatPracticeDuration(minutes: number): string {
  const safeMins = Math.max(0, Math.round(minutes));
  if (safeMins < 60) {
    return `${safeMins} menit`;
  }
  const hours = safeMins / 60;
  return `${hours.toFixed(1)} jam`;
}

function getTierStyles(tier: SubscriptionTier): {
  label: string;
  containerClass: string;
  icon: typeof ShieldCheck;
  description: string;
} {
  if (tier === "Premium" || tier === "Pro") {
    return {
      label: "PREMIUM",
      containerClass: "bg-emerald-50 border-emerald-200 text-emerald-900",
      icon: Crown,
      description: "Akses penuh AI Tutor native, pelafalan audio, & seluruh modul tanpa batas.",
    };
  }
  return {
    label: "Free",
    containerClass: "bg-slate-100 border-slate-200 text-slate-700",
    icon: ShieldCheck,
    description: "Paket dasar dengan 1x sesi Free Trial & pengenalan huruf.",
  };
}

export function PersonalDashboard({
  profile,
  languageProgressList,
  activeLanguage,
  activePass,
  hasActivePass = false,
  isKidsMode = false,
  loading,
  clubOnlineCount = null,
  clubSummaryLoading = false,
  onSelectLanguage,
  onStartLearning,
  onOpenSubscription,
  onOpenUpgradePage,
  onOpenClub,
  onOpenVideoLessons,
  isAffiliatePartner = false,
  onOpenAffiliate,
  earnedCertificates = [],
  onOpenCertificate,
  onSignOut,
}: PersonalDashboardProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);
  const [localPhotoOverride, setLocalPhotoOverride] = useState<string | null>(null);
  const [backendFallbackPhoto, setBackendFallbackPhoto] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => getBrowserNotificationPermission());
  const [notifSubscribed, setNotifSubscribed] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [familyStatus, setFamilyStatus] = useState<FamilyPackStatusPayload | null>(null);

  const profileUid = profile?.uid || "";
  const profilePhoto = profile?.photoDataUrl || "";

  useEffect(() => {
    setLocalPhotoOverride(null);
  }, [profileUid, profilePhoto]);

  useEffect(() => {
    if (!profileUid) return;
    let active = true;
    const perm = getBrowserNotificationPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      void syncExistingPushSubscriptionSilently();
    }
    void fetchUserNotificationStatus().then((status) => {
      if (active && status) {
        setNotifSubscribed(Boolean(status.subscribed));
      }
    });
    return () => {
      active = false;
    };
  }, [profileUid]);

  useEffect(() => {
    if (!profileUid || profilePhoto) {
      return;
    }
    let active = true;
    void fetchOwnProfilePhotoFromBackend().then((fetched) => {
      if (active && fetched) {
        setBackendFallbackPhoto(fetched);
      }
    });
    return () => {
      active = false;
    };
  }, [profilePhoto, profileUid]);

  const handleToggleClubNotifications = async () => {
    if (notifBusy) return;
    setNotifBusy(true);
    setNotifFeedback(null);
    try {
      if (notifPermission === "granted" && notifSubscribed) {
        const removed = await disableUserPushNotifications();
        if (removed) {
          setNotifSubscribed(false);
          setNotifFeedback("Notifikasi push di perangkat ini dinonaktifkan.");
        } else {
          setNotifFeedback("Gagal menonaktifkan notifikasi saat ini.");
        }
      } else {
        const res = await enableUserPushNotifications({ requestPermission: true });
        setNotifPermission(res.permission);
        setNotifSubscribed(Boolean(res.subscribedOnServer));
        setNotifFeedback(res.message);
      }
    } finally {
      setNotifBusy(false);
    }
  };

  if (loading || !profile) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 animate-pulse">
        <div className="h-6 w-48 bg-slate-100 rounded-xl" />
        <div className="h-4 w-72 bg-slate-100 rounded-lg" />
        <div className="h-24 w-full bg-slate-100 rounded-2xl" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
          <div className="h-24 bg-slate-100 rounded-2xl" />
        </div>
      </section>
    );
  }

  const effectivePhotoUrl =
    localPhotoOverride !== null
      ? localPhotoOverride
      : profile.photoDataUrl || backendFallbackPhoto || "";

  const profileHasValidExpiry =
    !profile.subscriptionExpiresAt || profile.subscriptionExpiresAt > Date.now();
  const effectiveTier: SubscriptionTier =
    hasActivePass && activePass
      ? deriveSubscriptionTier(activePass, activeLanguage.code)
      : profile.subscriptionTier !== "Free" && profileHasValidExpiry
        ? "Premium"
        : "Free";
  const effectiveExpiresAt = Math.max(
    profile.subscriptionExpiresAt || 0,
    hasActivePass && activePass ? activePass.expiresAt : 0
  );
  const effectivePlanLabel =
    hasActivePass && activePass
      ? activePass.planLabel || "Superlingo PREMIUM"
      : profile.subscriptionTier !== "Free" && profile.subscriptionPlanLabel
        ? profile.subscriptionPlanLabel
        : profile.subscriptionPlanLabel;

  const tierMeta = getTierStyles(effectiveTier);
  const TierIcon = tierMeta.icon;
  const isFreeTrialAvailable =
    effectiveTier === "Free" &&
    !hasActivePass &&
    (profile.accountStatus === "free_trial" || profile.trialUsed === false);
  const expiryFormatted =
    effectiveExpiresAt > Date.now()
      ? new Date(effectiveExpiresAt).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  const handleOpenEditName = () => {
    setDraftName(profile.fullName);
    setNameError(null);
    setEditingName(true);
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (draftName.trim().length < 2) {
      setNameError("Nama minimal 2 karakter.");
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await updateFullNameInFirestore(profile.uid, draftName);
      setEditingName(false);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : "Gagal memperbarui nama.");
    } finally {
      setSavingName(false);
    }
  };

  const handleSignOutClick = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleOpenPhotoModal = () => {
    setPhotoError(null);
    setPhotoSuccess(null);
    setPhotoModalOpen(true);
  };

  const handlePhotoFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setSavingPhoto(true);
    setPhotoError(null);
    setPhotoSuccess(null);
    try {
      const compressed = await compressAndCropProfilePhoto(file);
      const savedUrl = await saveProfilePhoto(profile.uid, compressed);
      setLocalPhotoOverride(savedUrl);
      setBackendFallbackPhoto(savedUrl);
      setPhotoSuccess("Foto profil berhasil disimpan & tersinkronisasi ke Superlingo Club.");
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Gagal mengunggah foto profil.");
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (savingPhoto || !effectivePhotoUrl) return;
    setSavingPhoto(true);
    setPhotoError(null);
    setPhotoSuccess(null);
    try {
      await removeProfilePhoto(profile.uid);
      setLocalPhotoOverride("");
      setBackendFallbackPhoto("");
      setPhotoSuccess("Foto profil berhasil dihapus.");
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Gagal menghapus foto profil.");
    } finally {
      setSavingPhoto(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Greeting & Active Subscription Tier */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <ProtectedProfileAvatar
                photoDataUrl={effectivePhotoUrl}
                displayName={profile.fullName}
                sizePx={64}
                roundedClassName="rounded-2xl"
                textSizeClassName="text-lg"
                onClick={handleOpenPhotoModal}
                title="Upload atau lihat foto profil"
              />
              <button
                type="button"
                onClick={handleOpenPhotoModal}
                aria-label="Upload atau ganti foto profil"
                title="Upload / Ganti Foto Profil"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl bg-slate-900 hover:bg-slate-800 text-white border-2 border-white flex items-center justify-center shadow-sm cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="truncate">{profile.email}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold text-amber-600">
                  {profile.streak} hari streak
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold text-sky-600">
                  {profile.xp} XP
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
                Selamat Datang Kembali, {profile.fullName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenPhotoModal}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-sky-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{effectivePhotoUrl ? "Foto Profil" : "Upload Foto"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenEditName}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Nama</span>
            </button>

            {onOpenAffiliate && (
              <button
                type="button"
                onClick={onOpenAffiliate}
                className={`min-h-[40px] px-3.5 py-2 rounded-2xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  isAffiliatePartner
                    ? "border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                    : "border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900"
                }`}
              >
                <BadgePercent className="w-3.5 h-3.5" />
                <span>
                  {isAffiliatePartner ? "Dashboard Mitra" : "Aktivasi Jadi Mitra"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOutClick}
              disabled={signingOut}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {signingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {editingName && (
          <form
            onSubmit={handleSaveName}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Nama lengkap baru"
                maxLength={100}
                className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingName}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {savingName ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            </div>
            {nameError && <p className="text-xs font-medium text-rose-600">{nameError}</p>}
          </form>
        )}

        {/* Active Subscription Status Panel */}
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${tierMeta.containerClass}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/80 flex items-center justify-center shrink-0">
              <TierIcon className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wide opacity-80">
                  Status Paket
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sm font-extrabold">
                  Paket {tierMeta.label}
                </span>
                {effectiveTier !== "Free" ? (
                  <>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">
                      <Crown className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                      <span>PREMIUM</span>
                    </span>
                    {(familyStatus?.role === "family_master" ||
                      activePass?.familyRole === "family_master") && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                        <Users className="w-3 h-3 shrink-0" />
                        <span>Family Master</span>
                      </span>
                    )}
                    {(familyStatus?.role === "family_member" ||
                      activePass?.familyRole === "family_member") && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-sky-100 text-sky-800">
                        <Users className="w-3 h-3 shrink-0" />
                        <span>Family Member</span>
                      </span>
                    )}
                  </>
                ) : (
                  isFreeTrialAvailable && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                      Free Trial Available
                    </span>
                  )
                )}
                {expiryFormatted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-xs font-semibold tabular-nums">
                      Aktif s/d {expiryFormatted}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {effectivePlanLabel && effectiveTier !== "Free"
                  ? `${effectivePlanLabel} · ${tierMeta.description}`
                  : isFreeTrialAvailable
                    ? "Free Trial Available aktif — nikmati 1x sesi belajar gratis sebelum berlangganan via Mayar."
                    : tierMeta.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSubscription}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {effectiveTier === "Free" ? "Upgrade Paket" : "Kelola Paket"}
            </button>
          </div>
        </div>
      </section>

      {/* Family Pack Dashboard (shown only for active Family Master or Family Member) */}
      <FamilyPackDashboardSection
        isAuthenticated={Boolean(profile?.uid)}
        userEmail={profile?.email}
        activePass={activePass}
        hasActivePass={effectiveTier !== "Free"}
        onStatusResolved={setFamilyStatus}
      />

      {/* Trial User Upgrade Promo Banner */}
      {effectiveTier === "Free" && (
        <section aria-label="Promo Upgrade Superlingo Club">
          <button
            type="button"
            onClick={onOpenUpgradePage}
            aria-label="Upgrade Premium sekarang dan gabung Superlingo Club"
            className="group w-full rounded-3xl overflow-hidden border border-slate-200 bg-white hover:border-sky-300 transition-all text-left cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <img
              src="/assets/aistudio/IMG_20261204_135949_db80c4de.jpg"
              alt="Superlingo Club: Komunitas Eksklusif untuk Kamu — Upgrade Premium Sekarang"
              className="w-full h-auto block object-cover transition-transform duration-300 group-hover:scale-[1.01]"
            />
          </button>
        </section>
      )}

      {/* Dynamic Learning Progress Visualization */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Laporan Progres Belajar
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Statistik belajar tersinkronisasi untuk akun Anda ({activeLanguage.flag}{" "}
              {activeLanguage.name})
            </p>
          </div>
          <button
            type="button"
            onClick={onStartLearning}
            className="min-h-[40px] px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Lanjutkan Belajar
          </button>
        </div>

        {/* Main Progress Bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-bold text-slate-800">
              Persentase Modul Selesai
            </span>
            <span className="font-extrabold text-sky-700 tabular-nums">
              {profile.progressPercentage}% ({profile.modulesCompleted}/{profile.totalModules} modul)
            </span>
          </div>
          <div
            className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={profile.progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-300"
              style={{ width: `${Math.max(0, Math.min(100, profile.progressPercentage))}%` }}
            />
          </div>
        </div>

        {/* 4 Key Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <TrendingUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Level Bahasa</span>
            </div>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              {LEVEL_LABELS[profile.languageLevel] || "Beginner"}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {activeLanguage.flag} {profile.activeLanguageName}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Modul Selesai</span>
            </div>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
              {profile.modulesCompleted} / {profile.totalModules}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {profile.progressPercentage}% tuntas
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Total Jam Latihan</span>
            </div>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
              {formatPracticeDuration(profile.totalPracticeMinutes)}
            </p>
            <p className="text-xs text-slate-500">Akumulasi sesi aktif</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Skor Terakhir</span>
            </div>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 tabular-nums">
              {profile.lastScore > 0 ? `${profile.lastScore} / 100` : "Belum ada"}
            </p>
            <p className="text-xs text-slate-500">Latihan terakhir</p>
          </div>
        </div>

        {/* Per-Language Progress Breakdown */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600" />
              <span>Pencapaian per Bahasa</span>
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {languageProgressList.length} bahasa aktif
            </span>
          </div>

          {languageProgressList.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-3">
              <Target className="w-7 h-7 text-sky-500 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800">
                  Belum ada modul selesai tercatat
                </p>
                <p className="text-xs text-slate-500">
                  Selesaikan satu sesi di Unit 0 atau Unit 1 untuk mulai merekam skor dan jam latihan Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartLearning}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
              >
                Mulai Sesi Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {languageProgressList.map((item) => {
                const langObj = LANGUAGES.find((l) => l.code === item.languageCode);
                return (
                  <div
                    key={item.languageCode}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-lg leading-none shrink-0">
                            {langObj?.flag || "🌐"}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900 truncate">
                            {item.languageName}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-semibold text-slate-500">
                            {LEVEL_LABELS[item.languageLevel] || "Beginner"}
                          </span>
                        </div>
                        <span className="text-xs font-extrabold text-sky-700 tabular-nums shrink-0">
                          {item.progressPercentage}%
                        </span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-500"
                          style={{
                            width: `${Math.max(0, Math.min(100, item.progressPercentage))}%`,
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>
                          {item.modulesCompleted}/{item.totalModules} modul
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatPracticeDuration(item.practiceMinutes)}</span>
                        {item.lastScore > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Skor terakhir {item.lastScore}/100</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectLanguage(item.languageCode)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      Buka Bahasa
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Earned Advance E-Certificates (Shown automatically once Advance 100% unlocked) */}
      {earnedCertificates.length > 0 && onOpenCertificate && (
        <section
          aria-label="E-Certificate Advance Saya"
          className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/40 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  E-Certificate Level Advance
                </h2>
                <p className="text-xs text-slate-600">
                  Terbuka otomatis setelah menuntaskan 100% section level Advance.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {earnedCertificates.map((cert) => (
              <div
                key={`${cert.certificateNumber}-${cert.languageCode}`}
                className="rounded-2xl border border-emerald-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold">
                    <span className="text-sm font-extrabold text-slate-900">
                      {cert.languageFlag} {cert.languageName} · Level {cert.levelLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {cert.certificateNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Atas nama <span className="font-bold text-slate-800">{cert.recipientName}</span>{" "}
                    · Selesai {cert.completedAtFormatted}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCertificate(cert)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <Award className="w-4 h-4 shrink-0" />
                  <span>Lihat &amp; Cetak PDF</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Superlingo Club Exclusive Community Card (Directly below Laporan Progres Belajar) */}
      <section
        aria-label="Superlingo Club"
        className={`rounded-3xl border p-5 sm:p-6 transition-colors ${
          effectiveTier !== "Free"
            ? "border-emerald-200 bg-emerald-50/40"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                effectiveTier !== "Free"
                  ? "bg-emerald-600 text-white"
                  : "bg-sky-50 text-sky-600 border border-sky-200"
              }`}
            >
              <MessageSquareHeart className="w-6 h-6" />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Superlingo Club
                </h2>
                {isKidsMode ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-extrabold">
                    <span>Mode For Kids · Room Komunitas Dinonaktifkan</span>
                  </span>
                ) : effectiveTier !== "Free" ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold">
                    <span className="w-2 h-2 rounded-full bg-emerald-200" />
                    <Users className="w-3 h-3" />
                    <span className="tabular-nums">
                      {clubSummaryLoading && clubOnlineCount === null
                        ? "Memuat online..."
                        : `${Math.max(1, clubOnlineCount ?? 1)} Member Online`}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-extrabold">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>PREMIUM ONLY</span>
                  </span>
                )}
              </div>

              {isKidsMode ? (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Chat komunitas (Room Rame-Rame) tidak tersedia di mode For Kids demi keamanan anak. Ketuk untuk info &amp; chat privat 1-on-1 sesama For Kids.
                </p>
              ) : effectiveTier !== "Free" ? (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Ngobrol santai bareng member Premium lain di Room Rame-Rame, Chat Privat 1-on-1, terjemahan otomatis lintas bahasa, &amp; Cek Kalimat AI.
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Gabung komunitas eksklusif member Premium: akses Group Chat Room lintas bahasa, Chat Privat 1-on-1, Topik Bahasa Harian, &amp; koreksi kalimat AI.
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {isKidsMode ? (
              <button
                type="button"
                onClick={onOpenClub}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Info Mode For Kids</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : effectiveTier !== "Free" ? (
              <button
                type="button"
                onClick={onOpenClub}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Masuk ke Club</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenUpgradePage}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
                <span>Upgrade untuk Akses</span>
              </button>
            )}
          </div>
        </div>

        {effectiveTier !== "Free" && isPushSupportedInBrowser() && (
          <div className="mt-4 pt-3.5 border-t border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0">
              {notifPermission === "denied" ? (
                <BellOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <Bell className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">
                  {notifPermission === "granted" && notifSubscribed
                    ? "Notifikasi Pesan Baru Aktif"
                    : notifPermission === "denied"
                      ? "Izin Notifikasi Diblokir Browser"
                      : "Aktifkan Notifikasi Pesan Baru"}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug">
                  {notifFeedback
                    ? notifFeedback
                    : notifPermission === "denied"
                      ? "Izinkan notifikasi dari pengaturan browser agar tahu saat ada chat baru di Club."
                      : "Terima pemberitahuan langsung saat ada pesan baru di Room Rame-Rame atau Chat Privat."}
                </p>
              </div>
            </div>

            {notifPermission !== "denied" && (
              <button
                type="button"
                disabled={notifBusy}
                onClick={() => void handleToggleClubNotifications()}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                  notifPermission === "granted" && notifSubscribed
                    ? "border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                {notifBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : notifPermission === "granted" && notifSubscribed ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Bell className="w-3.5 h-3.5" />
                )}
                <span>
                  {notifPermission === "granted" && notifSubscribed
                    ? "Notifikasi Aktif"
                    : "Aktifkan Notifikasi"}
                </span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Video Lessons Card */}
      <section
        aria-label="Video Lessons"
        className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <PlayCircle className="w-6 h-6" />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Video Lessons
                </h2>
                <span className="text-xs font-extrabold text-sky-700">
                  +3 XP / Video
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Tonton klip singkat kategori Business, Media, &amp; Social lengkap dengan transkrip audio native untuk melatih pemahaman nyata.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenVideoLessons}
              className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Buka Video Lessons</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Profile Photo Upload & Privacy Management Modal */}
      {photoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !savingPhoto && setPhotoModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Foto Profil Akun
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tampil di Dashboard &amp; status member Superlingo Club
                </p>
              </div>
              <button
                type="button"
                disabled={savingPhoto}
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Tutup modal foto profil"
                className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 py-2">
              <ProtectedProfileAvatar
                photoDataUrl={effectivePhotoUrl}
                displayName={profile.fullName}
                sizePx={112}
                roundedClassName="rounded-3xl"
                textSizeClassName="text-3xl"
                onClick={
                  effectivePhotoUrl
                    ? () => {
                        setViewerOpen(true);
                      }
                    : undefined
                }
              />
              <p className="text-xs font-bold text-slate-800">{profile.fullName}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 flex items-start gap-2.5 text-xs text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">
                <strong>Aturan Privasi:</strong> Foto profil hanya bisa dilihat dan dilindungi fitur anti-screenshot, watermark, serta pemblokiran unduh/cetak demi keamanan member.
              </p>
            </div>

            {photoError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {photoError}
              </div>
            )}

            {photoSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                {photoSuccess}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoFileSelected}
              className="hidden"
            />

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={savingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>
                  {savingPhoto
                    ? "Memproses & Menyimpan..."
                    : effectivePhotoUrl
                      ? "Ganti Foto Profil (JPG/PNG/WEBP)"
                      : "Pilih & Upload Foto (JPG/PNG/WEBP)"}
                </span>
              </button>

              {effectivePhotoUrl && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={savingPhoto}
                    onClick={() => setViewerOpen(true)}
                    className="min-h-[42px] px-3 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-600" />
                    <span>Mode Lihat</span>
                  </button>

                  <button
                    type="button"
                    disabled={savingPhoto}
                    onClick={() => void handleRemovePhoto()}
                    className="min-h-[42px] px-3 py-2 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ProtectedAvatarViewerModal
        isOpen={viewerOpen}
        photoDataUrl={effectivePhotoUrl}
        displayName={profile.fullName}
        viewerLabel={profile.email || profile.fullName}
        isOnline={true}
        subtitle={`Profil Anda · ${profile.email}`}
        onClose={() => setViewerOpen(false)}
      />
    </div>
  );
}
