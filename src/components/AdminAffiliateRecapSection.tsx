import { Fragment, useState } from "react";
import {
  AlertCircle,
  BadgePercent,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Handshake,
  Loader2,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import type {
  AdminAffiliateRecapPayload,
  AffiliateWithdrawalRecord,
  AffiliateWithdrawalStatus,
} from "../../shared/affiliate";
import { buildAffiliateShareUrl, formatIdrCurrency } from "../utils/affiliateReferral";

interface AdminAffiliateRecapSectionProps {
  recap: AdminAffiliateRecapPayload | null;
  loading: boolean;
  error?: string | null;
  onRefresh: () => void;
  onUpdateWithdrawalStatus?: (
    withdrawalId: string,
    status: AffiliateWithdrawalStatus,
    adminNote?: string
  ) => Promise<void>;
  updatingWithdrawalId?: string | null;
}

function formatClosingDateId(ms: number | null | undefined): string {
  if (!ms || !Number.isFinite(ms)) return "-";
  try {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "-";
  }
}

function formatSyncTimeId(iso: string | null | undefined): string {
  if (!iso) return "";
  try {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return "";
    return new Date(ms).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

function getAdminWithdrawalBadge(status: AffiliateWithdrawalRecord["status"]) {
  if (status === "completed") {
    return {
      label: "Selesai Dicairkan",
      className: "text-emerald-700 bg-emerald-50 border-emerald-200",
    };
  }
  if (status === "processing") {
    return {
      label: "Sedang Diproses",
      className: "text-sky-700 bg-sky-50 border-sky-200",
    };
  }
  if (status === "rejected") {
    return {
      label: "Ditolak",
      className: "text-rose-700 bg-rose-50 border-rose-200",
    };
  }
  return {
    label: "Menunggu Konfirmasi",
    className: "text-amber-800 bg-amber-50 border-amber-200",
  };
}

function shortenUid(uid: string): string {
  const clean = uid.trim();
  if (!clean) return "";
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, 6)}...${clean.slice(-4)}`;
}

export function AdminAffiliateRecapSection({
  recap,
  loading,
  error,
  onRefresh,
  onUpdateWithdrawalStatus,
  updatingWithdrawalId,
}: AdminAffiliateRecapSectionProps) {
  const [expandedPartnerCode, setExpandedPartnerCode] = useState<string | null>(null);
  const [adminViewTab, setAdminViewTab] = useState<"partners" | "withdrawals">("partners");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const totals = recap?.totals ?? {
    totalPartners: 0,
    partnersWithClosings: 0,
    totalClosings: 0,
    totalVolumeIdr: 0,
    totalCommissionIdr: 0,
    pendingWithdrawalsCount: 0,
    pendingWithdrawalsIdr: 0,
  };

  const partners = recap?.partners ?? [];
  const withdrawals = recap?.withdrawals ?? [];
  const partnersWithoutClosings = Math.max(
    0,
    totals.totalPartners - totals.partnersWithClosings
  );
  const syncTimeLabel = formatSyncTimeId(recap?.fetchedAt);

  const handleCopyPartnerLink = async (partnerCode: string) => {
    const shareUrl = buildAffiliateShareUrl(partnerCode);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCode(partnerCode);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === partnerCode ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard permission errors
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
            <Handshake className="w-4 h-4 shrink-0" />
            <span>Program Mitra / Afiliasi Superlingo (Komisi 20%)</span>
          </div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            Rekap Closing, Komisi 20% &amp; Pencairan Mitra
          </h2>
          <p className="text-xs text-slate-500">
            Komisi 20% disetujui otomatis saat Admin mengaktifkan user dari link{" "}
            <code className="font-mono font-semibold">?href:&lt;kode_mitra&gt;</code> (aman dari duplikasi).
          </p>
          {syncTimeLabel && (
            <p className="text-[11px] text-slate-400 tabular-nums">
              Terakhir dimuat pukul {syncTimeLabel}
              {recap?.dataSources && recap.dataSources.length > 0
                ? ` · Sumber: ${recap.dataSources.join(", ")}`
                : ""}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Memuat..." : "Muat Ulang Rekap"}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Users className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Mitra Terdaftar</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {totals.totalPartners}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {totals.partnersWithClosings} punya closing
            {partnersWithoutClosings > 0 ? ` · ${partnersWithoutClosings} belum closing` : ""}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <TrendingUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Total Closing Sah</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {totals.totalClosings}
          </p>
          <p className="text-[11px] text-slate-500">Paket Premium aktif</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <BadgePercent className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Omzet Closing Mitra</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(totals.totalVolumeIdr)}
          </p>
          <p className="text-[11px] text-slate-500">Total nilai paket tervalidasi</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Total Komisi 20%</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-800 tabular-nums">
            {formatIdrCurrency(totals.totalCommissionIdr)}
          </p>
          <p className="text-[11px] text-emerald-700">Disetujui otomatis</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-1 col-span-2 lg:col-span-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
            <Banknote className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Penarikan Pending</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-amber-900 tabular-nums">
            {formatIdrCurrency(totals.pendingWithdrawalsIdr)}
          </p>
          <p className="text-[11px] text-amber-800 tabular-nums">
            {totals.pendingWithdrawalsCount} pengajuan aktif
          </p>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setAdminViewTab("partners")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
            adminViewTab === "partners"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Daftar Mitra &amp; Closing ({partners.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminViewTab("withdrawals")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
            adminViewTab === "withdrawals"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Pengajuan Penarikan Komisi ({withdrawals.length})
        </button>
      </div>

      {adminViewTab === "withdrawals" ? (
        withdrawals.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              Belum ada pengajuan penarikan komisi dari mitra
            </p>
            <p className="text-xs text-slate-500">
              Saat mitra mengajukan pencairan saldo komisi beserta data Bank / E-Wallet, pengajuannya akan muncul di sini untuk Anda proses.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {withdrawals.map((wd) => {
              const badge = getAdminWithdrawalBadge(wd.status);
              const isBusy = updatingWithdrawalId === wd.id;
              return (
                <div
                  key={wd.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {wd.partnerName}
                      </span>
                      <span className="font-mono text-xs font-bold text-sky-700">
                        ?href:{wd.partnerCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-800 tabular-nums">
                      Nominal: {formatIdrCurrency(wd.amountIdr)} · Tujuan:{" "}
                      {wd.payoutType === "ewallet" ? "E-Wallet" : "Bank"} {wd.providerName} (
                      <span className="font-mono">{wd.accountNumber}</span>) a.n.{" "}
                      {wd.accountHolderName}
                    </p>

                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Diajukan {formatClosingDateId(wd.createdAtMs)}
                      {wd.partnerEmail ? ` · ${wd.partnerEmail}` : ""}
                      {wd.partnerNote ? ` · Catatan mitra: "${wd.partnerNote}"` : ""}
                    </p>
                  </div>

                  {onUpdateWithdrawalStatus && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {wd.status === "pending_admin" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void onUpdateWithdrawalStatus(
                              wd.id,
                              "processing",
                              "Sedang diproses transfer oleh Admin."
                            )
                          }
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Proses</span>
                        </button>
                      )}

                      {(wd.status === "pending_admin" || wd.status === "processing") && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void onUpdateWithdrawalStatus(
                                wd.id,
                                "completed",
                                "Dana komisi telah ditransfer oleh Admin Superlingo."
                              )
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Tandai Selesai</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void onUpdateWithdrawalStatus(
                                wd.id,
                                "rejected",
                                "Pengajuan ditolak / perlu verifikasi ulang data rekening."
                              )
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : loading && !recap ? (
        <div className="space-y-2.5 animate-pulse">
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
        </div>
      ) : partners.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            Belum ada data mitra atau closing afiliasi tercatat
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Saat pengguna mengaktifkan Program Mitra atau mendaftar lewat link{" "}
            <code className="font-mono font-semibold">?href:&lt;kode&gt;</code> lalu Anda klik{" "}
            <span className="font-bold text-slate-700">Aktifkan</span>, daftar mitra &amp; rekap komisi 20% akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Mitra</th>
                  <th className="py-3 px-4">Kode &amp; Link Referral</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Closing &amp; Referral</th>
                  <th className="py-3 px-4">Omzet &amp; Komisi 20%</th>
                  <th className="py-3 px-4 text-right">Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {partners.map((partner) => {
                  const isExpanded = expandedPartnerCode === partner.partnerCode;
                  const isActive = partner.status !== "inactive";
                  const isCopied = copiedCode === partner.partnerCode;
                  return (
                    <Fragment key={partner.partnerCode}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{partner.partnerName}</p>
                          {partner.partnerEmail && (
                            <p className="text-xs text-slate-500 break-all">
                              {partner.partnerEmail}
                            </p>
                          )}
                          {partner.partnerUid && (
                            <p className="text-[11px] font-mono text-slate-400">
                              ID: {shortenUid(partner.partnerUid)}
                            </p>
                          )}
                          {partner.partnerMemberNumber && (
                            <p className="text-[11px] font-mono font-semibold text-slate-600">
                              NIK: {partner.partnerMemberNumber}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-sky-700">
                              ?href:{partner.partnerCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyPartnerLink(partner.partnerCode)}
                              title={`Salin link ${buildAffiliateShareUrl(partner.partnerCode)}`}
                              className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              {isCopied ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${
                              isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>{isActive ? "Aktif" : "Nonaktif"}</span>
                          </span>
                          {partner.registeredAtMs ? (
                            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                              {formatClosingDateId(partner.registeredAtMs)}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          <p className="font-bold text-slate-900">
                            {partner.closingCount} closing
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {partner.referredUserCount} user referral
                          </p>
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                          <p className="text-xs font-semibold text-slate-700">
                            {formatIdrCurrency(partner.totalVolumeIdr)}
                          </p>
                          <p className="font-extrabold text-emerald-700">
                            +{formatIdrCurrency(partner.totalCommissionIdr)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {partner.closings.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPartnerCode(
                                  isExpanded ? null : partner.partnerCode
                                )
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>{isExpanded ? "Tutup" : `Lihat (${partner.closings.length})`}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Belum closing</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && partner.closings.length > 0 && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                              {partner.closings.map((c) => (
                                <div
                                  key={c.id}
                                  className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                >
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-slate-900 break-all">
                                        {c.buyerEmail}
                                      </span>
                                      <span className="text-slate-300">·</span>
                                      <span className="font-semibold text-slate-700">
                                        {c.planLabel}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 tabular-nums">
                                      Ref {c.orderRef} · Harga {formatIdrCurrency(c.planPriceIdr)} · Disetujui{" "}
                                      {formatClosingDateId(c.approvedAtMs)}
                                    </p>
                                  </div>
                                  <div className="sm:text-right shrink-0">
                                    <p className="font-extrabold text-emerald-700 tabular-nums">
                                      +{formatIdrCurrency(c.commissionIdr)} (20%)
                                    </p>
                                    <p className="text-[11px] font-semibold text-emerald-600">
                                      Approved Otomatis
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {partners.map((partner) => {
              const isExpanded = expandedPartnerCode === partner.partnerCode;
              const isActive = partner.status !== "inactive";
              const isCopied = copiedCode === partner.partnerCode;
              return (
                <div
                  key={partner.partnerCode}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-extrabold text-slate-900 break-words">
                        {partner.partnerName}
                      </p>
                      {partner.partnerEmail && (
                        <p className="text-xs text-slate-500 break-all">
                          {partner.partnerEmail}
                        </p>
                      )}
                      {partner.partnerUid && (
                        <p className="text-[11px] font-mono text-slate-400">
                          ID: {shortenUid(partner.partnerUid)}
                        </p>
                      )}
                      {partner.partnerMemberNumber && (
                        <p className="text-[11px] font-mono font-semibold text-slate-600">
                          NIK: {partner.partnerMemberNumber}
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold shrink-0 ${
                        isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>{isActive ? "Aktif" : "Nonaktif"}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Kode &amp; Link Referral
                      </p>
                      <p className="font-mono text-xs font-bold text-sky-700 truncate">
                        ?href:{partner.partnerCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyPartnerLink(partner.partnerCode)}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Salin Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Closing &amp; Referral
                      </p>
                      <p className="font-extrabold text-slate-900">
                        {partner.closingCount} closing
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {partner.referredUserCount} user referral
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                      <p className="text-[11px] font-semibold text-emerald-800">
                        Komisi 20%
                      </p>
                      <p className="font-extrabold text-emerald-700">
                        +{formatIdrCurrency(partner.totalCommissionIdr)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Omzet {formatIdrCurrency(partner.totalVolumeIdr)}
                      </p>
                    </div>
                  </div>

                  {partner.closings.length > 0 ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPartnerCode(
                            isExpanded ? null : partner.partnerCode
                          )
                        }
                        className="w-full min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>
                          {isExpanded
                            ? "Tutup Rincian Closing"
                            : `Lihat Rincian Closing (${partner.closings.length})`}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                          {partner.closings.map((c) => (
                            <div key={c.id} className="p-2.5 space-y-1 text-xs">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-bold text-slate-900 break-all">
                                  {c.buyerEmail}
                                </span>
                                <span className="font-extrabold text-emerald-700 tabular-nums shrink-0">
                                  +{formatIdrCurrency(c.commissionIdr)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 font-semibold">
                                {c.planLabel} · {formatIdrCurrency(c.planPriceIdr)}
                              </p>
                              <p className="text-[11px] text-slate-400 tabular-nums">
                                Ref {c.orderRef} · {formatClosingDateId(c.approvedAtMs)}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 text-center pt-0.5">
                      Belum ada closing ·{" "}
                      {partner.registeredAtMs
                        ? `Terdaftar ${formatClosingDateId(partner.registeredAtMs)}`
                        : "Siap menerima referral"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
