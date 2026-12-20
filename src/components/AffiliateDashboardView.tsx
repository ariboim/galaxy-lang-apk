import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgePercent,
  Banknote,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  History,
  Link2,
  Loader2,
  Megaphone,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { getWibMonthKey, getWibMonthWindow } from "../../shared/teamLeader";
import {
  activatePartnerAccount,
  fetchOwnAffiliateDashboard,
  filterAffiliateReferralsByPeriod,
  summarizeAffiliateReferrals,
} from "../services/affiliateService";
import type {
  AffiliateDashboardData,
  AffiliatePayoutSettingDoc,
  AffiliateWithdrawalDoc,
} from "../types/affiliate";
import {
  buildAffiliateShareUrl,
  formatIdrCurrency,
} from "../utils/affiliateReferral";
import { AffiliateIdCardMaker } from "./AffiliateIdCardMaker";
import { AffiliateMarketingToolSection } from "./AffiliateMarketingToolSection";
import { AffiliatePayoutSection } from "./AffiliatePayoutSection";
import { AffiliateTeamLeaderSection } from "./AffiliateTeamLeaderSection";

interface AffiliateDashboardViewProps {
  uid: string;
  fullName?: string | null;
  email?: string | null;
  photoDataUrl?: string | null;
  onBack: () => void;
}

function formatReferralDate(item: {
  approvedAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}): string {
  try {
    if (typeof item.approvedAtMs === "number" && item.approvedAtMs > 0) {
      return new Date(item.approvedAtMs).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    const ts = (item.updatedAt || item.createdAt) as
      | { toDate?: () => Date; seconds?: number }
      | undefined;
    if (ts && typeof ts.toDate === "function") {
      return ts.toDate().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    if (ts && typeof ts.seconds === "number") {
      return new Date(ts.seconds * 1000).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  } catch {
    // ignore date formatting errors
  }
  return "Baru tercatat";
}

export type AffiliateDashboardTab = "overview" | "payout" | "marketing" | "idcard";

export function AffiliateDashboardView({
  uid,
  fullName,
  email,
  photoDataUrl,
  onBack,
}: AffiliateDashboardViewProps) {
  const [data, setData] = useState<AffiliateDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<AffiliateDashboardTab>("overview");

  const loadDashboard = useCallback(
    async (isManualRefresh = false) => {
      if (!uid) {
        setLoading(false);
        setRefreshing(false);
        return;
      }
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        let dashboard = await fetchOwnAffiliateDashboard(uid);
        if (!dashboard.profile) {
          try {
            const createdProfile = await activatePartnerAccount({
              uid,
              fullName,
              email,
            });
            dashboard = {
              ...dashboard,
              profile: createdProfile,
            };
          } catch (activateErr) {
            console.warn(
              "[AffiliateDashboardView] Gagal membuat/membaca profil mitra otomatis, memakai fallback aman:",
              activateErr
            );
          }
        }
        setData(dashboard);
      } catch (err) {
        console.warn("[AffiliateDashboardView] Gagal memuat Dashboard Mitra:", err);
        setErrorMessage(
          err instanceof Error && err.message
            ? err.message
            : "Gagal memuat data Dashboard Mitra. Silakan coba lagi."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [email, fullName, uid]
  );

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  const partnerCode =
    typeof data?.profile?.partnerCode === "string" ? data.profile.partnerCode.trim() : "";

  const shareUrl = useMemo(() => {
    try {
      return partnerCode ? buildAffiliateShareUrl(partnerCode) : "";
    } catch {
      return "";
    }
  }, [partnerCode]);

  const summary = useMemo(() => {
    const raw = data?.summary;
    if (!raw || typeof raw !== "object") {
      return {
        totalClosings: 0,
        approvedClosings: 0,
        pendingClosings: 0,
        totalApprovedCommissionIdr: 0,
        totalPendingCommissionIdr: 0,
        totalVolumeIdr: 0,
        totalWithdrawnOrPendingIdr: 0,
        availableCommissionIdr: 0,
      };
    }
    return {
      totalClosings: Number.isFinite(Number(raw.totalClosings)) ? Number(raw.totalClosings) : 0,
      approvedClosings: Number.isFinite(Number(raw.approvedClosings)) ? Number(raw.approvedClosings) : 0,
      pendingClosings: Number.isFinite(Number(raw.pendingClosings)) ? Number(raw.pendingClosings) : 0,
      totalApprovedCommissionIdr: Number.isFinite(Number(raw.totalApprovedCommissionIdr))
        ? Number(raw.totalApprovedCommissionIdr)
        : 0,
      totalPendingCommissionIdr: Number.isFinite(Number(raw.totalPendingCommissionIdr))
        ? Number(raw.totalPendingCommissionIdr)
        : 0,
      totalVolumeIdr: Number.isFinite(Number(raw.totalVolumeIdr)) ? Number(raw.totalVolumeIdr) : 0,
      totalWithdrawnOrPendingIdr: Number.isFinite(Number(raw.totalWithdrawnOrPendingIdr))
        ? Number(raw.totalWithdrawnOrPendingIdr)
        : 0,
      availableCommissionIdr: Number.isFinite(Number(raw.availableCommissionIdr))
        ? Number(raw.availableCommissionIdr)
        : 0,
    };
  }, [data?.summary]);

  const referrals = useMemo(
    () => (Array.isArray(data?.referrals) ? data.referrals : []),
    [data?.referrals]
  );
  const payoutSetting = data?.payoutSetting ?? null;
  const withdrawals = useMemo(
    () => (Array.isArray(data?.withdrawals) ? data.withdrawals : []),
    [data?.withdrawals]
  );

  const activePeriod = useMemo(() => {
    try {
      const candidate = data?.activePeriod;
      if (candidate && typeof candidate === "object" && candidate.periodKey && candidate.label) {
        return candidate;
      }
      return getWibMonthWindow(getWibMonthKey());
    } catch {
      return getWibMonthWindow(getWibMonthKey());
    }
  }, [data?.activePeriod]);

  const activePeriodReferrals = useMemo(() => {
    try {
      return filterAffiliateReferralsByPeriod(referrals, activePeriod.periodKey);
    } catch {
      return [];
    }
  }, [referrals, activePeriod.periodKey]);

  const resolvedLayer =
    data?.partnerLayer ?? data?.profile?.partnerLayer ?? data?.teamLeader?.partnerLayer ?? 1;
  const resolvedMemberNumber =
    data?.partnerMemberNumber ?? data?.profile?.partnerMemberNumber ?? data?.teamLeader?.partnerMemberNumber ?? null;
  const resolvedLayerLabel =
    data?.layerLabel ??
    data?.teamLeader?.layerLabel ??
    (resolvedLayer === 1
      ? "Team Leader (Layer 1 · Gross 60% / Nett 40% via Mitra)"
      : resolvedLayer === 2
        ? "Mitra (Layer 2 · Komisi 20% memotong fee leader)"
        : "Mitra (Tanpa Layer Komisi Baru)");
  const resolvedCommissionRate =
    data?.teamLeader?.commissionRate ??
    (resolvedLayer === 1 ? 60 : resolvedLayer === 2 ? 20 : 0);

  const monthlySummary = useMemo(() => {
    try {
      return summarizeAffiliateReferrals(activePeriodReferrals, withdrawals, {
        lifetimeEffectiveCommissionIdr:
          data?.teamLeader?.effectiveCommissionIdr ?? data?.summary?.effectiveCommissionIdr,
        omsetAllTeamIdr:
          data?.teamLeader?.omsetAllTeamIdr ?? data?.summary?.omsetAllTeamIdr,
        personalPp: data?.teamLeader?.personalPp ?? data?.summary?.personalPp,
        duplicatedPp: data?.teamLeader?.duplicatedPp ?? data?.summary?.duplicatedPp,
        totalPp: data?.teamLeader?.totalPp ?? data?.summary?.totalPp,
      });
    } catch {
      return {
        totalClosings: 0,
        approvedClosings: 0,
        pendingClosings: 0,
        totalApprovedCommissionIdr: 0,
        totalPendingCommissionIdr: 0,
        totalVolumeIdr: 0,
        omsetAllTeamIdr: 0,
        effectiveCommissionIdr: 0,
        personalPp: 0,
        duplicatedPp: 0,
        totalPp: 0,
        totalWithdrawnOrPendingIdr: 0,
        availableCommissionIdr: 0,
      };
    }
  }, [activePeriodReferrals, data?.summary, data?.teamLeader, withdrawals]);

  const activePeriodCommissionIdr =
    typeof data?.teamLeader?.effectiveCommissionIdr === "number"
      ? data.teamLeader.effectiveCommissionIdr
      : monthlySummary.totalApprovedCommissionIdr;
  const activePeriodOmsetAllTeamIdr =
    typeof data?.teamLeader?.omsetAllTeamIdr === "number"
      ? data.teamLeader.omsetAllTeamIdr
      : monthlySummary.totalVolumeIdr;
  const activePersonalPp =
    typeof data?.teamLeader?.personalPp === "number"
      ? data.teamLeader.personalPp
      : monthlySummary.personalPp ?? 0;
  const activeDuplicatedPp =
    typeof data?.teamLeader?.duplicatedPp === "number"
      ? data.teamLeader.duplicatedPp
      : monthlySummary.duplicatedPp ?? 0;
  const activeTotalPp =
    typeof data?.teamLeader?.totalPp === "number"
      ? data.teamLeader.totalPp
      : monthlySummary.totalPp ?? activePersonalPp;

  const monthlyHistory = useMemo(
    () =>
      Array.isArray(data?.monthlyHistory)
        ? data.monthlyHistory.filter((item) => Boolean(item && typeof item === "object" && item.period))
        : [],
    [data?.monthlyHistory]
  );

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Fallback selection copy
      try {
        const input = document.createElement("input");
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2400);
      } catch {
        // ignore clipboard unavailability
      }
    }
  };

  if (loading && !data) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 flex flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="w-7 h-7 text-sky-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">
          Memuat Dashboard Mitra Superlingo...
        </p>
      </div>
    );
  }

  if (errorMessage && !data) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-white p-6 sm:p-8 flex flex-col items-center justify-center gap-4 text-center max-w-lg mx-auto my-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-slate-900">
            Gagal Memuat Dashboard Mitra
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {errorMessage}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard(false)}
            disabled={loading || refreshing}
            className="min-h-[42px] px-5 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading || refreshing ? "animate-spin" : ""}`} />
            <span>{loading || refreshing ? "Memuat..." : "Coba Lagi"}</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-4 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Profil</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSavedPayoutSetting = (nextSetting: AffiliatePayoutSettingDoc) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            payoutSetting: nextSetting,
          }
        : prev
    );
  };

  const handleCreatedWithdrawal = (nextWithdrawal: AffiliateWithdrawalDoc) => {
    setData((prev) => {
      if (!prev) return prev;
      const nextWithdrawals = [nextWithdrawal, ...prev.withdrawals];
      return {
        ...prev,
        withdrawals: nextWithdrawals,
        summary: summarizeAffiliateReferrals(prev.referrals, nextWithdrawals),
      };
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-4 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Profil</span>
        </button>

        <button
          type="button"
          onClick={() => void loadDashboard(true)}
          disabled={refreshing}
          className="min-h-[42px] px-4 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>{refreshing ? "Memperbarui..." : "Perbarui Komisi"}</span>
        </button>
      </div>

      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 flex flex-wrap items-center justify-between gap-2">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer disabled:opacity-60"
          >
            {refreshing ? "Memuat..." : "Coba Lagi"}
          </button>
        </div>
      )}

      {/* Partner Header & Replica Affiliate Link */}
      <section className="rounded-3xl border border-sky-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-extrabold text-emerald-700 uppercase tracking-wide">
                Mitra Aktif
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">
                No. Mitra:{" "}
                <span className="font-mono font-bold text-slate-900">
                  {resolvedMemberNumber || (resolvedLayer === 3 ? "Mitra (Tanpa Layer Baru)" : partnerCode.toUpperCase())}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">
                Kode: <span className="font-mono text-sky-700">{partnerCode}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-sky-700">{resolvedLayerLabel}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Dashboard Mitra Superlingo
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {resolvedLayer === 1
                ? "Team Leader (Layer 1): komisi 60% × Omset All Team dari transaksi yang dikonfirmasi manual Admin."
                : resolvedLayer === 2
                  ? "Mitra (Layer 2): komisi 20% × omset transaksi langsung milik Anda. Transaksi pendaftar di bawah Anda hanya menduplikasi PP tanpa menambah komisi."
                  : "Status Mitra tanpa layer komisi baru. Transaksi yang dikonfirmasi Admin tetap menduplikasi PP ke sponsor langsung dan Team Leader."}
            </p>
          </div>
        </div>

        {/* Shareable Replica Link Box */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Link2 className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Link Replika / Afiliasi Anda</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono text-xs sm:text-sm font-bold text-slate-900 break-all select-all">
              {shareUrl || "Link afiliasi sedang disiapkan..."}
            </div>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                copiedLink
                  ? "bg-emerald-600 text-white"
                  : "bg-sky-500 hover:bg-sky-600 text-white"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Link Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>Salin Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Dashboard Mitra Modular Tabs */}
      <nav
        aria-label="Menu Dashboard Mitra"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border border-slate-200 bg-white"
      >
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex-1 min-w-[140px] min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            activeTab === "overview"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <TrendingUp className="w-4 h-4 shrink-0" />
          <span>Ringkasan &amp; Komisi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("payout")}
          className={`flex-1 min-w-[160px] min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            activeTab === "payout"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Banknote className="w-4 h-4 shrink-0" />
          <span>Rekening &amp; Penarikan</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("marketing")}
          className={`flex-1 min-w-[150px] min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            activeTab === "marketing"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          <span>Marketing Tool</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("idcard")}
          className={`flex-1 min-w-[150px] min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            activeTab === "idcard"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          <span>ID Card Maker</span>
        </button>
      </nav>

      {activeTab === "payout" ? (
        <AffiliatePayoutSection
          uid={uid}
          partnerCode={partnerCode}
          partnerName={data?.profile?.displayName || fullName}
          summary={summary}
          payoutSetting={payoutSetting}
          withdrawals={withdrawals}
          onSavedPayoutSetting={handleSavedPayoutSetting}
          onCreatedWithdrawal={handleCreatedWithdrawal}
        />
      ) : activeTab === "marketing" ? (
        <AffiliateMarketingToolSection partnerCode={partnerCode} shareUrl={shareUrl} />
      ) : activeTab === "idcard" ? (
        <AffiliateIdCardMaker
          uid={uid}
          partnerCode={partnerCode}
          partnerName={data?.profile?.displayName || fullName}
          email={email}
          partnerSequence={data?.partnerSequence ?? data?.profile?.partnerSequence}
          partnerMemberNumber={resolvedMemberNumber}
          partnerLayer={resolvedLayer}
          referredByCode={data?.referredByCode ?? data?.profile?.referredByCode ?? data?.teamLeader?.referredByCode}
          rootLeaderCode={data?.rootLeaderCode ?? data?.profile?.rootLeaderCode ?? data?.teamLeader?.rootLeaderCode}
          partnerRegisteredAtMs={
            data?.partnerRegisteredAtMs ?? data?.profile?.partnerRegisteredAtMs
          }
          profilePhotoDataUrl={photoDataUrl}
        />
      ) : (
        <>
          {/* Monthly Cut-Off Rule Strip */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-slate-800">
              <Calendar className="w-4 h-4 text-sky-600 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Periode Aktif: <strong className="font-extrabold text-slate-900">{activePeriod.label}</strong>{" "}
                <span aria-hidden="true">·</span> Batas closing setiap akhir bulan pukul <strong>21.00 WIB</strong>{" "}
                (<span className="tabular-nums font-semibold">{activePeriod.cutOffLabel}</span>). Transaksi setelah pukul 21.00 WIB masuk periode berikutnya, pencairan setiap <strong>tanggal 5</strong> melalui konfirmasi manual Admin.
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-emerald-700 whitespace-nowrap tabular-nums shrink-0">
              Saldo Siap Tarik: {formatIdrCurrency(summary.availableCommissionIdr)}
            </span>
          </div>

          {/* Personal & Team Leader Performance Monitor (Monthly Period) */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Ringkasan Periode ({activePeriod.label}) · {resolvedLayerLabel}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh fee bersih leader (Gross 60% − Potongan Mitra 20%), omset all team, dan PP (1 Bln = 1 PP · 3 Bln = 3 PP · 6 Bln = 6 PP · 12 Bln = 12 PP) dihitung dari transaksi yang dikonfirmasi manual Admin.
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1.5 shrink-0">
            <BadgePercent className="w-4 h-4 text-emerald-600" />
            <span>{resolvedLayer === 1 ? "Gross 60% · Nett 40% via Mitra" : `Tarif Layer: ${resolvedCommissionRate}%`}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{resolvedLayer === 1 ? "Fee Bersih Leader (Nett)" : `Komisi (Rp) · ${resolvedCommissionRate}%`}</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(activePeriodCommissionIdr)}
            </p>
            <p className="text-xs text-emerald-700 tabular-nums">
              Saldo siap tarik: {formatIdrCurrency(summary.availableCommissionIdr)}
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
              <TrendingUp className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Omset All Team</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(activePeriodOmsetAllTeamIdr)}
            </p>
            <p className="text-xs text-sky-700 tabular-nums">
              Pribadi {formatIdrCurrency(monthlySummary.totalVolumeIdr)}
              {activePeriodOmsetAllTeamIdr > monthlySummary.totalVolumeIdr
                ? ` + Tim ${formatIdrCurrency(activePeriodOmsetAllTeamIdr - monthlySummary.totalVolumeIdr)}`
                : ""}
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
              <Users className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Total PP (termasuk duplikasi)</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {Number.isInteger(activeTotalPp) ? activeTotalPp : activeTotalPp.toFixed(1)} PP
            </p>
            <p className="text-xs text-indigo-700 tabular-nums">
              Pribadi {activePersonalPp} PP + Duplikasi {activeDuplicatedPp} PP
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Transaksi Pribadi Sah</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {monthlySummary.approvedClosings}
            </p>
            <p className="text-xs text-amber-800 tabular-nums">
              {monthlySummary.pendingClosings} menunggu · BLAST2027 = 0.5 PP
            </p>
          </div>
        </div>

        {/* Referral Closings Ledger (Active Month) */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" />
              <span>Rincian Closing Pribadi · {activePeriod.label}</span>
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {activePeriodReferrals.length} catatan bulan ini
              {referrals.length > activePeriodReferrals.length
                ? ` · ${referrals.length} total semua periode`
                : ""}
            </span>
          </div>

          {activePeriodReferrals.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                Belum ada closing paket premium pada periode {activePeriod.label}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Bagikan link{" "}
                <span className="font-mono font-bold text-sky-700 break-all">
                  {shareUrl}
                </span>{" "}
                ke calon pengguna. Saat mereka mendaftar dan upgrade paket Premium sebelum cut-off {activePeriod.cutOffLabel}, komisi 20% otomatis tercatat di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activePeriodReferrals.map((item) => {
                const isApproved = item.status === "approved";
                const isRejected = item.status === "rejected";
                const statusLabel = isApproved
                  ? "Closing Sah · Komisi 20% Aktif"
                  : isRejected
                    ? "Dibatalkan"
                    : "Menunggu Konfirmasi Pembayaran";

                return (
                  <div
                    key={item.buyerUid || item.orderRef || item.buyerLabel}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 truncate">
                          {item.buyerLabel}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.planLabel}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>Ref {item.orderRef}</span>
                        <span aria-hidden="true">·</span>
                        <span>Harga {formatIdrCurrency(item.planPriceIdr)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-indigo-700">
                          {item.ppValue ?? 1} PP{item.isPromoBlast2027 ? " (BLAST2027 · 70%)" : ""}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatReferralDate(item)}</span>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0 space-y-0.5">
                      <p
                        className={`text-sm font-extrabold tabular-nums ${
                          isApproved
                            ? "text-emerald-700"
                            : isRejected
                              ? "text-slate-400 line-through"
                              : "text-amber-700"
                        }`}
                      >
                        {item.commissionEligible === false || item.commissionRate === 0
                          ? "Rp 0 (Duplikasi PP)"
                          : `+${formatIdrCurrency(item.commissionIdr)}`}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          isApproved
                            ? "text-emerald-600"
                            : isRejected
                              ? "text-rose-600"
                              : "text-amber-600"
                        }`}
                      >
                        {statusLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

          <AffiliateTeamLeaderSection
            partnerCode={partnerCode}
            leaderName={data?.profile?.displayName || fullName || "Team Leader"}
            teamLeader={data?.teamLeader}
            activePeriod={activePeriod}
          />

          {/* Monthly Cut-Off Archive (Personal + Team Leader Performance History) */}
          {monthlyHistory.length > 0 && (
            <section
              aria-label="Riwayat Cut-Off Performa Bulanan"
              className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 inline-flex items-center gap-2">
                    <History className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>Riwayat Cut-Off Performa &amp; Penggajian Bulanan</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Rekap otomatis performa pribadi dan Team Leader per periode cut-off (akhir bulan pukul 21.00 WIB · pencairan tanggal 5).
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {monthlyHistory.length} periode tercatat
                </span>
              </div>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                {monthlyHistory.map((hist) => (
                  <div
                    key={hist.period.periodKey}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 tabular-nums"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {hist.period.label}
                        </span>
                        <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-bold ${
                            hist.payrollStatus === "Sudah Dibayar"
                              ? "text-emerald-700"
                              : hist.payrollStatus === "Siap Penggajian"
                                ? "text-amber-800"
                                : "text-sky-700"
                          }`}
                        >
                          {hist.payrollStatus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {hist.partnerLayer === 1 ? "Fee Nett (Rp)" : "Komisi (Rp)"}:{" "}
                        <strong className="text-slate-800">{formatIdrCurrency(hist.effectiveCommissionIdr ?? hist.personalCommissionIdr)}</strong>
                        {" · "}
                        Omset All Team: <strong className="text-slate-800">{formatIdrCurrency(hist.omsetAllTeamIdr ?? hist.personalVolumeIdr)}</strong>
                        {" · "}
                        Total PP: <strong className="text-indigo-700">{hist.totalPp ?? hist.personalClosingCount} PP</strong>
                        {hist.highestReachedTierName ? ` · ${hist.highestReachedTierName}` : ""}
                      </p>
                    </div>

                    <div className="md:text-right shrink-0 space-y-0.5">
                      <p className="text-sm font-extrabold text-emerald-700">
                        Total Take Home Pay: {formatIdrCurrency(hist.totalPayableIdr)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {hist.partnerLayer === 1 ? "Fee Nett" : "Komisi"} ({formatIdrCurrency(hist.effectiveCommissionIdr ?? hist.personalCommissionIdr)})
                        {(hist.totalAllowanceIdr ?? 0) > 0
                          ? ` + Tunjangan (${formatIdrCurrency(hist.totalAllowanceIdr ?? 0)})`
                          : ""}
                        {hist.teamConfirmedBonusIdr > 0
                          ? ` + Bonus Tim (${formatIdrCurrency(hist.teamConfirmedBonusIdr)})`
                          : ""}
                        {hist.teamPendingBonusIdr > 0
                          ? ` · Pending konfirmasi ${formatIdrCurrency(hist.teamPendingBonusIdr)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
