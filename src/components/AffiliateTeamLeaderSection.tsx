import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  createEmptyTeamLeaderSummary,
  getWibMonthKey,
  getWibMonthWindow,
  type MonthlyPerformancePeriodInfo,
  type TeamBonusStatus,
  type TeamLeaderSummaryPayload,
} from "../../shared/teamLeader";
import { buildAffiliateShareUrl, formatIdrCurrency } from "../utils/affiliateReferral";

interface AffiliateTeamLeaderSectionProps {
  partnerCode: string;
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

    return {
      period: safePeriod,
      myLeader:
        teamLeader.myLeader && typeof teamLeader.myLeader === "object"
          ? teamLeader.myLeader
          : null,
      partnerLayer:
        teamLeader.partnerLayer === 1 || teamLeader.partnerLayer === 2 || teamLeader.partnerLayer === 3
          ? teamLeader.partnerLayer
          : undefined,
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
      omsetAllTeamIdr: toSafeNum(teamLeader.omsetAllTeamIdr),
      teamLeaderCommissionIdr: toSafeNum(teamLeader.teamLeaderCommissionIdr),
      effectiveCommissionIdr: toSafeNum(teamLeader.effectiveCommissionIdr),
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
  teamLeader,
  activePeriod,
}: AffiliateTeamLeaderSectionProps) {
  const resolved = normalizeTeamLeaderSummary(teamLeader, activePeriod);
  const periodInfo = resolved.period ?? getWibMonthWindow(getWibMonthKey());
  const shareUrl = partnerCode ? buildAffiliateShareUrl(partnerCode) : "";
  const overallTone = getTeamStatusTone(resolved.overallStatus);

  return (
    <section
      aria-label="Performa Tim dan Bonus Target Team Leader"
      className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-extrabold text-sky-700 uppercase tracking-wide inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Program Team Leader (Duplikasi 1 Tingkat)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-600">
              Komisi 20% anggota tidak dipotong
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Performa Tim ({periodInfo.label}) &amp; Bonus Target Tier
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
            Setiap mitra baru yang mendaftar atau aktif melalui link{" "}
            <span className="font-mono font-bold text-slate-700">?href:{partnerCode || "..."}</span>{" "}
            otomatis terkunci permanen di tim langsung Anda. Closing sah tim pada bulan berjalan terduplikasi ke performa tim Anda, lalu direset otomatis setelah cut-off akhir bulan pukul 24:00 WIB (riwayat bulanan tetap tersimpan di Admin).
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 shrink-0 text-xs font-semibold text-slate-500">
          <div className="inline-flex items-center gap-1.5 text-slate-700 tabular-nums">
            <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Cut-off {periodInfo.cutOffLabel}</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Anti-Duplikasi &amp; Anti-Self-Referral</span>
          </div>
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

      {/* 4 Team Leader KPI Cards (Separated: Komisi Rp, Omset All Team, Total PP, Target) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Komisi (Rp)</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(resolved.effectiveCommissionIdr ?? 0)}
          </p>
          <p className="text-xs text-emerald-700">
            {resolved.partnerLayer === 1
              ? "60% × Omset All Team"
              : resolved.partnerLayer === 2
                ? "20% × Omset Langsung"
                : "Tanpa layer komisi baru"}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
            <Layers className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Omset All Team</span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(resolved.omsetAllTeamIdr ?? resolved.teamVolumeIdr)}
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
            {resolved.totalPp ?? 0} PP
          </p>
          <p className="text-xs text-indigo-700 tabular-nums">
            Pribadi {resolved.personalPp ?? 0} + Duplikasi {resolved.duplicatedPp ?? 0}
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
            {resolved.directMembers.length} mitra aktif
          </span>
        </div>

        {resolved.directMembers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-800">
              Belum ada anggota tim langsung yang aktif sebagai mitra
            </p>
            <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
              Ajak rekan atau calon sales melalui link{" "}
              <span className="font-mono font-bold text-sky-700 break-all">
                {shareUrl || `?href:${partnerCode}`}
              </span>
              . Saat mereka mengaktifkan Dashboard Mitra sendiri, Anda otomatis tercatat sebagai Team Leader pembina mereka.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {resolved.directMembers.map((member) => (
              <div
                key={member.memberPartnerCode}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900 truncate">
                      {member.memberName}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-xs font-bold text-sky-700">
                      ?href:{member.memberPartnerCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Tergabung di tim sejak {formatDateShort(member.lockedAtMs)}
                  </p>
                </div>

                <div className="sm:text-right shrink-0 tabular-nums space-y-0.5">
                  <p className="text-sm font-extrabold text-slate-900">
                    {member.closingCount} closing tim
                  </p>
                  <p className="text-xs font-semibold text-emerald-700">
                    Omzet {formatIdrCurrency(member.totalVolumeIdr)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 1-Hop Duplicated Closings Feed */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Rincian Duplikasi Closing Tim (1-Hop)</span>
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
              Saat anggota tim langsung Anda menghasilkan closing paket premium yang disetujui Admin, omzet dan jumlah closing mereka otomatis terduplikasi ke sini untuk menghitung bonus target tim.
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
                          ? `+${dup.ppValue ?? 1} PP (Duplikasi PP saja)`
                          : `+${formatIdrCurrency(dup.planPriceIdr)} · +${dup.ppValue ?? 1} PP`}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700">
                        {dup.commissionEligible === false || dup.layerDepth === 2
                          ? "Layer komisi berhenti (Rp 0 untuk upline)"
                          : `Layer 2 · Komisi anggota ${formatIdrCurrency(dup.memberCommissionIdr)}`}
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
