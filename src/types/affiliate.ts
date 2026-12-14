import type { MayarPlanId } from "../../shared/mayar";
import type {
  AffiliatePayoutType,
  AffiliateWithdrawalStatus,
  MonthlyPerformancePeriodInfo,
  PartnerMonthlyHistoryItem,
  TeamLeaderSummaryPayload,
  TeamTierId,
} from "../../shared/affiliate";

export type AffiliateReferralStatus = "pending" | "approved" | "rejected";
export type {
  AffiliatePayoutType,
  AffiliateWithdrawalStatus,
  MonthlyPerformancePeriodInfo,
  PartnerMonthlyHistoryItem,
  TeamLeaderSummaryPayload,
  TeamTierId,
};

export interface AffiliateCodeEntryDoc {
  code: string;
  ownerUid: string;
  active: boolean;
  createdAt?: unknown;
}

export interface AffiliateProfileDoc {
  uid: string;
  partnerCode: string;
  displayName: string;
  partnerSequence?: number | null;
  partnerMemberNumber?: string | null;
  partnerRegisteredAtMs?: number | null;
  commissionRate: 20;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateReferralDoc {
  buyerUid: string;
  buyerLabel: string;
  partnerUid: string;
  partnerCode: string;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionRate: 20;
  commissionIdr: number;
  orderRef: string;
  status: AffiliateReferralStatus;
  approvedAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliatePayoutSettingDoc {
  uid: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateWithdrawalDoc {
  id: string;
  partnerUid: string;
  partnerCode: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  amountIdr: number;
  status: AffiliateWithdrawalStatus;
  note?: string;
  adminNote?: string;
  createdAtMs: number;
  updatedAtMs?: number;
  processedAtMs?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateCommissionSummary {
  totalClosings: number;
  approvedClosings: number;
  pendingClosings: number;
  totalApprovedCommissionIdr: number;
  totalPendingCommissionIdr: number;
  totalVolumeIdr: number;
  totalWithdrawnOrPendingIdr: number;
  availableCommissionIdr: number;
}

export interface AffiliateDashboardData {
  profile: AffiliateProfileDoc | null;
  partnerSequence?: number | null;
  partnerMemberNumber?: string | null;
  partnerRegisteredAtMs?: number | null;
  activePeriod?: MonthlyPerformancePeriodInfo;
  referrals: AffiliateReferralDoc[];
  payoutSetting: AffiliatePayoutSettingDoc | null;
  withdrawals: AffiliateWithdrawalDoc[];
  summary: AffiliateCommissionSummary;
  teamLeader?: TeamLeaderSummaryPayload;
  monthlyHistory?: PartnerMonthlyHistoryItem[];
}
