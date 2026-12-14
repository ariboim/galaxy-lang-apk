import { Fragment, useState } from "react";
import {
  AlertCircle,
  Award,
  BadgePercent,
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Handshake,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import type {
  AdminAffiliateRecapPayload,
  AffiliateMonthlyPayrollPeriodSummary,
  AffiliateWithdrawalRecord,
  AffiliateWithdrawalStatus,
  TeamTierId,
} from "../../shared/affiliate";
import { getWibMonthKey, getWibMonthWindow } from "../../shared/teamLeader";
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
  onConfirmTeamBonus?: (
    leaderPartnerCode: string,
    tierId: TeamTierId,
    periodKey?: string
  ) => Promise<void>;
  confirmingTeamBonusKey?: string | null;
  onMarkPayrollPaid?: (
    periodKey: string,
    partnerCode: string,
    paid: boolean
  ) => Promise<void>;
  markingPayrollKey?: string | null;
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

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadPayrollCsv(periodSummary: AffiliateMonthlyPayrollPeriodSummary): void {
  try {
    const header = [
      "Periode",
      "Cut-Off WIB",
      "Nama Mitra",
      "Email",
      "Kode Referral",
      "NIK Mitra",
      "Closing Pribadi",
      "Omzet Pribadi (IDR)",
      "Komisi Pribadi 20% (IDR)",
      "Anggota Tim",
      "Closing Tim",
      "Omzet Tim (IDR)",
      "Tier Tertinggi",
      "Status Bonus Tim",
      "Bonus Tim Terkonfirmasi (IDR)",
      "Bonus Tim Menunggu Konfirmasi (IDR)",
      "Total Hak Penggajian (IDR)",
      "Tujuan Rekening / E-Wallet",
      "Status Penggajian",
      "Waktu Dibayar",
    ];
    const rows = periodSummary.records.map((rec) => {
      const payoutLabel = rec.payoutSummary
        ? `${rec.payoutSummary.payoutType === "ewallet" ? "E-Wallet" : "Bank"} ${rec.payoutSummary.providerName} - ${rec.payoutSummary.accountNumber} a.n. ${rec.payoutSummary.accountHolderName}`
        : "Belum disimpan mitra";
      return [
        periodSummary.period.label,
        periodSummary.period.cutOffLabel,
        rec.partnerName,
        rec.partnerEmail,
        `?href:${rec.partnerCode}`,
        rec.partnerMemberNumber || "",
        rec.personalClosingCount,
        rec.personalVolumeIdr,
        rec.personalCommissionIdr,
        rec.directMembersCount,
        rec.teamClosingsCount,
        rec.teamVolumeIdr,
        rec.highestReachedTierName || "-",
        rec.teamBonusStatus,
        rec.teamConfirmedBonusIdr,
        rec.teamPendingBonusIdr,
        rec.totalPayableIdr,
        payoutLabel,
        rec.payrollStatus,
        rec.paidAtMs ? formatClosingDateId(rec.paidAtMs) : "-",
      ]
        .map(escapeCsvCell)
        .join(",");
    });
    const csvContent = `\uFEFF${header.map(escapeCsvCell).join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-penggajian-superlingo-${periodSummary.period.periodKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // ignore download errors safely
  }
}

export function AdminAffiliateRecapSection({
  recap,
  loading,
  error,
  onRefresh,
  onUpdateWithdrawalStatus,
  updatingWithdrawalId,
  onConfirmTeamBonus,
  confirmingTeamBonusKey,
  onMarkPayrollPaid,
  markingPayrollKey,
}: AdminAffiliateRecapSectionProps) {
  const [expandedPartnerCode, setExpandedPartnerCode] = useState<string | null>(null);
  const [adminViewTab, setAdminViewTab] = useState<
    "partners" | "team" | "payroll" | "withdrawals"
  >("partners");
  const [selectedPayrollPeriodKey, setSelectedPayrollPeriodKey] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activePeriod =
    recap?.activePeriod ?? getWibMonthWindow(getWibMonthKey());
  const monthlyPayroll = recap?.monthlyPayroll ?? [];
  const resolvedPayrollPeriod =
    monthlyPayroll.find((p) => p.period.periodKey === selectedPayrollPeriodKey) ??
    monthlyPayroll.find((p) => p.period.closed) ??
    monthlyPayroll[0] ??
    null;

  const totals = recap?.totals ?? {
    totalPartners: 0,
    partnersWithClosings: 0,
    totalClosings: 0,
    totalVolumeIdr: 0,
    totalCommissionIdr: 0,
    pendingWithdrawalsCount: 0,
    pendingWithdrawalsIdr: 0,
    totalTeamLeaders: 0,
    totalTeamDuplications: 0,
    totalTeamVolumeIdr: 0,
    pendingTeamBonusConfirmations: 0,
  };

  const partners = recap?.partners ?? [];
  const withdrawals = recap?.withdrawals ?? [];
  const teamLeaders = partners.filter((p) => {
    const tl = p.teamLeader;
    if (!tl) return false;
    return (
      tl.directMembers.length > 0 ||
      tl.teamClosingsCount > 0 ||
      tl.highestReachedTier !== null
    );
  });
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

      {/* Monthly Cut-Off Policy Banner */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start gap-2 text-sky-950 min-w-0">
          <Calendar className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Periode Aktif: {activePeriod.label}</strong>{" "}
            <span className="text-sky-800 tabular-nums">
              (Cut-off {activePeriod.cutOffLabel})
            </span>{" "}
            <span className="text-slate-600">
              · Performa pribadi &amp; Team Leader direset otomatis tiap akhir bulan pukul 24:00 WIB, sedangkan seluruh arsip bulanan tersimpan di tab{" "}
              <button
                type="button"
                onClick={() => setAdminViewTab("payroll")}
                className="font-bold text-sky-700 underline underline-offset-2 cursor-pointer"
              >
                Rekap Bulanan &amp; Penggajian
              </button>
              .
            </span>
          </p>
        </div>
      </div>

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
            {totals.partnersWithClosings} closing bulan ini
            {partnersWithoutClosings > 0 ? ` · ${partnersWithoutClosings} belum closing` : ""}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <TrendingUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Closing ({activePeriod.shortLabel})</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {totals.totalClosings}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {typeof totals.lifetimeClosings === "number" &&
            totals.lifetimeClosings !== totals.totalClosings
              ? `Akumulasi total: ${totals.lifetimeClosings} closing`
              : "Paket Premium aktif"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <BadgePercent className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Omzet ({activePeriod.shortLabel})</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(totals.totalVolumeIdr)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {typeof totals.lifetimeVolumeIdr === "number" &&
            totals.lifetimeVolumeIdr !== totals.totalVolumeIdr
              ? `Total: ${formatIdrCurrency(totals.lifetimeVolumeIdr)}`
              : "Nilai paket tervalidasi"}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Komisi 20% ({activePeriod.shortLabel})</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-800 tabular-nums">
            {formatIdrCurrency(totals.totalCommissionIdr)}
          </p>
          <p className="text-[11px] text-emerald-700 tabular-nums">
            {typeof totals.lifetimeCommissionIdr === "number" &&
            totals.lifetimeCommissionIdr !== totals.totalCommissionIdr
              ? `Akumulasi: ${formatIdrCurrency(totals.lifetimeCommissionIdr)}`
              : "Disetujui otomatis"}
          </p>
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
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
            adminViewTab === "partners"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Daftar Mitra &amp; Closing ({partners.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminViewTab("team")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
            adminViewTab === "team"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Team Leader &amp; Bonus Tim ({teamLeaders.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminViewTab("payroll")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
            adminViewTab === "payroll"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Rekap Bulanan &amp; Penggajian ({monthlyPayroll.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminViewTab("withdrawals")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
            adminViewTab === "withdrawals"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Pengajuan Penarikan Komisi ({withdrawals.length})
        </button>
      </div>

      {adminViewTab === "team" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-0.5">
              <p className="text-[11px] font-bold text-slate-500">Team Leader Aktif</p>
              <p className="text-lg font-extrabold text-slate-900">
                {totals.totalTeamLeaders ?? teamLeaders.length}
              </p>
              <p className="text-[11px] text-slate-500">Memiliki anggota tim langsung</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-0.5">
              <p className="text-[11px] font-bold text-slate-500">Duplikasi Closing Tim</p>
              <p className="text-lg font-extrabold text-slate-900">
                {totals.totalTeamDuplications ?? 0}
              </p>
              <p className="text-[11px] text-slate-500">1-hop dari anggota tim</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-0.5">
              <p className="text-[11px] font-bold text-slate-500">Omzet Tim (Duplikasi)</p>
              <p className="text-lg font-extrabold text-slate-900">
                {formatIdrCurrency(totals.totalTeamVolumeIdr ?? 0)}
              </p>
              <p className="text-[11px] text-slate-500">Terpisah dari komisi 20%</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-0.5">
              <p className="text-[11px] font-bold text-amber-800">Bonus Tim Menunggu Konfirmasi</p>
              <p className="text-lg font-extrabold text-amber-900">
                {totals.pendingTeamBonusConfirmations ?? 0} tier
              </p>
              <p className="text-[11px] text-amber-800">Target sudah tercapai</p>
            </div>
          </div>

          {teamLeaders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Belum ada struktur Team Leader &amp; anggota tim tercatat
              </p>
              <p className="text-xs text-slate-500 max-w-lg mx-auto">
                Saat mitra A mengajak B/C melalui link{" "}
                <code className="font-mono font-semibold">?href:kodeA</code> lalu B/C mengaktifkan link afiliasi mereka sendiri, relasi Team Leader dan duplikasi closing tim akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {teamLeaders.map((partner) => {
                const tl = partner.teamLeader!;
                return (
                  <div
                    key={partner.partnerCode}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">
                            {partner.partnerName}
                          </span>
                          <span className="font-mono text-xs font-bold text-sky-700">
                            ?href:{partner.partnerCode}
                          </span>
                          {partner.partnerEmail && (
                            <span className="text-xs text-slate-500 break-all">
                              · {partner.partnerEmail}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                          <span>
                            Performa Pribadi: <strong>{partner.closingCount} closing</strong> (
                            {formatIdrCurrency(partner.totalCommissionIdr)})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Performa Tim (Duplikasi): <strong>{tl.directMembers.length} anggota</strong> ·{" "}
                            <strong>{tl.teamClosingsCount} closing tim</strong> (
                            {formatIdrCurrency(tl.teamVolumeIdr)})
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 text-left sm:text-right">
                        <span
                          className={`inline-block text-xs font-extrabold ${
                            tl.overallStatus === "Terkonfirmasi"
                              ? "text-emerald-700"
                              : tl.overallStatus === "Target Tercapai / Menunggu Konfirmasi Admin"
                                ? "text-amber-800"
                                : "text-slate-600"
                          }`}
                        >
                          {tl.overallStatus}
                        </span>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Bonus dikonfirmasi: {formatIdrCurrency(tl.totalConfirmedBonusIdr)}
                        </p>
                      </div>
                    </div>

                    {/* Tier Target Progress & Admin Confirmation */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {tl.tiers.map((tierItem) => {
                        const periodActionKey = `${activePeriod.periodKey}::${partner.partnerCode}::${tierItem.tier.id}`;
                        const legacyActionKey = `${partner.partnerCode}::${tierItem.tier.id}`;
                        const isConfirming =
                          confirmingTeamBonusKey === periodActionKey ||
                          confirmingTeamBonusKey === legacyActionKey;
                        return (
                          <div
                            key={tierItem.tier.id}
                            className={`rounded-xl border p-3 space-y-2 ${
                              tierItem.confirmed
                                ? "border-emerald-200 bg-emerald-50/70"
                                : tierItem.reached
                                  ? "border-amber-200 bg-amber-50/70"
                                  : "border-slate-200 bg-white"
                            }`}
                          >
                            <div className="space-y-0.5">
                              <p className="text-xs font-extrabold text-slate-900">
                                {tierItem.tier.name}
                              </p>
                              <p className="text-[11px] font-bold text-emerald-700 tabular-nums">
                                Bonus {formatIdrCurrency(tierItem.tier.bonusAmountIdr)}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {Math.min(tl.teamClosingsCount, tierItem.tier.targetClosings)}/{tierItem.tier.targetClosings} closing ·{" "}
                                {formatIdrCurrency(tl.teamVolumeIdr)} / {formatIdrCurrency(tierItem.tier.targetVolumeIdr)}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span
                                className={`text-[11px] font-extrabold leading-tight ${
                                  tierItem.confirmed
                                    ? "text-emerald-700"
                                    : tierItem.reached
                                      ? "text-amber-800"
                                      : "text-slate-500"
                                }`}
                              >
                                {tierItem.status}
                              </span>

                              {tierItem.reached && !tierItem.confirmed && onConfirmTeamBonus && (
                                <button
                                  type="button"
                                  disabled={isConfirming}
                                  onClick={() =>
                                    void onConfirmTeamBonus(
                                      partner.partnerCode,
                                      tierItem.tier.id,
                                      activePeriod.periodKey
                                    )
                                  }
                                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                                >
                                  {isConfirming ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Award className="w-3 h-3" />
                                  )}
                                  <span>Konfirmasi</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Direct Members & Duplications Preview */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        <p className="font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-sky-600" />
                          <span>Anggota Tim Langsung ({tl.directMembers.length})</span>
                        </p>
                        {tl.directMembers.length === 0 ? (
                          <p className="text-[11px] text-slate-400">Belum ada anggota mitra aktif.</p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {tl.directMembers.map((m) => (
                              <div
                                key={m.memberPartnerCode}
                                className="py-1.5 flex items-center justify-between gap-2 tabular-nums"
                              >
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-800">{m.memberName}</span>{" "}
                                  <span className="font-mono text-[11px] text-sky-700">
                                    ?href:{m.memberPartnerCode}
                                  </span>
                                  {m.memberEmail && (
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {m.memberEmail}
                                    </p>
                                  )}
                                </div>
                                <span className="text-[11px] font-semibold text-slate-700 shrink-0">
                                  {m.closingCount} closing · {formatIdrCurrency(m.totalVolumeIdr)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        <p className="font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-sky-600" />
                          <span>Duplikasi Closing Tim ({tl.duplications.length})</span>
                        </p>
                        {tl.duplications.length === 0 ? (
                          <p className="text-[11px] text-slate-400">Belum ada duplikasi closing tim.</p>
                        ) : (
                          <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                            {tl.duplications.map((d) => (
                              <div
                                key={d.id}
                                className="py-1.5 flex items-center justify-between gap-2 tabular-nums"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-800 truncate">
                                    {d.buyerEmail || d.buyerLabel} · {d.planLabel}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    Via {d.memberName} (?href:{d.memberPartnerCode}) · Ref {d.sourceOrderRef}
                                  </p>
                                </div>
                                <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                  {formatIdrCurrency(d.planPriceIdr)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : adminViewTab === "payroll" ? (
        <div className="space-y-4">
          {!resolvedPayrollPeriod ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Belum ada arsip rekap performa bulanan tercatat
              </p>
              <p className="text-xs text-slate-500">
                Setelah mitra terdaftar atau memiliki closing pribadi maupun tim, rekap performa bulanan untuk penggajian akan otomatis terekam di sini.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="admin-payroll-period-select"
                    className="text-xs font-extrabold text-slate-700 whitespace-nowrap"
                  >
                    Periode Penggajian:
                  </label>
                  <select
                    id="admin-payroll-period-select"
                    value={resolvedPayrollPeriod.period.periodKey}
                    onChange={(e) => setSelectedPayrollPeriodKey(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                  >
                    {monthlyPayroll.map((p) => (
                      <option key={p.period.periodKey} value={p.period.periodKey}>
                        {p.period.label} ({p.period.closed ? "Sudah Cut-Off · Siap Penggajian" : "Periode Berjalan"})
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    Cut-off: {resolvedPayrollPeriod.period.cutOffLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => downloadPayrollCsv(resolvedPayrollPeriod)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-sky-600" />
                  <span>Export CSV Penggajian</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-0.5">
                  <p className="text-[11px] font-bold text-slate-500">Mitra Berperforma</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {resolvedPayrollPeriod.activePerformersCount} / {resolvedPayrollPeriod.partnerCount}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Memiliki closing pribadi atau tim
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-0.5">
                  <p className="text-[11px] font-bold text-slate-500">Komisi Pribadi (20%)</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {formatIdrCurrency(resolvedPayrollPeriod.totalPersonalCommissionIdr)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {resolvedPayrollPeriod.totalPersonalClosings} closing sah
                  </p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 space-y-0.5">
                  <p className="text-[11px] font-bold text-sky-900">Bonus Team Leader</p>
                  <p className="text-lg font-extrabold text-sky-950">
                    {formatIdrCurrency(resolvedPayrollPeriod.totalTeamConfirmedBonusIdr)}
                  </p>
                  <p className="text-[11px] text-sky-800">
                    {resolvedPayrollPeriod.totalTeamPendingBonusIdr > 0
                      ? `Pending konfirmasi: ${formatIdrCurrency(resolvedPayrollPeriod.totalTeamPendingBonusIdr)}`
                      : `${resolvedPayrollPeriod.totalTeamClosings} closing tim`}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-0.5">
                  <p className="text-[11px] font-bold text-emerald-800">Total Hak Penggajian</p>
                  <p className="text-lg font-extrabold text-emerald-900">
                    {formatIdrCurrency(resolvedPayrollPeriod.totalPayableIdr)}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    {resolvedPayrollPeriod.paidPartnersCount} / {resolvedPayrollPeriod.partnerCount} mitra dibayar
                  </p>
                </div>
              </div>

              {resolvedPayrollPeriod.records.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                  Belum ada catatan performa mitra pada periode ini.
                </div>
              ) : (
                <>
                  {/* Desktop Payroll Table */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4">Mitra</th>
                          <th className="py-3 px-4">Performa Pribadi</th>
                          <th className="py-3 px-4">Performa Team Leader</th>
                          <th className="py-3 px-4">Rekening / E-Wallet</th>
                          <th className="py-3 px-4 text-right">Total Hak &amp; Penggajian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {resolvedPayrollPeriod.records.map((rec) => {
                          const markKey = `${rec.periodKey}::${rec.partnerCode}`;
                          const isMarking = markingPayrollKey === markKey;
                          const isPaid = rec.payrollStatus === "Sudah Dibayar";
                          const unconfirmedReachedTiers = rec.teamTiers.filter(
                            (t) => t.reached && !t.confirmed
                          );
                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/70 align-top">
                              <td className="py-3 px-4 space-y-0.5">
                                <p className="font-bold text-slate-900 text-sm">{rec.partnerName}</p>
                                <p className="font-mono text-[11px] font-bold text-sky-700">
                                  ?href:{rec.partnerCode}
                                </p>
                                {rec.partnerEmail && (
                                  <p className="text-[11px] text-slate-500 break-all">
                                    {rec.partnerEmail}
                                  </p>
                                )}
                                {rec.partnerMemberNumber && (
                                  <p className="text-[11px] font-mono text-slate-400">
                                    NIK: {rec.partnerMemberNumber}
                                  </p>
                                )}
                              </td>

                              <td className="py-3 px-4 tabular-nums space-y-0.5">
                                <p className="font-bold text-slate-900">
                                  {rec.personalClosingCount} closing
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Omzet {formatIdrCurrency(rec.personalVolumeIdr)}
                                </p>
                                <p className="font-extrabold text-emerald-700">
                                  +{formatIdrCurrency(rec.personalCommissionIdr)}
                                </p>
                              </td>

                              <td className="py-3 px-4 tabular-nums space-y-1">
                                <p className="font-bold text-slate-900">
                                  {rec.directMembersCount} anggota · {rec.teamClosingsCount} closing tim
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Omzet tim {formatIdrCurrency(rec.teamVolumeIdr)}
                                </p>
                                <p className="text-[11px] font-bold text-sky-800">
                                  Bonus terkonfirmasi: {formatIdrCurrency(rec.teamConfirmedBonusIdr)}
                                  {rec.highestReachedTierName ? ` · ${rec.highestReachedTierName}` : ""}
                                </p>
                                {unconfirmedReachedTiers.length > 0 && onConfirmTeamBonus && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {unconfirmedReachedTiers.map((tierItem) => {
                                      const confirmKey = `${rec.periodKey}::${rec.partnerCode}::${tierItem.tier.id}`;
                                      const isConfirming = confirmingTeamBonusKey === confirmKey;
                                      return (
                                        <button
                                          key={tierItem.tier.id}
                                          type="button"
                                          disabled={isConfirming}
                                          onClick={() =>
                                            void onConfirmTeamBonus(
                                              rec.partnerCode,
                                              tierItem.tier.id,
                                              rec.periodKey
                                            )
                                          }
                                          className="min-h-[28px] px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                        >
                                          {isConfirming ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Award className="w-3 h-3" />
                                          )}
                                          <span>Konfirmasi {tierItem.tier.shortName}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>

                              <td className="py-3 px-4">
                                {rec.payoutSummary ? (
                                  <div className="space-y-0.5 text-[11px]">
                                    <p className="font-bold text-slate-800">
                                      {rec.payoutSummary.payoutType === "ewallet" ? "E-Wallet" : "Bank"}{" "}
                                      {rec.payoutSummary.providerName}
                                    </p>
                                    <p className="font-mono text-slate-700">
                                      {rec.payoutSummary.accountNumber}
                                    </p>
                                    <p className="text-slate-500">
                                      a.n. {rec.payoutSummary.accountHolderName}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    Belum diisi mitra
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right tabular-nums space-y-1.5">
                                <p className="text-sm font-extrabold text-slate-900">
                                  {formatIdrCurrency(rec.totalPayableIdr)}
                                </p>
                                <div>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${
                                      isPaid
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : rec.payrollStatus === "Siap Penggajian"
                                          ? "border-amber-200 bg-amber-50 text-amber-800"
                                          : "border-slate-200 bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {rec.payrollStatus}
                                  </span>
                                </div>
                                {rec.paidAtMs && isPaid && (
                                  <p className="text-[10px] text-slate-400">
                                    Dibayar {formatClosingDateId(rec.paidAtMs)}
                                  </p>
                                )}
                                {onMarkPayrollPaid && (rec.totalPayableIdr > 0 || isPaid) && (
                                  <div>
                                    <button
                                      type="button"
                                      disabled={isMarking}
                                      onClick={() =>
                                        void onMarkPayrollPaid(
                                          rec.periodKey,
                                          rec.partnerCode,
                                          !isPaid
                                        )
                                      }
                                      className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                                        isPaid
                                          ? "border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                                      }`}
                                    >
                                      {isMarking ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="w-3 h-3" />
                                      )}
                                      <span>{isPaid ? "Batalkan Lunas" : "Tandai Lunas"}</span>
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Payroll Cards */}
                  <div className="md:hidden space-y-2.5">
                    {resolvedPayrollPeriod.records.map((rec) => {
                      const markKey = `${rec.periodKey}::${rec.partnerCode}`;
                      const isMarking = markingPayrollKey === markKey;
                      const isPaid = rec.payrollStatus === "Sudah Dibayar";
                      const unconfirmedReachedTiers = rec.teamTiers.filter(
                        (t) => t.reached && !t.confirmed
                      );
                      return (
                        <div
                          key={rec.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5 text-xs tabular-nums"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-slate-900">
                                {rec.partnerName}
                              </p>
                              <p className="font-mono text-[11px] font-bold text-sky-700">
                                ?href:{rec.partnerCode}
                              </p>
                              {rec.partnerEmail && (
                                <p className="text-[11px] text-slate-500 break-all">
                                  {rec.partnerEmail}
                                </p>
                              )}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold shrink-0 ${
                                isPaid
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : rec.payrollStatus === "Siap Penggajian"
                                    ? "border-amber-200 bg-amber-50 text-amber-800"
                                    : "border-slate-200 bg-slate-100 text-slate-600"
                              }`}
                            >
                              {rec.payrollStatus}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                              <p className="text-[11px] font-semibold text-slate-500">
                                Pribadi ({rec.personalClosingCount} closing)
                              </p>
                              <p className="font-extrabold text-emerald-700">
                                +{formatIdrCurrency(rec.personalCommissionIdr)}
                              </p>
                            </div>
                            <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-2.5">
                              <p className="text-[11px] font-semibold text-sky-800">
                                Tim ({rec.teamClosingsCount} closing)
                              </p>
                              <p className="font-extrabold text-sky-900">
                                +{formatIdrCurrency(rec.teamConfirmedBonusIdr)}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                Total Hak Penggajian
                              </p>
                              <p className="text-sm font-extrabold text-slate-900">
                                {formatIdrCurrency(rec.totalPayableIdr)}
                              </p>
                            </div>
                            {onMarkPayrollPaid && (rec.totalPayableIdr > 0 || isPaid) && (
                              <button
                                type="button"
                                disabled={isMarking}
                                onClick={() =>
                                  void onMarkPayrollPaid(
                                    rec.periodKey,
                                    rec.partnerCode,
                                    !isPaid
                                  )
                                }
                                className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                                  isPaid
                                    ? "border border-slate-200 bg-white text-slate-700"
                                    : "bg-emerald-600 text-white"
                                }`}
                              >
                                {isMarking ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3 h-3" />
                                )}
                                <span>{isPaid ? "Batalkan Lunas" : "Tandai Lunas"}</span>
                              </button>
                            )}
                          </div>

                          {unconfirmedReachedTiers.length > 0 && onConfirmTeamBonus && (
                            <div className="flex flex-wrap gap-1.5">
                              {unconfirmedReachedTiers.map((tierItem) => {
                                const confirmKey = `${rec.periodKey}::${rec.partnerCode}::${tierItem.tier.id}`;
                                const isConfirming = confirmingTeamBonusKey === confirmKey;
                                return (
                                  <button
                                    key={tierItem.tier.id}
                                    type="button"
                                    disabled={isConfirming}
                                    onClick={() =>
                                      void onConfirmTeamBonus(
                                        rec.partnerCode,
                                        tierItem.tier.id,
                                        rec.periodKey
                                      )
                                    }
                                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-60"
                                  >
                                    {isConfirming ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Award className="w-3 h-3" />
                                    )}
                                    <span>Konfirmasi Bonus {tierItem.tier.shortName}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      ) : adminViewTab === "withdrawals" ? (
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
                  <th className="py-3 px-4">Performa Pribadi</th>
                  <th className="py-3 px-4">Omzet &amp; Komisi 20%</th>
                  <th className="py-3 px-4">Performa Tim (Duplikasi)</th>
                  <th className="py-3 px-4 text-right">Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {partners.map((partner) => {
                  const isExpanded = expandedPartnerCode === partner.partnerCode;
                  const isActive = partner.status !== "inactive";
                  const isCopied = copiedCode === partner.partnerCode;
                  const tl = partner.teamLeader;
                  const hasTeamDetails = Boolean(
                    tl && (tl.directMembers.length > 0 || tl.teamClosingsCount > 0)
                  );
                  const canExpand = partner.closings.length > 0 || hasTeamDetails;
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
                          {tl?.myLeader && (
                            <p className="text-[11px] text-sky-700 font-semibold mt-0.5">
                              Team Leader: ?href:{tl.myLeader.partnerCode}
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
                            {partner.closingCount} closing ({activePeriod.shortLabel})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {partner.referredUserCount} user referral
                            {typeof partner.lifetimeClosingCount === "number" &&
                            partner.lifetimeClosingCount !== partner.closingCount
                              ? ` · Total ${partner.lifetimeClosingCount} closing`
                              : ""}
                          </p>
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                          <p className="text-xs font-semibold text-slate-700">
                            {formatIdrCurrency(partner.totalVolumeIdr)}
                          </p>
                          <p className="font-extrabold text-emerald-700">
                            +{formatIdrCurrency(partner.totalCommissionIdr)}
                          </p>
                          {typeof partner.lifetimeCommissionIdr === "number" &&
                          partner.lifetimeCommissionIdr !== partner.totalCommissionIdr ? (
                            <p className="text-[10px] text-slate-400">
                              Total: +{formatIdrCurrency(partner.lifetimeCommissionIdr)}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          {hasTeamDetails && tl ? (
                            <div className="space-y-0.5">
                              <p className="text-xs font-bold text-slate-900">
                                {tl.directMembers.length} anggota · {tl.teamClosingsCount} closing tim
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Omzet {formatIdrCurrency(tl.teamVolumeIdr)}
                              </p>
                              <p
                                className={`text-[11px] font-bold ${
                                  tl.overallStatus === "Terkonfirmasi"
                                    ? "text-emerald-700"
                                    : tl.overallStatus === "Target Tercapai / Menunggu Konfirmasi Admin"
                                      ? "text-amber-700"
                                      : "text-slate-500"
                                }`}
                              >
                                {tl.overallStatus}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Belum ada tim</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canExpand ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPartnerCode(
                                  isExpanded ? null : partner.partnerCode
                                )
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <span>
                                {isExpanded
                                  ? "Tutup"
                                  : `Lihat (${partner.closings.length + (tl?.teamClosingsCount ?? 0)})`}
                              </span>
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

                      {isExpanded && canExpand && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-4 py-3 space-y-3">
                            {partner.closings.length > 0 && (
                              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                                <div className="px-3.5 py-2 bg-slate-50/70 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                                  Closing Pribadi (Komisi 20%)
                                </div>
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
                            )}

                            {hasTeamDetails && tl && (
                              <div className="rounded-xl border border-sky-200 bg-white p-3.5 space-y-2.5 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                                    <ShieldCheck className="w-4 h-4 text-sky-600" />
                                    <span>
                                      Performa Tim (Duplikasi 1-Hop): {tl.directMembers.length} anggota ·{" "}
                                      {tl.teamClosingsCount} closing tim ({formatIdrCurrency(tl.teamVolumeIdr)})
                                    </span>
                                  </p>
                                  <span className="text-[11px] font-bold text-sky-700">
                                    Status: {tl.overallStatus}
                                  </span>
                                </div>
                                {tl.duplications.length > 0 && (
                                  <div className="divide-y divide-slate-100 border-t border-slate-100">
                                    {tl.duplications.map((d) => (
                                      <div
                                        key={d.id}
                                        className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 tabular-nums"
                                      >
                                        <span className="text-slate-700">
                                          <strong>{d.buyerEmail || d.buyerLabel}</strong> · {d.planLabel} · Anggota{" "}
                                          <span className="font-mono text-sky-700">?href:{d.memberPartnerCode}</span>
                                        </span>
                                        <span className="font-bold text-slate-900">
                                          Omzet Tim +{formatIdrCurrency(d.planPriceIdr)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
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
              const tl = partner.teamLeader;
              const hasTeamDetails = Boolean(
                tl && (tl.directMembers.length > 0 || tl.teamClosingsCount > 0)
              );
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
                      {tl?.myLeader && (
                        <p className="text-[11px] font-semibold text-sky-700">
                          Team Leader: ?href:{tl.myLeader.partnerCode}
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
                        Performa Pribadi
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
                        Komisi 20% Pribadi
                      </p>
                      <p className="font-extrabold text-emerald-700">
                        +{formatIdrCurrency(partner.totalCommissionIdr)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Omzet {formatIdrCurrency(partner.totalVolumeIdr)}
                      </p>
                    </div>
                  </div>

                  {hasTeamDetails && tl && (
                    <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-2.5 text-xs tabular-nums space-y-0.5">
                      <p className="text-[11px] font-bold text-sky-900">
                        Performa Tim (Duplikasi): {tl.directMembers.length} anggota · {tl.teamClosingsCount} closing tim
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Omzet tim {formatIdrCurrency(tl.teamVolumeIdr)} · {tl.overallStatus}
                      </p>
                    </div>
                  )}

                  {partner.closings.length > 0 || hasTeamDetails ? (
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
                            ? "Tutup Rincian"
                            : `Lihat Rincian (${partner.closings.length + (tl?.teamClosingsCount ?? 0)})`}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="space-y-2">
                          {partner.closings.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                              <div className="px-2.5 py-1.5 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                Closing Pribadi (20%)
                              </div>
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

                          {hasTeamDetails && tl && tl.duplications.length > 0 && (
                            <div className="rounded-xl border border-sky-200 bg-white divide-y divide-slate-100">
                              <div className="px-2.5 py-1.5 bg-sky-50 text-[10px] font-extrabold uppercase tracking-wider text-sky-800">
                                Duplikasi Closing Tim ({tl.duplications.length})
                              </div>
                              {tl.duplications.map((d) => (
                                <div key={d.id} className="p-2.5 space-y-0.5 text-xs tabular-nums">
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-bold text-slate-900 break-all">
                                      {d.buyerEmail || d.buyerLabel}
                                    </span>
                                    <span className="font-extrabold text-slate-900 shrink-0">
                                      {formatIdrCurrency(d.planPriceIdr)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600">
                                    {d.planLabel} · Via {d.memberName} (?href:{d.memberPartnerCode})
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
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
