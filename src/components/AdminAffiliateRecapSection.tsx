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
  Clock,
  Copy,
  Download,
  Handshake,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type {
  AdminAffiliateRecapPayload,
  AffiliateMonthlyPayrollPeriodSummary,
  AffiliateWithdrawalRecord,
  AffiliateWithdrawalStatus,
  TeamTierId,
} from "../../shared/affiliate";
import {
  ADMIN_WITHDRAWAL_WORK_HOURS,
  formatPpValue,
  getPartnerLayerLabel,
  getWibMonthKey,
  getWibMonthWindow,
} from "../../shared/teamLeader";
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
      label: "Paid",
      className: "text-emerald-700 bg-emerald-50 border-emerald-200",
    };
  }
  if (status === "processing") {
    return {
      label: "Proses",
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
    label: "Pending",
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
      "Nomor Mitra",
      "Layer",
      "Closing Pribadi",
      "Omzet Pribadi (IDR)",
      "Omset All Team (IDR)",
      "Fee Leader Gross 60% (IDR)",
      "Potongan Komisi Mitra -20% (IDR)",
      "Fee Bersih Leader / Komisi (IDR)",
      "Tunjangan Pulsa (IDR)",
      "Tunjangan Transport (IDR)",
      "Total Take Home Pay (IDR)",
      "PP Pribadi",
      "PP Duplikasi",
      "Total PP (termasuk duplikasi)",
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
      const omsetAllTeam =
        typeof rec.omsetAllTeamIdr === "number"
          ? rec.omsetAllTeamIdr
          : rec.personalVolumeIdr + rec.teamVolumeIdr;
      const effectiveCommission =
        typeof rec.effectiveCommissionIdr === "number"
          ? rec.effectiveCommissionIdr
          : rec.personalCommissionIdr;
      return [
        periodSummary.period.label,
        periodSummary.period.cutOffLabel,
        rec.partnerName,
        rec.partnerEmail,
        `?href:${rec.partnerCode}`,
        rec.partnerMemberNumber || "",
        getPartnerLayerLabel(rec.partnerLayer),
        rec.personalClosingCount,
        rec.personalVolumeIdr,
        omsetAllTeam,
        rec.leaderGrossFeeIdr ?? 0,
        rec.mitraCommissionTotalIdr ?? 0,
        effectiveCommission,
        rec.pulsaAllowanceIdr ?? 0,
        rec.transportAllowanceIdr ?? 0,
        rec.leaderTakeHomePayIdr ?? effectiveCommission,
        rec.personalPp ?? rec.personalClosingCount,
        rec.duplicatedPp ?? 0,
        rec.totalPp ?? rec.personalClosingCount,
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
  const [withdrawalSearchQuery, setWithdrawalSearchQuery] = useState<string>("");
  const [expandedWithdrawalIds, setExpandedWithdrawalIds] = useState<Record<string, boolean>>({});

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
    totalOmsetAllTeamIdr: 0,
    totalPpWithDuplication: 0,
    pendingWithdrawalsCount: 0,
    pendingWithdrawalsIdr: 0,
    totalTeamLeaders: 0,
    totalTeamDuplications: 0,
    totalTeamVolumeIdr: 0,
    pendingTeamBonusConfirmations: 0,
  };

  const partners = recap?.partners ?? [];
  const withdrawals = recap?.withdrawals ?? [];
  const partnerLookupByCode = new Map(
    partners.map((p) => [p.partnerCode.trim().toLowerCase(), p])
  );
  const partnerLookupByUid = new Map(
    partners.filter((p) => p.partnerUid).map((p) => [p.partnerUid, p])
  );
  const normalizedWithdrawalQuery = withdrawalSearchQuery.trim().toLowerCase();
  const filteredWithdrawals = withdrawals.filter((wd) => {
    if (!normalizedWithdrawalQuery) return true;
    const matchedPartner =
      partnerLookupByCode.get((wd.partnerCode || "").trim().toLowerCase()) ??
      (wd.partnerUid ? partnerLookupByUid.get(wd.partnerUid) : undefined);
    const memberNumber = (
      wd.partnerMemberNumber ||
      matchedPartner?.partnerMemberNumber ||
      ""
    ).toLowerCase();
    return (
      memberNumber.includes(normalizedWithdrawalQuery) ||
      (wd.partnerName || "").toLowerCase().includes(normalizedWithdrawalQuery) ||
      (wd.partnerCode || "").toLowerCase().includes(normalizedWithdrawalQuery) ||
      (wd.partnerEmail || "").toLowerCase().includes(normalizedWithdrawalQuery)
    );
  });
  const totalOmsetAllTeamDisplay =
    typeof totals.totalOmsetAllTeamIdr === "number"
      ? totals.totalOmsetAllTeamIdr
      : totals.totalVolumeIdr + (totals.totalTeamVolumeIdr ?? 0);
  const totalPpDisplay =
    typeof totals.totalPpWithDuplication === "number"
      ? totals.totalPpWithDuplication
      : partners.reduce(
          (sum, p) =>
            sum + (typeof p.totalPp === "number" ? p.totalPp : p.closingCount),
          0
        );
  const teamLeaders = partners.filter((p) => {
    const tl = p.teamLeader;
    if (!tl) return false;
    return (
      tl.directMembers.length > 0 ||
      tl.teamClosingsCount > 0 ||
      tl.highestReachedTier !== null ||
      (typeof tl.totalPp === "number" && tl.totalPp > 0)
    );
  });
  const partnersWithoutClosings = Math.max(
    0,
    totals.totalPartners - totals.partnersWithClosings
  );
  const syncTimeLabel = formatSyncTimeId(recap?.fetchedAt);

  const toggleWithdrawalExpanded = (id: string) => {
    setExpandedWithdrawalIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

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
            <span>Program Mitra / Afiliasi Superlingo (2 Layer Komisi)</span>
          </div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            Rekap Omset All Team, Komisi (Rp), Total PP &amp; Pencairan Mitra
          </h2>
          <p className="text-xs text-slate-500">
            PK v2: Leader (<span className="font-mono font-semibold">SPR001</span>) Gross 60% − Potongan Mitra (<span className="font-mono font-semibold">SPR001-01</span>) 20% = Nett 40% via mitra. Target omset ≥ Rp50 jt mendapat Pulsa Rp250rb + Transport Rp1,5 jt. Bobot PP: 1/3/6/12 Bln = 1/3/6/12 PP.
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
              · Batas closing tiap akhir bulan pukul <strong>21.00 WIB</strong> (pencairan setiap <strong>tanggal 5</strong>), arsip bulanan tersimpan di tab{" "}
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

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Komisi (Rp)</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-800 tabular-nums">
            {formatIdrCurrency(totals.totalCommissionIdr)}
          </p>
          <p className="text-[11px] text-emerald-700 tabular-nums">
            {typeof totals.lifetimeCommissionIdr === "number" &&
            totals.lifetimeCommissionIdr !== totals.totalCommissionIdr
              ? `Akumulasi: ${formatIdrCurrency(totals.lifetimeCommissionIdr)}`
              : `Periode ${activePeriod.shortLabel} (transaksi sah)`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <BadgePercent className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Omset All Team</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(totalOmsetAllTeamDisplay)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {totals.totalClosings} closing sah ({activePeriod.shortLabel})
          </p>
        </div>

        <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-800">
            <TrendingUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Total PP (termasuk duplikasi)</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-sky-900 tabular-nums">
            {formatPpValue(totalPpDisplay)} PP
          </p>
          <p className="text-[11px] text-sky-800 tabular-nums">
            Normal 1 PP · BLAST2027 0.5 PP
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
              <p className="text-[11px] font-bold text-slate-500">Duplikasi Closing &amp; PP Tim</p>
              <p className="text-lg font-extrabold text-slate-900">
                {totals.totalTeamDuplications ?? 0}
              </p>
              <p className="text-[11px] text-slate-500">Termasuk duplikasi PP dari Layer 3</p>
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
                          {partner.partnerMemberNumber && (
                            <span className="px-2 py-0.5 rounded-md border border-slate-300 bg-white font-mono text-[11px] font-extrabold text-slate-900">
                              {partner.partnerMemberNumber}
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold text-sky-700">
                            ?href:{partner.partnerCode}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {partner.layerLabel || getPartnerLayerLabel(partner.partnerLayer)}
                          </span>
                          {partner.partnerEmail && (
                            <span className="text-xs text-slate-500 break-all">
                              · {partner.partnerEmail}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                          <span>
                            Omset All Team:{" "}
                            <strong className="text-slate-900">
                              {formatIdrCurrency(
                                typeof tl.omsetAllTeamIdr === "number"
                                  ? tl.omsetAllTeamIdr
                                  : typeof partner.omsetAllTeamIdr === "number"
                                    ? partner.omsetAllTeamIdr
                                    : partner.totalVolumeIdr + tl.teamVolumeIdr
                              )}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Gross 60%:{" "}
                            <strong className="text-slate-800">
                              {formatIdrCurrency(tl.leaderGrossFeeIdr ?? partner.leaderGrossFeeIdr ?? 0)}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Potongan Mitra (-20%):{" "}
                            <strong className="text-rose-700">
                              -
                              {formatIdrCurrency(
                                tl.mitraCommissionTotalIdr ?? partner.mitraCommissionTotalIdr ?? 0
                              )}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Fee Nett:{" "}
                            <strong className="text-emerald-700">
                              {formatIdrCurrency(
                                tl.leaderNetFeeIdr ??
                                  partner.leaderNetFeeIdr ??
                                  (typeof partner.effectiveCommissionIdr === "number"
                                    ? partner.effectiveCommissionIdr
                                    : partner.totalCommissionIdr)
                              )}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Take Home Pay:{" "}
                            <strong className="text-emerald-800">
                              {formatIdrCurrency(
                                tl.leaderTakeHomePayIdr ??
                                  partner.leaderTakeHomePayIdr ??
                                  partner.effectiveCommissionIdr ??
                                  partner.totalCommissionIdr
                              )}
                            </strong>
                            {(tl.totalAllowanceIdr ?? 0) > 0
                              ? ` (incl. tunjangan ${formatIdrCurrency(tl.totalAllowanceIdr ?? 0)})`
                              : ""}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Total PP:{" "}
                            <strong className="text-sky-800">
                              {formatPpValue(tl.totalPp ?? partner.totalPp ?? partner.closingCount)} PP
                            </strong>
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
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-slate-800">{m.memberName}</span>
                                    {m.partnerMemberNumber && (
                                      <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                        {m.partnerMemberNumber}
                                      </span>
                                    )}
                                    <span className="font-mono text-[11px] text-sky-700">
                                      ?href:{m.memberPartnerCode}
                                    </span>
                                  </div>
                                  {m.memberEmail && (
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {m.memberEmail}
                                    </p>
                                  )}
                                  {m.commissionEligible === false && (
                                    <p className="text-[10px] font-semibold text-amber-700">
                                      Layer komisi berhenti · Duplikasi PP saja
                                    </p>
                                  )}
                                </div>
                                <span className="text-[11px] font-semibold text-slate-700 shrink-0 text-right">
                                  {m.closingCount} closing · {formatIdrCurrency(m.totalVolumeIdr)}
                                  {typeof m.ppValue === "number" ? ` · ${formatPpValue(m.ppValue)} PP` : ""}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        <p className="font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-sky-600" />
                          <span>Duplikasi Closing &amp; PP Tim ({tl.duplications.length})</span>
                        </p>
                        {tl.duplications.length === 0 ? (
                          <p className="text-[11px] text-slate-400">Belum ada duplikasi closing tim.</p>
                        ) : (
                          <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                            {tl.duplications.map((d) => {
                              const ppText = formatPpValue(typeof d.ppValue === "number" ? d.ppValue : 1);
                              const isPpOnly = d.commissionEligible === false;
                              return (
                                <div
                                  key={d.id}
                                  className="py-1.5 flex items-center justify-between gap-2 tabular-nums"
                                >
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="font-bold text-slate-800 truncate">
                                        {d.buyerEmail || d.buyerLabel} · {d.planLabel}
                                      </p>
                                      {d.isPromoBlast2027 && (
                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                          BLAST2027 · {ppText} PP
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                      Via {d.memberName}
                                      {d.memberNumber ? ` (${d.memberNumber})` : ""} (?href:{d.memberPartnerCode}) · Ref {d.sourceOrderRef}
                                    </p>
                                    {isPpOnly && (
                                      <p className="text-[10px] font-semibold text-amber-700">
                                        Layer komisi berhenti (Rp 0 untuk upline · hanya duplikasi PP)
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right shrink-0">
                                    <p className="text-[11px] font-extrabold text-sky-700">
                                      +{ppText} PP
                                    </p>
                                    <p className={`text-[10px] font-bold ${isPpOnly ? "text-slate-400" : "text-emerald-700"}`}>
                                      {isPpOnly ? "Komisi Rp 0" : formatIdrCurrency(d.planPriceIdr)}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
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
                  <p className="text-[11px] font-bold text-slate-500">Komisi (Rp)</p>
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
                                  <p className="text-[11px] font-mono font-bold text-slate-700">
                                    No. Mitra: {rec.partnerMemberNumber}
                                  </p>
                                )}
                                <p className="text-[10px] font-semibold text-slate-400">
                                  {getPartnerLayerLabel(rec.partnerLayer)}
                                </p>
                              </td>

                              <td className="py-3 px-4 tabular-nums space-y-0.5">
                                <p className="font-bold text-slate-900">
                                  {rec.personalClosingCount} closing · {formatPpValue(rec.totalPp ?? rec.personalClosingCount)} PP
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Omset All Team:{" "}
                                  {formatIdrCurrency(
                                    typeof rec.omsetAllTeamIdr === "number"
                                      ? rec.omsetAllTeamIdr
                                      : rec.personalVolumeIdr + rec.teamVolumeIdr
                                  )}
                                </p>
                                <p className="font-extrabold text-emerald-700">
                                  Komisi: +
                                  {formatIdrCurrency(
                                    typeof rec.effectiveCommissionIdr === "number"
                                      ? rec.effectiveCommissionIdr
                                      : rec.personalCommissionIdr
                                  )}
                                </p>
                              </td>

                              <td className="py-3 px-4 tabular-nums space-y-1">
                                <p className="font-bold text-slate-900">
                                  {rec.directMembersCount} anggota · {rec.teamClosingsCount} closing tim
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Omzet tim {formatIdrCurrency(rec.teamVolumeIdr)} · PP dup {formatPpValue(rec.duplicatedPp ?? 0)}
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
                                {rec.partnerMemberNumber ? `${rec.partnerMemberNumber} · ` : ""}?href:{rec.partnerCode}
                              </p>
                              <p className="text-[10px] font-semibold text-slate-500">
                                {getPartnerLayerLabel(rec.partnerLayer)}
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

                          <div className="grid grid-cols-3 gap-2">
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2">
                              <p className="text-[10px] font-semibold text-emerald-800">
                                Komisi (Rp)
                              </p>
                              <p className="font-extrabold text-emerald-700">
                                +{formatIdrCurrency(
                                  typeof rec.effectiveCommissionIdr === "number"
                                    ? rec.effectiveCommissionIdr
                                    : rec.personalCommissionIdr
                                )}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white p-2">
                              <p className="text-[10px] font-semibold text-slate-500">
                                Omset All Team
                              </p>
                              <p className="font-extrabold text-slate-900">
                                {formatIdrCurrency(
                                  typeof rec.omsetAllTeamIdr === "number"
                                    ? rec.omsetAllTeamIdr
                                    : rec.personalVolumeIdr + rec.teamVolumeIdr
                                )}
                              </p>
                            </div>
                            <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-2">
                              <p className="text-[10px] font-semibold text-sky-800">
                                Total PP
                              </p>
                              <p className="font-extrabold text-sky-900">
                                {formatPpValue(rec.totalPp ?? rec.personalClosingCount)} PP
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
        <div className="space-y-4">
          {/* Admin Withdrawal Working Hours Info Card */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 flex items-start gap-3 text-xs">
            <div className="w-8 h-8 rounded-lg bg-sky-100 border border-sky-200 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-sky-700" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <p className="font-extrabold text-sky-950">
                Jam Kerja Admin Penarikan Komisi
              </p>
              <p className="font-bold text-sky-900">
                {ADMIN_WITHDRAWAL_WORK_HOURS.schedule}
              </p>
              <p className="text-[11px] text-sky-800 leading-relaxed">
                {ADMIN_WITHDRAWAL_WORK_HOURS.weekendNote}
              </p>
            </div>
          </div>

          {/* Instant Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={withdrawalSearchQuery}
                onChange={(e) => setWithdrawalSearchQuery(e.target.value)}
                placeholder="Cari cepat nomor mitra (SPR001 / SPR001-01), nama, kode, atau email..."
                aria-label="Cari pengajuan penarikan komisi"
                className="w-full min-h-[40px] pl-9 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400"
              />
              {withdrawalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setWithdrawalSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap">
              Menampilkan {filteredWithdrawals.length} dari {withdrawals.length} pengajuan
            </p>
          </div>

          {withdrawals.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Belum ada pengajuan penarikan komisi dari mitra
              </p>
              <p className="text-xs text-slate-500">
                Saat mitra mengajukan pencairan saldo komisi beserta data Bank / E-Wallet, pengajuannya akan muncul di sini untuk Anda proses.
              </p>
            </div>
          ) : filteredWithdrawals.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Tidak ada pengajuan yang cocok dengan &ldquo;{withdrawalSearchQuery}&rdquo;
              </p>
              <p className="text-xs text-slate-500">
                Coba cari berdasarkan nomor mitra seperti SPR001 atau SPR001-01, nama mitra, atau email.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWithdrawals.map((wd) => {
                const badge = getAdminWithdrawalBadge(wd.status);
                const isBusy = updatingWithdrawalId === wd.id;
                const matchedPartner =
                  partnerLookupByCode.get((wd.partnerCode || "").trim().toLowerCase()) ??
                  (wd.partnerUid ? partnerLookupByUid.get(wd.partnerUid) : undefined);
                const memberNumber =
                  wd.partnerMemberNumber || matchedPartner?.partnerMemberNumber || "";
                const layerLabel = getPartnerLayerLabel(
                  wd.partnerLayer ?? matchedPartner?.partnerLayer
                );
                const isDetailOpen =
                  Boolean(normalizedWithdrawalQuery) || Boolean(expandedWithdrawalIds[wd.id]);
                return (
                  <div
                    key={wd.id}
                    className={`rounded-xl border p-4 space-y-3 transition-colors ${
                      normalizedWithdrawalQuery
                        ? "border-sky-300 bg-sky-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md border border-slate-300 bg-white font-mono text-[11px] font-extrabold text-slate-900">
                            {memberNumber || "No. Mitra belum ada"}
                          </span>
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
                          Komisi diajukan: <span className="text-emerald-700">{formatIdrCurrency(wd.amountIdr)}</span> ·{" "}
                          {wd.payoutType === "ewallet" ? "E-Wallet" : "Bank"} {wd.providerName} (
                          <span className="font-mono">{wd.accountNumber}</span>) a.n.{" "}
                          {wd.accountHolderName}
                        </p>

                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Diajukan {formatClosingDateId(wd.createdAtMs)}
                          {wd.partnerEmail ? ` · ${wd.partnerEmail}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleWithdrawalExpanded(wd.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isDetailOpen ? "Tutup Detail" : "Detail Mitra"}</span>
                          {isDetailOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isDetailOpen && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Nomor &amp; Nama Mitra
                          </p>
                          <p className="font-mono font-extrabold text-slate-900">
                            {memberNumber || "-"}
                          </p>
                          <p className="font-bold text-slate-800">{wd.partnerName}</p>
                          <p className="text-[11px] text-slate-500">{layerLabel}</p>
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Komisi Diajukan
                          </p>
                          <p className="text-base font-extrabold text-emerald-700">
                            {formatIdrCurrency(wd.amountIdr)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Status: <strong>{badge.label}</strong>
                          </p>
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Data Bank / E-Wallet
                          </p>
                          <p className="font-bold text-slate-900">
                            {wd.payoutType === "ewallet" ? "E-Wallet" : "Bank"} {wd.providerName}
                          </p>
                          <p className="font-mono font-bold text-slate-800 break-all">
                            {wd.accountNumber}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            a.n. {wd.accountHolderName}
                          </p>
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Catatan &amp; Kontak
                          </p>
                          <p className="text-[11px] text-slate-700 break-all">
                            {wd.partnerEmail || "-"}
                          </p>
                          {wd.partnerNote && (
                            <p className="text-[11px] text-slate-600">
                              Mitra: &ldquo;{wd.partnerNote}&rdquo;
                            </p>
                          )}
                          {wd.adminNote && (
                            <p className="text-[11px] text-sky-700">
                              Admin: {wd.adminNote}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {onUpdateWithdrawalStatus && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-[11px] font-bold text-slate-500 mr-1">
                          Ubah Status:
                        </span>

                        <button
                          type="button"
                          disabled={isBusy || wd.status === "pending_admin"}
                          onClick={() =>
                            void onUpdateWithdrawalStatus(
                              wd.id,
                              "pending_admin",
                              "Menunggu proses antrian Admin Superlingo."
                            )
                          }
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                            wd.status === "pending_admin"
                              ? "border border-amber-300 bg-amber-100 text-amber-900"
                              : "border border-slate-200 bg-white hover:bg-amber-50 text-slate-700 disabled:opacity-60"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || wd.status === "processing"}
                          onClick={() =>
                            void onUpdateWithdrawalStatus(
                              wd.id,
                              "processing",
                              "Sedang diproses transfer oleh Admin Superlingo."
                            )
                          }
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                            wd.status === "processing"
                              ? "bg-sky-600 text-white"
                              : "border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 disabled:opacity-60"
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Proses</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || wd.status === "completed"}
                          onClick={() =>
                            void onUpdateWithdrawalStatus(
                              wd.id,
                              "completed",
                              "Dana komisi telah ditransfer (Paid) oleh Admin Superlingo."
                            )
                          }
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                            wd.status === "completed"
                              ? "bg-emerald-600 text-white"
                              : "border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 disabled:opacity-60"
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Paid</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || wd.status === "rejected"}
                          onClick={() =>
                            void onUpdateWithdrawalStatus(
                              wd.id,
                              "rejected",
                              "Pengajuan ditolak / perlu verifikasi ulang data rekening."
                            )
                          }
                          className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                            wd.status === "rejected"
                              ? "bg-rose-600 text-white"
                              : "border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-60"
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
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
                  <th className="py-3 px-4">Total PP (termasuk duplikasi)</th>
                  <th className="py-3 px-4">Omset All Team &amp; Komisi (Rp)</th>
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
                            <p className="text-[11px] font-mono font-bold text-slate-700">
                              No. Mitra: {partner.partnerMemberNumber}
                            </p>
                          )}
                          <p className="text-[10px] font-semibold text-slate-500">
                            {partner.layerLabel || getPartnerLayerLabel(partner.partnerLayer)}
                          </p>
                          {partner.referredByCode && (
                            <p className="text-[11px] text-sky-700 font-semibold mt-0.5">
                              Sponsor: ?href:{partner.referredByCode}
                              {partner.rootLeaderCode ? ` · Root: ${partner.rootLeaderCode}` : ""}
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
                          <p className="font-bold text-sky-800">
                            {formatPpValue(partner.totalPp ?? partner.closingCount)} PP
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {partner.closingCount} closing ({activePeriod.shortLabel})
                            {typeof partner.duplicatedPp === "number" && partner.duplicatedPp > 0
                              ? ` · Dup +${formatPpValue(partner.duplicatedPp)} PP`
                              : ""}
                          </p>
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                          <p className="text-xs font-semibold text-slate-700">
                            Omset All Team:{" "}
                            {formatIdrCurrency(
                              typeof partner.omsetAllTeamIdr === "number"
                                ? partner.omsetAllTeamIdr
                                : partner.totalVolumeIdr + (tl?.teamVolumeIdr ?? 0)
                            )}
                          </p>
                          <p className="font-extrabold text-emerald-700">
                            Komisi: +
                            {formatIdrCurrency(
                              typeof partner.effectiveCommissionIdr === "number"
                                ? partner.effectiveCommissionIdr
                                : partner.totalCommissionIdr
                            )}
                          </p>
                          {typeof partner.lifetimeCommissionIdr === "number" &&
                          partner.lifetimeCommissionIdr !== partner.totalCommissionIdr ? (
                            <p className="text-[10px] text-slate-400">
                              Akumulasi: +{formatIdrCurrency(partner.lifetimeCommissionIdr)}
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
                                  Closing Pribadi Sah
                                </div>
                                {partner.closings.map((c) => {
                                  const ppText = formatPpValue(typeof c.ppValue === "number" ? c.ppValue : 1);
                                  const isIneligible = c.commissionEligible === false;
                                  return (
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
                                          {c.isPromoBlast2027 && (
                                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                              BLAST2027 · {ppText} PP
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11px] text-slate-500 tabular-nums">
                                          Ref {c.orderRef} · Harga {formatIdrCurrency(c.planPriceIdr)} · {ppText} PP · Disetujui{" "}
                                          {formatClosingDateId(c.approvedAtMs)}
                                        </p>
                                      </div>
                                      <div className="sm:text-right shrink-0">
                                        <p className={`font-extrabold tabular-nums ${isIneligible ? "text-slate-500" : "text-emerald-700"}`}>
                                          {isIneligible
                                            ? "Rp 0 (Duplikasi PP)"
                                            : `+${formatIdrCurrency(c.commissionIdr)} (${c.commissionRate}%)`}
                                        </p>
                                        <p className="text-[11px] font-semibold text-sky-700 tabular-nums">
                                          +{ppText} PP
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {hasTeamDetails && tl && (
                              <div className="rounded-xl border border-sky-200 bg-white p-3.5 space-y-2.5 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                                    <ShieldCheck className="w-4 h-4 text-sky-600" />
                                    <span>
                                      Performa Tim &amp; Duplikasi PP: {tl.directMembers.length} anggota ·{" "}
                                      {tl.teamClosingsCount} closing tim ({formatIdrCurrency(tl.teamVolumeIdr)}) ·{" "}
                                      {formatPpValue(tl.totalPp ?? 0)} PP
                                    </span>
                                  </p>
                                  <span className="text-[11px] font-bold text-sky-700">
                                    Status: {tl.overallStatus}
                                  </span>
                                </div>
                                {tl.duplications.length > 0 && (
                                  <div className="divide-y divide-slate-100 border-t border-slate-100">
                                    {tl.duplications.map((d) => {
                                      const ppText = formatPpValue(typeof d.ppValue === "number" ? d.ppValue : 1);
                                      const isPpOnly = d.commissionEligible === false;
                                      return (
                                        <div
                                          key={d.id}
                                          className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 tabular-nums"
                                        >
                                          <span className="text-slate-700">
                                            <strong>{d.buyerEmail || d.buyerLabel}</strong> · {d.planLabel} · Anggota{" "}
                                            <span className="font-mono text-sky-700">?href:{d.memberPartnerCode}</span>
                                            {d.isPromoBlast2027 ? ` · BLAST2027` : ""}
                                          </span>
                                          <span className="font-bold text-slate-900">
                                            +{ppText} PP {isPpOnly ? "(Duplikasi PP saja · Rp 0)" : `· Omzet Tim +${formatIdrCurrency(d.planPriceIdr)}`}
                                          </span>
                                        </div>
                                      );
                                    })}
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
                        <p className="text-[11px] font-mono font-bold text-slate-700">
                          No. Mitra: {partner.partnerMemberNumber}
                        </p>
                      )}
                      <p className="text-[10px] font-semibold text-slate-500">
                        {partner.layerLabel || getPartnerLayerLabel(partner.partnerLayer)}
                      </p>
                      {partner.referredByCode && (
                        <p className="text-[11px] font-semibold text-sky-700">
                          Sponsor: ?href:{partner.referredByCode}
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
                    <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-2.5">
                      <p className="text-[11px] font-semibold text-sky-800">
                        Total PP (termasuk duplikasi)
                      </p>
                      <p className="font-extrabold text-sky-900">
                        {formatPpValue(partner.totalPp ?? partner.closingCount)} PP
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {partner.closingCount} closing
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
                      <p className="text-[11px] font-semibold text-emerald-800">
                        Komisi (Rp)
                      </p>
                      <p className="font-extrabold text-emerald-700">
                        +
                        {formatIdrCurrency(
                          typeof partner.effectiveCommissionIdr === "number"
                            ? partner.effectiveCommissionIdr
                            : partner.totalCommissionIdr
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Omset All Team{" "}
                        {formatIdrCurrency(
                          typeof partner.omsetAllTeamIdr === "number"
                            ? partner.omsetAllTeamIdr
                            : partner.totalVolumeIdr + (tl?.teamVolumeIdr ?? 0)
                        )}
                      </p>
                    </div>
                  </div>

                  {hasTeamDetails && tl && (
                    <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-2.5 text-xs tabular-nums space-y-0.5">
                      <p className="text-[11px] font-bold text-sky-900">
                        Performa Tim (Duplikasi): {tl.directMembers.length} anggota · {tl.teamClosingsCount} closing tim
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Omset All Team {formatIdrCurrency(tl.omsetAllTeamIdr ?? partner.omsetAllTeamIdr ?? tl.teamVolumeIdr)} · {formatPpValue(tl.totalPp ?? partner.totalPp ?? 0)} PP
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
                                Closing Pribadi Sah
                              </div>
                              {partner.closings.map((c) => {
                                const ppText = formatPpValue(typeof c.ppValue === "number" ? c.ppValue : 1);
                                const isIneligible = c.commissionEligible === false;
                                return (
                                  <div key={c.id} className="p-2.5 space-y-1 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                      <span className="font-bold text-slate-900 break-all">
                                        {c.buyerEmail}
                                      </span>
                                      <span className={`font-extrabold tabular-nums shrink-0 ${isIneligible ? "text-slate-500" : "text-emerald-700"}`}>
                                        {isIneligible ? "Rp 0" : `+${formatIdrCurrency(c.commissionIdr)}`}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-600 font-semibold">
                                      {c.planLabel} · {formatIdrCurrency(c.planPriceIdr)} · {ppText} PP
                                      {c.isPromoBlast2027 ? " · BLAST2027" : ""}
                                    </p>
                                    <p className="text-[11px] text-slate-400 tabular-nums">
                                      Ref {c.orderRef} · {formatClosingDateId(c.approvedAtMs)}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {hasTeamDetails && tl && tl.duplications.length > 0 && (
                            <div className="rounded-xl border border-sky-200 bg-white divide-y divide-slate-100">
                              <div className="px-2.5 py-1.5 bg-sky-50 text-[10px] font-extrabold uppercase tracking-wider text-sky-800">
                                Duplikasi Closing &amp; PP Tim ({tl.duplications.length})
                              </div>
                              {tl.duplications.map((d) => {
                                const ppText = formatPpValue(typeof d.ppValue === "number" ? d.ppValue : 1);
                                const isPpOnly = d.commissionEligible === false;
                                return (
                                  <div key={d.id} className="p-2.5 space-y-0.5 text-xs tabular-nums">
                                    <div className="flex items-start justify-between gap-2">
                                      <span className="font-bold text-slate-900 break-all">
                                        {d.buyerEmail || d.buyerLabel}
                                      </span>
                                      <span className="font-extrabold text-sky-700 shrink-0">
                                        +{ppText} PP
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-600">
                                      {d.planLabel} · Via {d.memberName} (?href:{d.memberPartnerCode})
                                      {isPpOnly ? " · Rp 0 untuk upline" : ` · ${formatIdrCurrency(d.planPriceIdr)}`}
                                    </p>
                                  </div>
                                );
                              })}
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
