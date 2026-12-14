import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgePercent,
  Banknote,
  Check,
  Clock,
  Copy,
  CreditCard,
  Link2,
  Loader2,
  Megaphone,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  activatePartnerAccount,
  fetchOwnAffiliateDashboard,
  summarizeAffiliateReferrals,
} from "../services/affiliateService";
import type {
  AffiliateDashboardData,
  AffiliatePayoutSettingDoc,
  AffiliateWithdrawalDoc,
} from "../types/affiliate";
import {
  AFFILIATE_COMMISSION_RATE,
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
      if (!uid) return;
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        let dashboard = await fetchOwnAffiliateDashboard(uid);
        if (!dashboard.profile) {
          const createdProfile = await activatePartnerAccount({
            uid,
            fullName,
            email,
          });
          dashboard = {
            ...dashboard,
            profile: createdProfile,
          };
        }
        setData(dashboard);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Gagal memuat data Dashboard Mitra."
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

  const partnerCode = data?.profile?.partnerCode || "";
  const shareUrl = useMemo(
    () => (partnerCode ? buildAffiliateShareUrl(partnerCode) : ""),
    [partnerCode]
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

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 flex flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="w-7 h-7 text-sky-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">
          Memuat Dashboard Mitra Superlingo...
        </p>
      </div>
    );
  }

  const summary = data?.summary ?? {
    totalClosings: 0,
    approvedClosings: 0,
    pendingClosings: 0,
    totalApprovedCommissionIdr: 0,
    totalPendingCommissionIdr: 0,
    totalVolumeIdr: 0,
    totalWithdrawnOrPendingIdr: 0,
    availableCommissionIdr: 0,
  };
  const referrals = data?.referrals ?? [];
  const payoutSetting = data?.payoutSetting ?? null;
  const withdrawals = data?.withdrawals ?? [];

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
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {errorMessage}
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
                Kode: <span className="font-mono text-sky-700">{partnerCode}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">
                Komisi {AFFILIATE_COMMISSION_RATE}% per closing
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Dashboard Mitra Superlingo
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Bagikan link afiliasi pribadimu. Setiap closing paket premium melalui link ini menghasilkan komisi 20%.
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
              {shareUrl}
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
          partnerMemberNumber={
            data?.partnerMemberNumber ?? data?.profile?.partnerMemberNumber
          }
          partnerRegisteredAtMs={
            data?.partnerRegisteredAtMs ?? data?.profile?.partnerRegisteredAtMs
          }
          profilePhotoDataUrl={photoDataUrl}
        />
      ) : (
        <>
          {/* Personal Commission Monitor (20% per Closing) */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Performa Pribadi · Panel Pantau Komisi ({AFFILIATE_COMMISSION_RATE}%)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perhitungan otomatis 20% dari setiap closing paket premium pribadi yang masuk lewat link afiliasimu (tidak tercampur dengan duplikasi tim).
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1.5">
            <BadgePercent className="w-4 h-4 text-emerald-600" />
            <span>Skema Komisi Tetap 20%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Komisi Terkonfirmasi (20%)</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(summary.totalApprovedCommissionIdr)}
            </p>
            <p className="text-xs text-emerald-700 tabular-nums">
              Dari {summary.approvedClosings} closing paket premium aktif
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Komisi Pending</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(summary.totalPendingCommissionIdr)}
            </p>
            <p className="text-xs text-amber-800 tabular-nums">
              {summary.pendingClosings} transaksi menunggu pembayaran/konfirmasi
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <TrendingUp className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Total Closing Premium</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {summary.totalClosings}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Omzet closing sah: {formatIdrCurrency(summary.totalVolumeIdr)}
            </p>
          </div>
        </div>

        {/* Referral Closings Ledger */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" />
              <span>Rincian Closing Paket Premium</span>
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {referrals.length} catatan
            </span>
          </div>

          {referrals.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                Belum ada closing paket premium dari link afiliasimu
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Bagikan link{" "}
                <span className="font-mono font-bold text-sky-700 break-all">
                  {shareUrl}
                </span>{" "}
                ke calon pengguna. Saat mereka mendaftar dan upgrade paket Premium, komisi 20% otomatis tercatat di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {referrals.map((item) => {
                const isApproved = item.status === "approved";
                const isRejected = item.status === "rejected";
                const statusLabel = isApproved
                  ? "Closing Sah · Komisi 20% Aktif"
                  : isRejected
                    ? "Dibatalkan"
                    : "Menunggu Konfirmasi Pembayaran";

                return (
                  <div
                    key={item.buyerUid}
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
                        +{formatIdrCurrency(item.commissionIdr)}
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
            teamLeader={data?.teamLeader}
          />
        </>
      )}
    </div>
  );
}
