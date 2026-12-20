import { useEffect, useState } from "react";
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Layers,
  MessageCircle,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR,
  TEAM_LEADER_PK_PDF_URL,
  TEAM_LEADER_PULSA_ALLOWANCE_IDR,
  TEAM_LEADER_SIMULATION_PK_V2,
  TEAM_LEADER_TRANSPORT_ALLOWANCE_IDR,
  computeTeamLeaderFinancialBreakdown,
  createEmptyTeamLeaderSummary,
  formatPpValue,
  getWibMonthKey,
  getWibMonthWindow,
  type MonthlyPerformancePeriodInfo,
  type TeamBonusStatus,
  type TeamLeaderSummaryPayload,
} from "../../shared/teamLeader";
import {
  buildTeamLeaderWaGreeting,
  buildWhatsAppChatUrl,
  isValidWhatsApp628,
} from "../../shared/whatsapp";
import { buildAffiliateShareUrl, formatIdrCurrency } from "../utils/affiliateReferral";

interface AffiliateTeamLeaderSectionProps {
  partnerCode: string;
  leaderName?: string | null;
  teamLeader?: TeamLeaderSummaryPayload | null;
  activePeriod?: MonthlyPerformancePeriodInfo | null;
}

function formatDateShort(ms: number | null | undefined): string {
  if (!ms || !Number.isFinite(ms)) return "Baru tercatat";
  try {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Baru tercatat";
  }
}

function getTeamStatusTone(status: TeamBonusStatus): {
  text: string;
  surface: string;
  bar: string;
} {
  if (status === "Terkonfirmasi") {
    return {
      text: "text-emerald-700",
      surface: "border-emerald-200 bg-emerald-50/60",
      bar: "bg-emerald-600",
    };
  }
  if (status === "Target Tercapai / Menunggu Konfirmasi Admin") {
    return {
      text: "text-amber-800",
      surface: "border-amber-200 bg-amber-50/70",
      bar: "bg-amber-500",
    };
  }
  return {
    text: "text-slate-700",
    surface: "border-slate-200 bg-slate-50/70",
    bar: "bg-sky-600",
  };
}

function normalizeTeamLeaderSummary(
  teamLeader: TeamLeaderSummaryPayload | null | undefined,
  activePeriod?: MonthlyPerformancePeriodInfo | null
): TeamLeaderSummaryPayload {
  const safePeriod =
    (teamLeader?.period &&
    typeof teamLeader.period === "object" &&
    teamLeader.period.label &&
    teamLeader.period.periodKey
      ? teamLeader.period
      : null) ??
    (activePeriod && typeof activePeriod === "object" && activePeriod.label && activePeriod.periodKey
      ? activePeriod
      : null) ??
    getWibMonthWindow(getWibMonthKey());

  const fallback = createEmptyTeamLeaderSummary(safePeriod);
  if (!teamLeader || typeof teamLeader !== "object") {
    return fallback;
  }

  try {
    const directMembers = Array.isArray(teamLeader.directMembers)
      ? teamLeader.directMembers.filter((m) => Boolean(m && typeof m === "object"))
      : [];
    const duplications = Array.isArray(teamLeader.duplications)
      ? teamLeader.duplications.filter((d) => Boolean(d && typeof d === "object"))
      : [];
    const tiers =
      Array.isArray(teamLeader.tiers) && teamLeader.tiers.length > 0
        ? teamLeader.tiers.filter((t) => Boolean(t && typeof t === "object" && t.tier))
        : fallback.tiers;

    const toSafeNum = (val: unknown) => {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    const overallStatus: TeamBonusStatus =
      teamLeader.overallStatus === "Terkonfirmasi" ||
      teamLeader.overallStatus === "Target Tercapai / Menunggu Konfirmasi Admin"
        ? teamLeader.overallStatus
        : "Dalam Proses";

    const partnerLayer =
      teamLeader.partnerLayer === 1 || teamLeader.partnerLayer === 2 || teamLeader.partnerLayer === 3
        ? teamLeader.partnerLayer
        : undefined;

    const omsetAllTeamIdr = toSafeNum(teamLeader.omsetAllTeamIdr ?? teamLeader.teamVolumeIdr);
    const derivedMitraComm =
      typeof teamLeader.mitraCommissionTotalIdr === "number"
        ? toSafeNum(teamLeader.mitraCommissionTotalIdr)
        : duplications.reduce((sum, d) => {
            if (d.commissionEligible === false || d.layerDepth === 2) return sum;
            const c =
              typeof d.memberCommissionIdr === "number" && d.memberCommissionIdr > 0
                ? d.memberCommissionIdr
                : Math.round(((Number(d.planPriceIdr) || 0) * 20) / 100);
            return sum + c;
          }, 0);
    const financial = computeTeamLeaderFinancialBreakdown({
      omsetAllTeamIdr: partnerLayer === 2 || partnerLayer === 3 ? 0 : omsetAllTeamIdr,
      mitraCommissionTotalIdr: partnerLayer === 2 || partnerLayer === 3 ? 0 : derivedMitraComm,
    });

    return {
      period: safePeriod,
      myLeader:
        teamLeader.myLeader && typeof teamLeader.myLeader === "object"
          ? teamLeader.myLeader
          : null,
      partnerLayer,
      partnerMemberNumber: teamLeader.partnerMemberNumber ?? null,
      layerLabel: teamLeader.layerLabel,
      referredByCode: teamLeader.referredByCode ?? null,
      rootLeaderId: teamLeader.rootLeaderId ?? null,
      rootLeaderCode: teamLeader.rootLeaderCode ?? null,
      rootLeaderName: teamLeader.rootLeaderName ?? null,
      commissionRate:
        typeof teamLeader.commissionRate === "number" ? teamLeader.commissionRate : undefined,
      commissionEligible: teamLeader.commissionEligible,
      personalVolumeIdr: toSafeNum(teamLeader.personalVolumeIdr),
      personalCommissionIdr: toSafeNum(teamLeader.personalCommissionIdr),
      omsetAllTeamIdr,
      teamLeaderCommissionIdr: toSafeNum(
        teamLeader.teamLeaderCommissionIdr ?? financial.leaderNetFeeIdr
      ),
      leaderGrossFeeIdr:
        typeof teamLeader.leaderGrossFeeIdr === "number"
          ? toSafeNum(teamLeader.leaderGrossFeeIdr)
          : financial.leaderGrossFeeIdr,
      mitraCommissionTotalIdr: derivedMitraComm,
      leaderNetFeeIdr:
        typeof teamLeader.leaderNetFeeIdr === "number"
          ? toSafeNum(teamLeader.leaderNetFeeIdr)
          : financial.leaderNetFeeIdr,
      allowanceTargetVolumeIdr:
        typeof teamLeader.allowanceTargetVolumeIdr === "number"
          ? toSafeNum(teamLeader.allowanceTargetVolumeIdr)
          : TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR,
      allowanceTargetProgressPct:
        typeof teamLeader.allowanceTargetProgressPct === "number"
          ? Math.min(100, toSafeNum(teamLeader.allowanceTargetProgressPct))
          : financial.allowanceTargetProgressPct,
      allowanceEligible:
        typeof teamLeader.allowanceEligible === "boolean"
          ? teamLeader.allowanceEligible
          : financial.allowanceEligible,
      pulsaAllowanceIdr:
        typeof teamLeader.pulsaAllowanceIdr === "number"
          ? toSafeNum(teamLeader.pulsaAllowanceIdr)
          : financial.pulsaAllowanceIdr,
      pulsaAllowanceStatus:
        teamLeader.pulsaAllowanceStatus ?? financial.pulsaAllowanceStatus,
      transportAllowanceIdr:
        typeof teamLeader.transportAllowanceIdr === "number"
          ? toSafeNum(teamLeader.transportAllowanceIdr)
          : financial.transportAllowanceIdr,
      transportAllowanceStatus:
        teamLeader.transportAllowanceStatus ?? financial.transportAllowanceStatus,
      totalAllowanceIdr:
        typeof teamLeader.totalAllowanceIdr === "number"
          ? toSafeNum(teamLeader.totalAllowanceIdr)
          : financial.totalAllowanceIdr,
      leaderTakeHomePayIdr:
        typeof teamLeader.leaderTakeHomePayIdr === "number"
          ? toSafeNum(teamLeader.leaderTakeHomePayIdr)
          : partnerLayer === 2 || partnerLayer === 3
            ? toSafeNum(teamLeader.effectiveCommissionIdr)
            : financial.leaderTakeHomePayIdr,
      effectiveCommissionIdr:
        typeof teamLeader.effectiveCommissionIdr === "number"
          ? toSafeNum(teamLeader.effectiveCommissionIdr)
          : partnerLayer === 2
            ? toSafeNum(teamLeader.personalCommissionIdr)
            : partnerLayer === 3
              ? 0
              : financial.leaderNetFeeIdr,
      personalPp: toSafeNum(teamLeader.personalPp),
      duplicatedPp: toSafeNum(teamLeader.duplicatedPp),
      totalPp: toSafeNum(teamLeader.totalPp),
      directMembers,
      teamClosingsCount: toSafeNum(teamLeader.teamClosingsCount),
      teamVolumeIdr: toSafeNum(teamLeader.teamVolumeIdr),
      duplications,
      tiers: tiers.length > 0 ? tiers : fallback.tiers,
      highestReachedTier:
        teamLeader.highestReachedTier && typeof teamLeader.highestReachedTier === "object"
          ? teamLeader.highestReachedTier
          : null,
      nextTargetTier:
        teamLeader.nextTargetTier && typeof teamLeader.nextTargetTier === "object"
          ? teamLeader.nextTargetTier
          : fallback.nextTargetTier,
      overallStatus,
      totalConfirmedBonusIdr: toSafeNum(teamLeader.totalConfirmedBonusIdr),
      totalPendingBonusIdr: toSafeNum(teamLeader.totalPendingBonusIdr),
    };
  } catch {
    return fallback;
  }
}

export function AffiliateTeamLeaderSection({
  partnerCode,
  leaderName,
  teamLeader,
  activePeriod,
}: AffiliateTeamLeaderSectionProps) {
  const [waToast, setWaToast] = useState<string | null>(null);
  const [copiedActionKey, setCopiedActionKey] = useState<string | null>(null);

  useEffect(() => {
    if (!waToast) return;
    const timer = window.setTimeout(() => setWaToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [waToast]);

  const copyTextToClipboard = async (text: string, actionKey: string, toastMessage: string) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "true");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedActionKey(actionKey);
      setWaToast(toastMessage);
      window.setTimeout(() => {
        setCopiedActionKey((prev) => (prev === actionKey ? null : prev));
      }, 2200);
    } else {
      setWaToast("Gagal menyalin otomatis. Silakan salin manual.");
    }
  };

  const resolvedLeaderName = (leaderName || "").trim() || "Team Leader";
  const resolved = normalizeTeamLeaderSummary(teamLeader, activePeriod);
  const periodInfo = resolved.period ?? getWibMonthWindow(getWibMonthKey());
  const shareUrl = partnerCode ? buildAffiliateShareUrl(partnerCode) : "";
  const overallTone = getTeamStatusTone(resolved.overallStatus);
  const isLeaderLayer = resolved.partnerLayer !== 2 && resolved.partnerLayer !== 3;
  const allowanceEligible = Boolean(resolved.allowanceEligible);
  const allowancePct = Math.min(100, Math.max(0, resolved.allowanceTargetProgressPct ?? 0));
  const omsetAllTeam = resolved.omsetAllTeamIdr ?? resolved.teamVolumeIdr;
  const remainingToTarget = Math.max(
    0,
    TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR - omsetAllTeam
  );

  return (
    <section
      aria-label="Performa Tim dan Perhitungan Fee Team Leader"
      className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-extrabold text-sky-700 uppercase tracking-wide inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-sky-600 shrink-0" />
              <span>PK Team Leader Mitra Superlingo 2026 (v2)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-600">
              Komisi Mitra 20% memotong Fee Leader 60%
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Performa Tim ({periodInfo.label}) &amp; Take Home Pay Leader
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
            Setiap mitra baru yang mendaftar melalui link{" "}
            <span className="font-mono font-bold text-slate-700">?href:{partnerCode || "..."}</span>{" "}
            otomatis terkunci di tim Anda. Fee Team Leader Gross sebesar <strong>60%</strong> dipotong langsung oleh komisi Mitra <strong>20%</strong> (efektif <strong>40%</strong> dari omset transaksi mitra). Batas closing setiap akhir bulan pukul <strong>21.00 WIB</strong>, pencairan setiap <strong>tanggal 5</strong> melalui konfirmasi manual admin.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5 shrink-0 text-xs font-semibold text-slate-500">
          <div className="inline-flex items-center gap-1.5 text-slate-700 tabular-nums">
            <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Cut-off {periodInfo.cutOffLabel}</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Pencairan tiap tanggal 5 · Manual Admin</span>
          </div>
          <a
            href={TEAM_LEADER_PK_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sky-700 hover:text-sky-800 underline underline-offset-2 font-bold"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Buka PDF PK Team Leader v2</span>
          </a>
        </div>
      </div>

      {/* My Team Leader Info Strip (if this partner was invited by a leader) */}
      {resolved.myLeader && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-800">
            <UserCheck className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              Team Leader Pembina Anda:{" "}
              <strong className="font-extrabold text-slate-900">
                {resolved.myLeader.partnerName}
              </strong>{" "}
              <span aria-hidden="true">·</span>{" "}
              <span className="font-mono font-bold text-sky-700">
                ?href:{resolved.myLeader.partnerCode}
              </span>
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            Terkunci permanen {formatDateShort(resolved.myLeader.lockedAtMs)}
          </span>
        </div>
      )}

      {/* PK v2 Fee Breakdown Cards (Leader Only) */}
      {isLeaderLayer && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Rincian Fee Leader &amp; Potongan Komisi Mitra</span>
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Rumus: Gross Fee (60%) − Komisi Mitra (20%) = Nett Fee
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-1">
              <p className="text-xs font-bold text-sky-800">Total Omset Team</p>
              <p className="text-xl font-extrabold text-slate-900">
                {formatIdrCurrency(omsetAllTeam)}
              </p>
              <p className="text-[11px] text-sky-700">
                Pribadi {formatIdrCurrency(resolved.personalVolumeIdr ?? 0)} + Mitra{" "}
                {formatIdrCurrency(resolved.teamVolumeIdr)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
              <p className="text-xs font-bold text-slate-700">Fee Leader Gross (60%)</p>
              <p className="text-xl font-extrabold text-slate-900">
                {formatIdrCurrency(resolved.leaderGrossFeeIdr ?? 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                60% × Total Omset Team
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 space-y-1">
              <p className="text-xs font-bold text-rose-800">Potongan Komisi Mitra (-20%)</p>
              <p className="text-xl font-extrabold text-rose-700">
                {(resolved.mitraCommissionTotalIdr ?? 0) > 0
                  ? `-${formatIdrCurrency(resolved.mitraCommissionTotalIdr ?? 0)}`
                  : formatIdrCurrency(0)}
              </p>
              <p className="text-[11px] text-rose-700">
                Memotong langsung dari porsi 60%
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1">
              <p className="text-xs font-bold text-emerald-800">Fee Bersih Team Leader (Nett)</p>
              <p className="text-xl font-extrabold text-emerald-800">
                {formatIdrCurrency(resolved.leaderNetFeeIdr ?? 0)}
              </p>
              <p className="text-[11px] text-emerald-700">
                Efektif 40% via mitra · 60% langsung
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tunjangan Target Omset Rp50.000.000 / Bulan & Total Take Home Pay */}
      {isLeaderLayer && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4 tabular-nums">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Tunjangan Target Omset Rp50.000.000 / Bulan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {allowanceEligible
                  ? "Selamat! Target Rp50.000.000 tercapai. Tunjangan Pulsa & Transport aktif bulan ini."
                  : `Kurang ${formatIdrCurrency(remainingToTarget)} lagi untuk mengaktifkan Tunjangan Pulsa & Transport.`}
              </p>
            </div>
            <span
              className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border self-start sm:self-auto ${
                allowanceEligible
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {allowanceEligible ? "Eligible / Tercapai" : "Belum Tercapai"}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Progres Omset:{" "}
                <strong className="text-slate-900">{formatIdrCurrency(omsetAllTeam)}</strong> /{" "}
                {formatIdrCurrency(TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR)}
              </span>
              <span className="font-extrabold text-slate-900">{allowancePct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  allowanceEligible ? "bg-emerald-600" : "bg-sky-600"
                }`}
                style={{ width: `${allowancePct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-600">Tunjangan Pulsa</p>
                <span
                  className={`text-[11px] font-bold ${
                    allowanceEligible ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {resolved.pulsaAllowanceStatus ?? "Belum Tercapai"}
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                {formatIdrCurrency(resolved.pulsaAllowanceIdr ?? 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                Maks. {formatIdrCurrency(TEAM_LEADER_PULSA_ALLOWANCE_IDR)} (≥ Rp50 jt)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-600">Tunjangan Transport</p>
                <span
                  className={`text-[11px] font-bold ${
                    allowanceEligible ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {resolved.transportAllowanceStatus ?? "Belum Tercapai"}
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                {formatIdrCurrency(resolved.transportAllowanceIdr ?? 0)}
              </p>
              <p className="text-[11px] text-slate-500">
                Maks. {formatIdrCurrency(TEAM_LEADER_TRANSPORT_ALLOWANCE_IDR)} (≥ Rp50 jt)
              </p>
            </div>

            <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 space-y-1">
              <p className="text-xs font-extrabold text-emerald-900">
                Total Take Home Pay (Nett)
              </p>
              <p className="text-xl font-extrabold text-emerald-800">
                {formatIdrCurrency(resolved.leaderTakeHomePayIdr ?? 0)}
              </p>
              <p className="text-[11px] text-emerald-700">
                Fee Nett + Pulsa + Transport
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Strip for PP & Performance */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{isLeaderLayer ? "Fee Nett (Rp)" : "Komisi (Rp)"}</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(resolved.effectiveCommissionIdr ?? 0)}
          </p>
          <p className="text-xs text-emerald-700">
            {resolved.partnerLayer === 2
              ? "20% × Omset Langsung"
              : resolved.partnerLayer === 3
                ? "Tanpa layer komisi baru"
                : "Gross 60% − Mitra 20%"}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
            <Layers className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Omset All Team</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(omsetAllTeam)}
          </p>
          <p className="text-xs text-sky-700">
            {resolved.teamClosingsCount} closing Layer 2 (tanpa C)
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
            <Users className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Total PP (termasuk duplikasi)</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatPpValue(resolved.totalPp ?? 0)} PP
          </p>
          <p className="text-xs text-indigo-700 tabular-nums">
            Pribadi {formatPpValue(resolved.personalPp ?? 0)} + Duplikasi{" "}
            {formatPpValue(resolved.duplicatedPp ?? 0)}
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1.5 ${overallTone.surface}`}>
          <div className={`flex items-center gap-1.5 text-xs font-bold ${overallTone.text}`}>
            {resolved.overallStatus === "Terkonfirmasi" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span>Status Target Tim</span>
          </div>
          <p className={`text-sm sm:text-base font-extrabold leading-snug ${overallTone.text}`}>
            {resolved.overallStatus}
          </p>
          <p className="text-xs text-slate-600 tabular-nums">
            {resolved.totalConfirmedBonusIdr > 0
              ? `Terkonfirmasi ${formatIdrCurrency(resolved.totalConfirmedBonusIdr)}`
              : resolved.totalPendingBonusIdr > 0
                ? `Menunggu admin ${formatIdrCurrency(resolved.totalPendingBonusIdr)}`
                : resolved.nextTargetTier
                  ? `Target: ${resolved.nextTargetTier.tier.shortName}`
                  : "Semua tier tercapai"}
          </p>
        </div>
      </div>

      {/* Reference Simulation Panel (PK v2) */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Simulasi Referensi Resmi PK Team Leader v2 (Target Rp50.000.000)
            </h3>
            <p className="text-xs text-slate-500">
              Acuan resmi PT Inovasi Teknologi Digital Indonesia (INDODIGITAL) · Bobot PP: 1 Bln = 1 PP · 3 Bln = 3 PP · 6 Bln = 6 PP · 12 Bln = 12 PP
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Komponen Benefit / Pendapatan</th>
                <th className="py-2.5 px-4">Formula / Syarat</th>
                <th className="py-2.5 px-4 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-4 font-bold text-slate-900">Total Omset Team</td>
                <td className="py-2.5 px-4 text-slate-600">Penjualan Gabungan Team</td>
                <td className="py-2.5 px-4 text-right font-extrabold text-slate-900">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.targetOmsetIdr)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-800">Fee Team Leader (Gross)</td>
                <td className="py-2.5 px-4 text-slate-600">60% × Rp50.000.000</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.grossFeeIdr)}
                </td>
              </tr>
              <tr className="bg-rose-50/40">
                <td className="py-2.5 px-4 font-bold text-rose-800">Potongan Komisi / Benefit Mitra</td>
                <td className="py-2.5 px-4 text-rose-700">-20% × Rp50.000.000</td>
                <td className="py-2.5 px-4 text-right font-extrabold text-rose-700">
                  -{formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.mitraCommissionDeductionIdr)}
                </td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="py-2.5 px-4 font-extrabold text-slate-900">Fee Bersih Team Leader (Nett)</td>
                <td className="py-2.5 px-4 text-slate-600">40% × Rp50.000.000 (Gross − Mitra)</td>
                <td className="py-2.5 px-4 text-right font-extrabold text-slate-900">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.netFeeIdr)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-800">Tunjangan Uang Pulsa</td>
                <td className="py-2.5 px-4 text-slate-600">Omset mencapai Rp50.000.000</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.pulsaAllowanceIdr)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-800">Tunjangan Transport</td>
                <td className="py-2.5 px-4 text-slate-600">Omset mencapai Rp50.000.000</td>
                <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.transportAllowanceIdr)}
                </td>
              </tr>
              <tr className="bg-emerald-50/80">
                <td className="py-3 px-4 font-extrabold text-emerald-950">
                  Total Take Home Pay (Nett) Leader
                </td>
                <td className="py-3 px-4 font-bold text-emerald-800">
                  Fee Nett + Pulsa + Transport
                </td>
                <td className="py-3 px-4 text-right text-sm font-extrabold text-emerald-800">
                  {formatIdrCurrency(TEAM_LEADER_SIMULATION_PK_V2.totalTakeHomePayIdr)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs tabular-nums">
          {TEAM_LEADER_SIMULATION_PK_V2.examples.map((ex) => (
            <div
              key={ex.label}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-extrabold text-slate-900">
                  Contoh: {ex.label} ({formatIdrCurrency(ex.priceIdr)})
                </p>
                <span className="text-[11px] font-bold text-indigo-700">
                  {ex.ppValue} PP
                </span>
              </div>
              <p className="text-slate-600">
                Komisi Mitra (20%):{" "}
                <strong className="text-rose-700">
                  {formatIdrCurrency(ex.mitraCommissionIdr)}
                </strong>{" "}
                · Sisa Fee Team Leader (40%):{" "}
                <strong className="text-emerald-700">
                  {formatIdrCurrency(ex.leaderNetFeeIdr)}
                </strong>
              </p>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          <strong>Ketentuan Operasional:</strong> Batas closing setiap akhir bulan pukul{" "}
          <strong>21.00 WIB</strong> (transaksi setelah pukul 21.00 WIB otomatis masuk periode bulan berikutnya). Pencairan komisi &amp; tunjangan dilaksanakan setiap <strong>tanggal 5</strong> bulan berikutnya setelah konfirmasi manual Admin.
        </p>
      </div>

      {/* Tier Target Breakdown */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Target Tier Bonus Performa Tim</span>
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {resolved.highestReachedTier
              ? `Capaian saat ini: ${resolved.highestReachedTier.tier.name}`
              : "Target awal: Tier 1 · Bronze Leader (3 closing · Rp 450.000)"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {resolved.tiers.map((item) => {
            const tone = getTeamStatusTone(item.status);
            return (
              <div
                key={item.tier.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  item.reached ? tone.surface : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {item.tier.name}
                    </p>
                    <p className="text-xs font-bold text-emerald-700 tabular-nums">
                      {item.tier.rewardLabel}
                    </p>
                  </div>
                  <span className={`text-xs font-extrabold text-right ${tone.text}`}>
                    {item.status}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span>
                      Closing tim:{" "}
                      <strong className="text-slate-900">
                        {Math.min(resolved.teamClosingsCount, item.tier.targetClosings)}
                      </strong>{" "}
                      / {item.tier.targetClosings}
                    </span>
                    <span className="font-bold text-slate-700">
                      {item.overallProgressPct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${tone.bar}`}
                      style={{ width: `${item.overallProgressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>
                      Omzet: {formatIdrCurrency(resolved.teamVolumeIdr)} /{" "}
                      {formatIdrCurrency(item.tier.targetVolumeIdr)}
                    </span>
                    {item.confirmed && item.confirmedAtMs && (
                      <span className="font-semibold text-emerald-700">
                        Disetujui {formatDateShort(item.confirmedAtMs)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Members List */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Anggota Tim Langsung</span>
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {resolved.directMembers.length} mitra terdaftar
          </span>
        </div>

        {waToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-xl inline-flex items-center gap-2 max-w-[92vw]"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{waToast}</span>
          </div>
        )}

        {resolved.directMembers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-800">
              Belum ada anggota tim langsung yang terdaftar melalui link Anda
            </p>
            <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
              Ajak rekan atau calon mitra melalui link{" "}
              <span className="font-mono font-bold text-sky-700 break-all">
                {shareUrl || `?href:${partnerCode}`}
              </span>
              . Saat mereka mendaftar dengan nomor WhatsApp 628, data mereka otomatis muncul di sini lengkap dengan tombol Chat WA.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            {resolved.directMembers.map((member, idx) => {
              const memberKey =
                member.memberPartnerCode ||
                member.memberUid ||
                member.memberWhatsapp ||
                member.memberEmail ||
                `member-${idx}`;
              const memberWa =
                member.memberWhatsapp && isValidWhatsApp628(member.memberWhatsapp)
                  ? member.memberWhatsapp.trim()
                  : "";
              const greetingMsg = buildTeamLeaderWaGreeting(
                member.memberName,
                resolvedLeaderName
              );
              const waChatUrl = memberWa ? buildWhatsAppChatUrl(memberWa, greetingMsg) : null;
              const copyMsgKey = `msg-${memberKey}`;
              const copyNumKey = `num-${memberKey}`;

              return (
                <div key={memberKey} className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 truncate">
                          {member.memberName}
                        </span>
                        {member.partnerMemberNumber && (
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                            {member.partnerMemberNumber}
                          </span>
                        )}
                        {member.memberPartnerCode ? (
                          <span className="font-mono text-xs font-bold text-sky-700">
                            ?href:{member.memberPartnerCode}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                            Pendaftar Link Tim
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                        <span>Tergabung sejak {formatDateShort(member.lockedAtMs)}</span>
                        {memberWa ? (
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{memberWa}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] italic text-slate-400">
                            Nomor WA belum tercatat
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0 tabular-nums space-y-0.5">
                      <p className="text-sm font-extrabold text-slate-900">
                        {member.closingCount} closing tim · {formatPpValue(member.ppValue ?? 0)} PP
                      </p>
                      <p className="text-xs font-semibold text-emerald-700">
                        Omzet {formatIdrCurrency(member.totalVolumeIdr)}
                      </p>
                    </div>
                  </div>

                  {memberWa && waChatUrl && (
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-1">
                      <a
                        href={waChatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>Chat WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          void copyTextToClipboard(
                            `${greetingMsg}\nWhatsApp: ${memberWa}`,
                            copyMsgKey,
                            `Pesan perkenalan & WA ${member.memberName} berhasil disalin!`
                          )
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedActionKey === copyMsgKey ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        )}
                        <span>
                          {copiedActionKey === copyMsgKey
                            ? "Pesan Disalin!"
                            : "Salin Pesan & WA"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void copyTextToClipboard(
                            memberWa,
                            copyNumKey,
                            `Nomor WA ${memberWa} berhasil disalin!`
                          )
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedActionKey === copyNumKey ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span>
                          {copiedActionKey === copyNumKey
                            ? "Nomor Disalin!"
                            : "Salin Nomor Saja"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 1-Hop Duplicated Closings Feed */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Rincian Duplikasi Closing Tim</span>
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {resolved.duplications.length} catatan
          </span>
        </div>

        {resolved.duplications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
            <p className="text-sm font-bold text-slate-800">
              Belum ada duplikasi closing dari anggota tim
            </p>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              Saat anggota tim langsung Anda menghasilkan closing paket premium yang disetujui Admin, omzet, potongan komisi mitra 20%, dan PP otomatis tercatat di sini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {resolved.duplications.map((dup) => (
              <div
                key={dup.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900 truncate">
                      {dup.buyerLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-slate-700">
                      {dup.planLabel}
                    </span>
                    {dup.isPromoBlast2027 && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        BLAST2027 · 0.5 PP
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>
                      Dari:{" "}
                      <strong className="text-slate-700">{dup.memberName}</strong>{" "}
                      {dup.memberNumber ? (
                        <span className="font-mono font-bold text-slate-800">
                          ({dup.memberNumber})
                        </span>
                      ) : (
                        <span className="font-mono text-sky-700">
                          (?href:{dup.memberPartnerCode})
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Ref {dup.sourceOrderRef}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateShort(dup.approvedAtMs)}</span>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 space-y-0.5 tabular-nums">
                  <p className="text-sm font-extrabold text-slate-900">
                    {dup.commissionEligible === false || dup.layerDepth === 2
                      ? `+${formatPpValue(dup.ppValue ?? 1)} PP (Duplikasi PP saja)`
                      : `+${formatIdrCurrency(dup.planPriceIdr)} · +${formatPpValue(dup.ppValue ?? 1)} PP`}
                  </p>
                  <p className="text-[11px] font-semibold text-rose-700">
                    {dup.commissionEligible === false || dup.layerDepth === 2
                      ? "Layer komisi berhenti (Rp 0 untuk upline)"
                      : `Potongan mitra -${formatIdrCurrency(dup.memberCommissionIdr)} · Sisa leader ${formatIdrCurrency(Math.max(0, Math.round((dup.planPriceIdr * 60) / 100) - dup.memberCommissionIdr))}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
