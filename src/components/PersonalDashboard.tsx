import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Check,
  Clock,
  Crown,
  Edit3,
  Globe,
  Loader2,
  Lock,
  LogOut,
  MessageSquareHeart,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";
import type {
  GalaxyPass,
  LanguageItem,
  LanguageProgressDoc,
  SubscriptionTier,
  UserProfileDoc,
} from "../types";
import {
  deriveSubscriptionTier,
  updateFullNameInFirestore,
} from "../services/userAccountService";

interface PersonalDashboardProps {
  profile: UserProfileDoc | null;
  languageProgressList: LanguageProgressDoc[];
  activeLanguage: LanguageItem;
  activePass?: GalaxyPass | null;
  hasActivePass?: boolean;
  loading: boolean;
  clubOnlineCount?: number | null;
  clubSummaryLoading?: boolean;
  onSelectLanguage: (langCode: string) => void;
  onStartLearning: () => void;
  onOpenSubscription: () => void;
  onOpenUpgradePage: () => void;
  onOpenClub: () => void;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "G";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PersonalDashboard({
  profile,
  languageProgressList,
  activeLanguage,
  activePass,
  hasActivePass = false,
  loading,
  clubOnlineCount = null,
  clubSummaryLoading = false,
  onSelectLanguage,
  onStartLearning,
  onOpenSubscription,
  onOpenUpgradePage,
  onOpenClub,
  onSignOut,
}: PersonalDashboardProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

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

  return (
    <div className="space-y-5">
      {/* Greeting & Active Subscription Tier */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-sky-500 text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0">
              {getInitials(profile.fullName)}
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenEditName}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Nama</span>
            </button>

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
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">
                    <Crown className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                    <span>PREMIUM</span>
                  </span>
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
                {effectiveTier !== "Free" ? (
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

              {effectiveTier !== "Free" ? (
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
            {effectiveTier !== "Free" ? (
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
      </section>
    </div>
  );
}
