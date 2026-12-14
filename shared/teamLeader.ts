import type { MayarPlanId } from "./mayar.ts";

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
}

export interface AffiliateTeamDuplicationRecord {
  id: string;
  sourceClosingId: string;
  sourceOrderRef: string;
  buyerEmail: string;
  buyerLabel: string;
  memberPartnerCode: string;
  memberUid: string;
  memberName: string;
  leaderPartnerCode: string;
  leaderUid: string;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  memberCommissionIdr: number;
  approvedAtMs: number;
  duplicatedAtMs: number;
}

export interface AffiliateTeamBonusConfirmationRecord {
  id: string;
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
  memberUid: string;
  memberName: string;
  memberEmail?: string;
  lockedAtMs: number;
  closingCount: number;
  totalVolumeIdr: number;
}

export interface TeamLeaderDuplicationPublicItem {
  id: string;
  sourceClosingId: string;
  sourceOrderRef: string;
  buyerLabel: string;
  buyerEmail?: string;
  memberPartnerCode: string;
  memberName: string;
  planLabel: string;
  planPriceIdr: number;
  memberCommissionIdr: number;
  approvedAtMs: number;
}

export interface TeamLeaderSummaryPayload {
  myLeader: {
    partnerCode: string;
    partnerName: string;
    partnerUid?: string;
    lockedAtMs: number;
  } | null;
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
  tierId: TeamTierId
): string {
  return `${leaderPartnerCode.trim().toLowerCase()}::${tierId}`;
}

export function computeTeamLeaderSummary(params: {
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

export function createEmptyTeamLeaderSummary(): TeamLeaderSummaryPayload {
  return computeTeamLeaderSummary({
    myLeader: null,
    directMembers: [],
    duplications: [],
    confirmationsByTierId: {},
  });
}
