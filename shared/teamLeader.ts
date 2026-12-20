import type { MayarPlanId } from "./mayar.ts";

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const AFFILIATE_TEAM_LEADER_COMMISSION_RATE = 60;
export const AFFILIATE_LAYER2_COMMISSION_RATE = 20;
export const AFFILIATE_TEAM_LEADER_NET_RATE_VIA_MITRA = 40;

export const TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR = 50_000_000;
export const TEAM_LEADER_PULSA_ALLOWANCE_IDR = 250_000;
export const TEAM_LEADER_TRANSPORT_ALLOWANCE_IDR = 1_500_000;
export const TEAM_LEADER_CLOSING_CUTOFF_HOUR_WIB = 21;
export const TEAM_LEADER_PAYOUT_DAY_OF_MONTH = 5;
export const TEAM_LEADER_PK_PDF_URL = "/assets/aistudio/final_PK_team_leader_e486eab9.pdf";

export const PLAN_PP_WEIGHTS = {
  "30_days": 1,
  "60_days": 2,
  "90_days": 3,
  "180_days": 6,
  "365_days": 12,
  family_30_days: 1,
  test_1_day: 1,
} as const;

export const TEAM_LEADER_SIMULATION_PK_V2 = {
  targetOmsetIdr: TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR,
  grossFeeRatePct: AFFILIATE_TEAM_LEADER_COMMISSION_RATE,
  grossFeeIdr: 30_000_000,
  mitraCommissionRatePct: AFFILIATE_LAYER2_COMMISSION_RATE,
  mitraCommissionDeductionIdr: 10_000_000,
  netFeeRatePct: AFFILIATE_TEAM_LEADER_NET_RATE_VIA_MITRA,
  netFeeIdr: 20_000_000,
  pulsaAllowanceIdr: TEAM_LEADER_PULSA_ALLOWANCE_IDR,
  transportAllowanceIdr: TEAM_LEADER_TRANSPORT_ALLOWANCE_IDR,
  totalTakeHomePayIdr: 21_750_000,
  examples: [
    {
      label: "Paket 1 Bulan",
      priceIdr: 150_000,
      mitraCommissionIdr: 30_000,
      leaderNetFeeIdr: 60_000,
      ppValue: 1,
    },
    {
      label: "Paket 1 Tahun (12 Bulan)",
      priceIdr: 1_800_000,
      mitraCommissionIdr: 360_000,
      leaderNetFeeIdr: 720_000,
      ppValue: 12,
    },
  ],
} as const;

export const BLAST2027_PROMO_CODE = "BLAST2027";
export const BLAST2027_DISCOUNT_PERCENT = 70;
/** 30 Desember 2026 pukul 23:59:59.999 WIB (UTC+7) */
export const BLAST2027_EXPIRES_AT_MS = Date.UTC(2026, 11, 30, 16, 59, 59, 999);
export const BLAST2027_PP_VALUE = 0.5;
export const STANDARD_PP_VALUE = 1;

export type TeamLeaderAllowanceStatus = "Eligible / Tercapai" | "Belum Tercapai";

export interface TeamLeaderFinancialBreakdown {
  omsetAllTeamIdr: number;
  leaderGrossFeeIdr: number;
  mitraCommissionTotalIdr: number;
  leaderNetFeeIdr: number;
  allowanceTargetVolumeIdr: number;
  allowanceTargetProgressPct: number;
  allowanceEligible: boolean;
  pulsaAllowanceIdr: number;
  pulsaAllowanceStatus: TeamLeaderAllowanceStatus;
  transportAllowanceIdr: number;
  transportAllowanceStatus: TeamLeaderAllowanceStatus;
  totalAllowanceIdr: number;
  leaderTakeHomePayIdr: number;
}

export function getPlanBasePpValue(
  planId?: string | null,
  planLabel?: string | null
): number {
  const cleanId = typeof planId === "string" ? planId.trim().toLowerCase() : "";
  if (cleanId === "365_days") return PLAN_PP_WEIGHTS["365_days"];
  if (cleanId === "180_days") return PLAN_PP_WEIGHTS["180_days"];
  if (cleanId === "90_days") return PLAN_PP_WEIGHTS["90_days"];
  if (cleanId === "60_days") return PLAN_PP_WEIGHTS["60_days"];
  if (cleanId === "30_days" || cleanId === "family_30_days" || cleanId === "test_1_day") {
    return PLAN_PP_WEIGHTS["30_days"];
  }
  const label = typeof planLabel === "string" ? planLabel.trim().toLowerCase() : "";
  if (label.includes("365") || label.includes("1 tahun") || label.includes("12 bulan")) {
    return 12;
  }
  if (label.includes("180") || label.includes("6 bulan")) {
    return 6;
  }
  if (label.includes("90") || label.includes("3 bulan")) {
    return 3;
  }
  if (label.includes("60") || label.includes("2 bulan")) {
    return 2;
  }
  return STANDARD_PP_VALUE;
}

export function computeTeamLeaderFinancialBreakdown(params: {
  omsetAllTeamIdr: number;
  mitraCommissionTotalIdr: number;
}): TeamLeaderFinancialBreakdown {
  const omsetAllTeamIdr = Math.max(0, Math.round(Number(params.omsetAllTeamIdr) || 0));
  const mitraCommissionTotalIdr = Math.max(
    0,
    Math.round(Number(params.mitraCommissionTotalIdr) || 0)
  );
  const leaderGrossFeeIdr = Math.round(
    (omsetAllTeamIdr * AFFILIATE_TEAM_LEADER_COMMISSION_RATE) / 100
  );
  const leaderNetFeeIdr = Math.max(0, leaderGrossFeeIdr - mitraCommissionTotalIdr);
  const allowanceEligible = omsetAllTeamIdr >= TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR;
  const allowanceTargetProgressPct = Math.min(
    100,
    Math.max(
      0,
      Math.round((omsetAllTeamIdr / TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR) * 100)
    )
  );
  const pulsaAllowanceIdr = allowanceEligible ? TEAM_LEADER_PULSA_ALLOWANCE_IDR : 0;
  const transportAllowanceIdr = allowanceEligible ? TEAM_LEADER_TRANSPORT_ALLOWANCE_IDR : 0;
  const totalAllowanceIdr = pulsaAllowanceIdr + transportAllowanceIdr;
  const allowanceStatus: TeamLeaderAllowanceStatus = allowanceEligible
    ? "Eligible / Tercapai"
    : "Belum Tercapai";
  const leaderTakeHomePayIdr = leaderNetFeeIdr + totalAllowanceIdr;

  return {
    omsetAllTeamIdr,
    leaderGrossFeeIdr,
    mitraCommissionTotalIdr,
    leaderNetFeeIdr,
    allowanceTargetVolumeIdr: TEAM_LEADER_ALLOWANCE_TARGET_VOLUME_IDR,
    allowanceTargetProgressPct,
    allowanceEligible,
    pulsaAllowanceIdr,
    pulsaAllowanceStatus: allowanceStatus,
    transportAllowanceIdr,
    transportAllowanceStatus: allowanceStatus,
    totalAllowanceIdr,
    leaderTakeHomePayIdr,
  };
}

export const ADMIN_WITHDRAWAL_WORK_HOURS = {
  schedule: "Senin s.d. Jumat, 09.00 s.d. 21.00 WIB",
  weekendNote:
    "Pengajuan pada hari Sabtu / Minggu / tanggal merah akan diproses di hari kerja berikutnya.",
} as const;

export type PartnerLayer = 1 | 2 | 3;

export function roundPp(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100) / 100;
}

export function formatPpValue(value: number | null | undefined): string {
  const safe = roundPp(Number(value) || 0);
  if (Number.isInteger(safe)) return String(safe);
  return safe.toFixed(1).replace(/\.0$/, "");
}

export function isBlast2027PromoCode(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  return raw.trim().toUpperCase().includes(BLAST2027_PROMO_CODE);
}

export function isBlast2027PromoActive(timestampMs = Date.now()): boolean {
  const safeMs =
    typeof timestampMs === "number" && Number.isFinite(timestampMs) && timestampMs > 0
      ? timestampMs
      : Date.now();
  return safeMs <= BLAST2027_EXPIRES_AT_MS;
}

export function calculateTransactionPp(params: {
  planId?: string | null;
  promoCode?: string | null;
  isPromoBlast2027?: boolean;
  approvedAtMs?: number;
  createdAtMs?: number;
  planLabel?: string | null;
  orderRef?: string | null;
}): {
  ppValue: number;
  isPromoBlast2027: boolean;
  promoCode?: string;
} {
  const txTimeMs =
    typeof params.createdAtMs === "number" && params.createdAtMs > 0
      ? params.createdAtMs
      : typeof params.approvedAtMs === "number" && params.approvedAtMs > 0
        ? params.approvedAtMs
        : Date.now();
  const hasPromoSignal =
    Boolean(params.isPromoBlast2027) ||
    isBlast2027PromoCode(params.promoCode) ||
    isBlast2027PromoCode(params.planLabel) ||
    isBlast2027PromoCode(params.orderRef);

  if (hasPromoSignal && isBlast2027PromoActive(txTimeMs)) {
    return {
      ppValue: BLAST2027_PP_VALUE,
      isPromoBlast2027: true,
      promoCode: BLAST2027_PROMO_CODE,
    };
  }
  return {
    ppValue: getPlanBasePpValue(params.planId, params.planLabel),
    isPromoBlast2027: false,
  };
}

export function formatSprLeaderCode(seq: number): string {
  const safeSeq =
    typeof seq === "number" && Number.isFinite(seq) && seq >= 1 ? Math.floor(seq) : 1;
  return `SPR${String(safeSeq).padStart(3, "0")}`;
}

export function formatSprChildCode(leaderSprCode: string, childSeq: number): string {
  const cleanLeader = (leaderSprCode || "").trim().toUpperCase();
  const leaderMatch = /^SPR(\d{3,})$/.exec(cleanLeader);
  const normalizedLeader = leaderMatch
    ? `SPR${leaderMatch[1].padStart(3, "0")}`
    : formatSprLeaderCode(1);
  const safeChild =
    typeof childSeq === "number" && Number.isFinite(childSeq) && childSeq >= 1
      ? Math.floor(childSeq)
      : 1;
  return `${normalizedLeader}-${String(safeChild).padStart(2, "0")}`;
}

export function isSprLeaderCode(raw: unknown): boolean {
  return typeof raw === "string" && /^SPR\d{3,}$/.test(raw.trim().toUpperCase());
}

export function isSprChildCode(raw: unknown): boolean {
  return typeof raw === "string" && /^SPR\d{3,}-\d{2,}$/.test(raw.trim().toUpperCase());
}

export function parseSprLeaderSequence(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const match = /^SPR(\d{3,})$/.exec(raw.trim().toUpperCase());
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
}

export function parseSprChildSequence(
  raw: unknown
): { leaderSeq: number; childSeq: number; leaderSprCode: string } | null {
  if (typeof raw !== "string") return null;
  const match = /^(SPR(\d{3,}))-(\d{2,})$/.exec(raw.trim().toUpperCase());
  if (!match) return null;
  const leaderSeq = Number.parseInt(match[2], 10);
  const childSeq = Number.parseInt(match[3], 10);
  if (!Number.isFinite(leaderSeq) || leaderSeq < 1) return null;
  if (!Number.isFinite(childSeq) || childSeq < 1) return null;
  return {
    leaderSeq,
    childSeq,
    leaderSprCode: match[1],
  };
}

export function getPartnerLayerLabel(layer?: PartnerLayer | number | null): string {
  if (layer === 1) return "Team Leader (Layer 1 · Gross 60% / Nett 40% via Mitra)";
  if (layer === 2) return "Mitra (Layer 2 · Komisi 20% memotong fee leader)";
  if (layer === 3) return "Mitra (Tanpa Layer Komisi Baru)";
  return "Team Leader (Layer 1 · Gross 60% / Nett 40% via Mitra)";
}

export function normalizeWithdrawalStatusInput(
  raw: unknown
): "pending_admin" | "processing" | "completed" | "rejected" {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (s === "processing" || s === "proses") return "processing";
  if (s === "completed" || s === "paid" || s === "lunas" || s === "selesai") {
    return "completed";
  }
  if (s === "rejected" || s === "ditolak" || s === "reject") return "rejected";
  return "pending_admin";
}

const INDONESIAN_MONTHS_FULL = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const INDONESIAN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export interface MonthlyPerformancePeriodInfo {
  periodKey: string;
  label: string;
  shortLabel: string;
  startAtMs: number;
  cutOffAtMs: number;
  cutOffLabel: string;
  closed: boolean;
}

export function isValidMonthKey(raw: unknown): raw is string {
  return typeof raw === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw.trim());
}

export function getWibMonthKey(timestampMs = Date.now()): string {
  try {
    const safeMs =
      typeof timestampMs === "number" && Number.isFinite(timestampMs) && timestampMs > 0
        ? timestampMs
        : Date.now();
    const wib = new Date(safeMs + WIB_OFFSET_MS);
    let year = wib.getUTCFullYear();
    let monthIdx = wib.getUTCMonth();
    const day = wib.getUTCDate();
    const hour = wib.getUTCHours();
    const lastDayOfMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
    // Batas closing PK v2: akhir bulan pukul 21.00 WIB; transaksi >= 21.00 WIB masuk periode berikutnya
    if (day === lastDayOfMonth && hour >= TEAM_LEADER_CLOSING_CUTOFF_HOUR_WIB) {
      monthIdx += 1;
      if (monthIdx > 11) {
        monthIdx = 0;
        year += 1;
      }
    }
    return `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
  } catch {
    const nowWib = new Date(Date.now() + WIB_OFFSET_MS);
    return `${nowWib.getUTCFullYear()}-${String(nowWib.getUTCMonth() + 1).padStart(2, "0")}`;
  }
}

export function getWibMonthWindow(
  periodKey: string,
  nowMs = Date.now()
): MonthlyPerformancePeriodInfo {
  const safeKey = isValidMonthKey(periodKey) ? periodKey.trim() : getWibMonthKey(nowMs);
  const [yearStr, monthStr] = safeKey.split("-");
  const year = Number.parseInt(yearStr, 10);
  const monthIdx = Math.max(0, Math.min(11, Number.parseInt(monthStr, 10) - 1));

  const prevMonthLastDay = new Date(Date.UTC(year, monthIdx, 0)).getUTCDate();
  const lastDayOfMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();

  const startAtMs =
    Date.UTC(year, monthIdx - 1, prevMonthLastDay, TEAM_LEADER_CLOSING_CUTOFF_HOUR_WIB, 0, 0, 0) -
    WIB_OFFSET_MS;
  const cutOffAtMs =
    Date.UTC(year, monthIdx, lastDayOfMonth, TEAM_LEADER_CLOSING_CUTOFF_HOUR_WIB, 0, 0, 0) -
    WIB_OFFSET_MS;

  const fullMonth = INDONESIAN_MONTHS_FULL[monthIdx] || "Desember";
  const shortMonth = INDONESIAN_MONTHS_SHORT[monthIdx] || "Des";

  return {
    periodKey: safeKey,
    label: `${fullMonth} ${year}`,
    shortLabel: `${shortMonth} ${year}`,
    startAtMs,
    cutOffAtMs,
    cutOffLabel: `${lastDayOfMonth} ${shortMonth} ${year} · 21.00 WIB`,
    closed: nowMs >= cutOffAtMs,
  };
}

export function isTimestampInWibMonth(timestampMs: number, periodKey: string): boolean {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return false;
  const win = getWibMonthWindow(periodKey);
  return timestampMs >= win.startAtMs && timestampMs < win.cutOffAtMs;
}

export function isPeriodClosed(periodKey: string, nowMs = Date.now()): boolean {
  return nowMs >= getWibMonthWindow(periodKey, nowMs).cutOffAtMs;
}

export type TeamTierId =
  | "tier_1_bronze"
  | "tier_2_silver"
  | "tier_3_gold"
  | "tier_4_platinum";

export type TeamBonusStatus =
  | "Dalam Proses"
  | "Target Tercapai / Menunggu Konfirmasi Admin"
  | "Terkonfirmasi";

export interface TeamLeaderTierDefinition {
  id: TeamTierId;
  level: number;
  name: string;
  shortName: string;
  targetClosings: number;
  targetVolumeIdr: number;
  bonusAmountIdr: number;
  rewardLabel: string;
}

export const TEAM_LEADER_TIERS: readonly TeamLeaderTierDefinition[] = [
  {
    id: "tier_1_bronze",
    level: 1,
    name: "Tier 1 · Bronze Leader",
    shortName: "Bronze",
    targetClosings: 3,
    targetVolumeIdr: 450_000,
    bonusAmountIdr: 75_000,
    rewardLabel: "Bonus Target Rp 75.000",
  },
  {
    id: "tier_2_silver",
    level: 2,
    name: "Tier 2 · Silver Leader",
    shortName: "Silver",
    targetClosings: 10,
    targetVolumeIdr: 1_500_000,
    bonusAmountIdr: 250_000,
    rewardLabel: "Bonus Target Rp 250.000",
  },
  {
    id: "tier_3_gold",
    level: 3,
    name: "Tier 3 · Gold Leader",
    shortName: "Gold",
    targetClosings: 25,
    targetVolumeIdr: 3_750_000,
    bonusAmountIdr: 750_000,
    rewardLabel: "Bonus Target Rp 750.000",
  },
  {
    id: "tier_4_platinum",
    level: 4,
    name: "Tier 4 · Platinum Leader",
    shortName: "Platinum",
    targetClosings: 50,
    targetVolumeIdr: 7_500_000,
    bonusAmountIdr: 2_000_000,
    rewardLabel: "Bonus Target Rp 2.000.000",
  },
] as const;

export interface AffiliateTeamRelationRecord {
  memberKey: string;
  memberEmail: string;
  memberWhatsapp?: string;
  memberUid: string;
  memberName: string;
  memberPartnerCode: string;
  leaderPartnerCode: string;
  leaderUid: string;
  leaderEmail: string;
  leaderName: string;
  lockedAtMs: number;
  updatedAtMs: number;
  source: "referral_attribution" | "partner_activation" | "discovery";
  referredByCode?: string;
  rootLeaderId?: string;
  rootLeaderCode?: string;
  rootLeaderName?: string;
  partnerLayer?: PartnerLayer;
  commissionEligible?: boolean;
  ppDuplicateToUpline?: boolean;
}

export interface AffiliateTeamDuplicationRecord {
  id: string;
  sourceClosingId: string;
  sourceOrderRef: string;
  buyerEmail: string;
  buyerLabel: string;
  memberPartnerCode: string;
  memberNumber?: string;
  memberUid: string;
  memberName: string;
  leaderPartnerCode: string;
  leaderUid: string;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  memberCommissionIdr: number;
  ppValue?: number;
  ppDuplicateToUpline?: boolean;
  commissionEligible?: boolean;
  isPromoBlast2027?: boolean;
  promoCode?: string;
  layerDepth?: 1 | 2;
  approvedAtMs: number;
  duplicatedAtMs: number;
}

export interface AffiliateTeamBonusConfirmationRecord {
  id: string;
  periodKey?: string;
  leaderPartnerCode: string;
  leaderUid: string;
  leaderEmail: string;
  leaderName: string;
  tierId: TeamTierId;
  tierName: string;
  bonusAmountIdr: number;
  confirmedAtMs: number;
  confirmedBy: string;
  note?: string;
}

export type AffiliateMonthlyPayrollStatus =
  | "Periode Berjalan"
  | "Siap Penggajian"
  | "Sudah Dibayar";

export interface AffiliateMonthlyPayrollMarkRecord {
  id: string;
  periodKey: string;
  partnerCode: string;
  paid: boolean;
  paidAtMs: number | null;
  paidBy: string | null;
  note?: string;
  updatedAtMs: number;
}

export interface TeamTierProgressItem {
  tier: TeamLeaderTierDefinition;
  reached: boolean;
  confirmed: boolean;
  confirmedAtMs: number | null;
  confirmedBy: string | null;
  status: TeamBonusStatus;
  closingsProgressPct: number;
  volumeProgressPct: number;
  overallProgressPct: number;
}

export interface TeamLeaderDirectMemberPublicItem {
  memberPartnerCode: string;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  layerLabel?: string;
  memberUid: string;
  memberName: string;
  memberEmail?: string;
  memberWhatsapp?: string;
  lockedAtMs: number;
  closingCount: number;
  totalVolumeIdr: number;
  ppValue?: number;
  referredByCode?: string;
  commissionEligible?: boolean;
}

export interface TeamLeaderDuplicationPublicItem {
  id: string;
  sourceClosingId: string;
  sourceOrderRef: string;
  buyerLabel: string;
  buyerEmail?: string;
  memberPartnerCode: string;
  memberNumber?: string;
  memberName: string;
  planLabel: string;
  planPriceIdr: number;
  memberCommissionIdr: number;
  ppValue?: number;
  ppDuplicateToUpline?: boolean;
  commissionEligible?: boolean;
  isPromoBlast2027?: boolean;
  promoCode?: string;
  layerDepth?: 1 | 2;
  approvedAtMs: number;
}

export interface TeamLeaderSummaryPayload {
  period?: MonthlyPerformancePeriodInfo;
  myLeader: {
    partnerCode: string;
    partnerMemberNumber?: string;
    partnerName: string;
    partnerUid?: string;
    lockedAtMs: number;
  } | null;
  partnerLayer?: PartnerLayer;
  partnerMemberNumber?: string | null;
  layerLabel?: string;
  referredByCode?: string | null;
  rootLeaderId?: string | null;
  rootLeaderCode?: string | null;
  rootLeaderName?: string | null;
  commissionRate?: number;
  commissionEligible?: boolean;
  personalVolumeIdr?: number;
  personalCommissionIdr?: number;
  omsetAllTeamIdr?: number;
  teamLeaderCommissionIdr?: number;
  leaderGrossFeeIdr?: number;
  mitraCommissionTotalIdr?: number;
  leaderNetFeeIdr?: number;
  allowanceTargetVolumeIdr?: number;
  allowanceTargetProgressPct?: number;
  allowanceEligible?: boolean;
  pulsaAllowanceIdr?: number;
  pulsaAllowanceStatus?: TeamLeaderAllowanceStatus;
  transportAllowanceIdr?: number;
  transportAllowanceStatus?: TeamLeaderAllowanceStatus;
  totalAllowanceIdr?: number;
  leaderTakeHomePayIdr?: number;
  effectiveCommissionIdr?: number;
  personalPp?: number;
  duplicatedPp?: number;
  totalPp?: number;
  directMembers: TeamLeaderDirectMemberPublicItem[];
  teamClosingsCount: number;
  teamVolumeIdr: number;
  duplications: TeamLeaderDuplicationPublicItem[];
  tiers: TeamTierProgressItem[];
  highestReachedTier: TeamTierProgressItem | null;
  nextTargetTier: TeamTierProgressItem | null;
  overallStatus: TeamBonusStatus;
  totalConfirmedBonusIdr: number;
  totalPendingBonusIdr: number;
}

export interface AffiliateMonthlyPayrollPartnerItem {
  id: string;
  periodKey: string;
  periodLabel: string;
  cutOffAtMs: number;
  cutOffLabel: string;
  periodClosed: boolean;
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  partnerMemberNumber?: string;
  payoutSummary?: {
    payoutType: "bank" | "ewallet";
    providerName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
  personalClosingCount: number;
  personalVolumeIdr: number;
  personalCommissionIdr: number;
  partnerLayer?: PartnerLayer;
  omsetAllTeamIdr?: number;
  leaderGrossFeeIdr?: number;
  mitraCommissionTotalIdr?: number;
  leaderNetFeeIdr?: number;
  pulsaAllowanceIdr?: number;
  transportAllowanceIdr?: number;
  totalAllowanceIdr?: number;
  leaderTakeHomePayIdr?: number;
  effectiveCommissionIdr?: number;
  personalPp?: number;
  duplicatedPp?: number;
  totalPp?: number;
  directMembersCount: number;
  teamClosingsCount: number;
  teamVolumeIdr: number;
  highestReachedTierId: TeamTierId | null;
  highestReachedTierName: string | null;
  teamBonusStatus: TeamBonusStatus;
  teamConfirmedBonusIdr: number;
  teamPendingBonusIdr: number;
  teamTiers: TeamTierProgressItem[];
  totalPayableIdr: number;
  payrollStatus: AffiliateMonthlyPayrollStatus;
  paidAtMs: number | null;
  paidBy: string | null;
  payrollNote?: string;
  recordedAtMs: number;
}

export interface AffiliateMonthlyPayrollPeriodSummary {
  period: MonthlyPerformancePeriodInfo;
  partnerCount: number;
  activePerformersCount: number;
  totalPersonalClosings: number;
  totalPersonalVolumeIdr: number;
  totalPersonalCommissionIdr: number;
  totalTeamClosings: number;
  totalTeamVolumeIdr: number;
  totalTeamConfirmedBonusIdr: number;
  totalTeamPendingBonusIdr: number;
  totalPayableIdr: number;
  paidPartnersCount: number;
  records: AffiliateMonthlyPayrollPartnerItem[];
}

export interface PartnerMonthlyHistoryItem {
  period: MonthlyPerformancePeriodInfo;
  personalClosingCount: number;
  personalVolumeIdr: number;
  personalCommissionIdr: number;
  partnerLayer?: PartnerLayer;
  omsetAllTeamIdr?: number;
  leaderGrossFeeIdr?: number;
  mitraCommissionTotalIdr?: number;
  leaderNetFeeIdr?: number;
  pulsaAllowanceIdr?: number;
  transportAllowanceIdr?: number;
  totalAllowanceIdr?: number;
  leaderTakeHomePayIdr?: number;
  effectiveCommissionIdr?: number;
  personalPp?: number;
  duplicatedPp?: number;
  totalPp?: number;
  directMembersCount: number;
  teamClosingsCount: number;
  teamVolumeIdr: number;
  highestReachedTierName: string | null;
  teamBonusStatus: TeamBonusStatus;
  teamConfirmedBonusIdr: number;
  teamPendingBonusIdr: number;
  totalPayableIdr: number;
  payrollStatus: AffiliateMonthlyPayrollStatus;
  paidAtMs: number | null;
}

export function isValidTeamTierId(raw: unknown): raw is TeamTierId {
  return (
    raw === "tier_1_bronze" ||
    raw === "tier_2_silver" ||
    raw === "tier_3_gold" ||
    raw === "tier_4_platinum"
  );
}

export function getTeamTierById(tierId: TeamTierId): TeamLeaderTierDefinition {
  return (
    TEAM_LEADER_TIERS.find((t) => t.id === tierId) || TEAM_LEADER_TIERS[0]
  );
}

export function makeTeamBonusConfirmationId(
  leaderPartnerCode: string,
  tierId: TeamTierId,
  periodKey?: string
): string {
  const cleanCode = leaderPartnerCode.trim().toLowerCase();
  if (isValidMonthKey(periodKey)) {
    return `${periodKey.trim()}::${cleanCode}::${tierId}`;
  }
  return `${cleanCode}::${tierId}`;
}

export function makeMonthlyPayrollId(periodKey: string, partnerCode: string): string {
  return `${periodKey.trim()}::${partnerCode.trim().toLowerCase()}`;
}

export function computeTeamLeaderSummary(params: {
  period?: MonthlyPerformancePeriodInfo;
  myLeader: TeamLeaderSummaryPayload["myLeader"];
  directMembers: TeamLeaderDirectMemberPublicItem[];
  duplications: TeamLeaderDuplicationPublicItem[];
  confirmationsByTierId: Partial<Record<TeamTierId, AffiliateTeamBonusConfirmationRecord>>;
}): TeamLeaderSummaryPayload {
  try {
    const teamClosingsCount = params.duplications.length;
    const teamVolumeIdr = params.duplications.reduce(
      (sum, item) => sum + Math.max(0, Math.round(Number(item.planPriceIdr) || 0)),
      0
    );

    const tiers: TeamTierProgressItem[] = TEAM_LEADER_TIERS.map((tier) => {
      const closingPct =
        tier.targetClosings > 0
          ? Math.min(100, Math.round((teamClosingsCount / tier.targetClosings) * 100))
          : 100;
      const volumePct =
        tier.targetVolumeIdr > 0
          ? Math.min(100, Math.round((teamVolumeIdr / tier.targetVolumeIdr) * 100))
          : 100;
      const reached =
        teamClosingsCount >= tier.targetClosings &&
        teamVolumeIdr >= tier.targetVolumeIdr;
      const avgPct = Math.round((closingPct + volumePct) / 2);
      const overallProgressPct = reached ? 100 : Math.min(99, avgPct);

      const confirmation = params.confirmationsByTierId[tier.id];
      const confirmed = Boolean(reached && confirmation);
      const status: TeamBonusStatus = !reached
        ? "Dalam Proses"
        : confirmed
          ? "Terkonfirmasi"
          : "Target Tercapai / Menunggu Konfirmasi Admin";

      return {
        tier,
        reached,
        confirmed,
        confirmedAtMs: confirmation?.confirmedAtMs ?? null,
        confirmedBy: confirmation?.confirmedBy ?? null,
        status,
        closingsProgressPct: closingPct,
        volumeProgressPct: volumePct,
        overallProgressPct,
      };
    });

    const reachedTiers = tiers.filter((t) => t.reached);
    const highestReachedTier =
      reachedTiers.length > 0 ? reachedTiers[reachedTiers.length - 1] : null;
    const nextTargetTier = tiers.find((t) => !t.reached) ?? null;

    let totalConfirmedBonusIdr = 0;
    let totalPendingBonusIdr = 0;
    for (const item of tiers) {
      if (!item.reached) continue;
      if (item.confirmed) {
        totalConfirmedBonusIdr += item.tier.bonusAmountIdr;
      } else {
        totalPendingBonusIdr += item.tier.bonusAmountIdr;
      }
    }

    let overallStatus: TeamBonusStatus = "Dalam Proses";
    if (reachedTiers.length > 0) {
      overallStatus = reachedTiers.some((t) => !t.confirmed)
        ? "Target Tercapai / Menunggu Konfirmasi Admin"
        : "Terkonfirmasi";
    }

    return {
      ...(params.period ? { period: params.period } : {}),
      myLeader: params.myLeader,
      directMembers: params.directMembers,
      teamClosingsCount,
      teamVolumeIdr,
      duplications: params.duplications,
      tiers,
      highestReachedTier,
      nextTargetTier,
      overallStatus,
      totalConfirmedBonusIdr,
      totalPendingBonusIdr,
    };
  } catch {
    return {
      ...(params.period ? { period: params.period } : {}),
      myLeader: params.myLeader ?? null,
      directMembers: [],
      teamClosingsCount: 0,
      teamVolumeIdr: 0,
      duplications: [],
      tiers: TEAM_LEADER_TIERS.map((tier) => ({
        tier,
        reached: false,
        confirmed: false,
        confirmedAtMs: null,
        confirmedBy: null,
        status: "Dalam Proses",
        closingsProgressPct: 0,
        volumeProgressPct: 0,
        overallProgressPct: 0,
      })),
      highestReachedTier: null,
      nextTargetTier: null,
      overallStatus: "Dalam Proses",
      totalConfirmedBonusIdr: 0,
      totalPendingBonusIdr: 0,
    };
  }
}

export function createEmptyTeamLeaderSummary(
  period?: MonthlyPerformancePeriodInfo
): TeamLeaderSummaryPayload {
  return computeTeamLeaderSummary({
    period,
    myLeader: null,
    directMembers: [],
    duplications: [],
    confirmationsByTierId: {},
  });
}
