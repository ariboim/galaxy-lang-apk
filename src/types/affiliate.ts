import type { MayarPlanId } from "../../shared/mayar";

export type AffiliateReferralStatus = "pending" | "approved" | "rejected";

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

export interface AffiliateCommissionSummary {
  totalClosings: number;
  approvedClosings: number;
  pendingClosings: number;
  totalApprovedCommissionIdr: number;
  totalPendingCommissionIdr: number;
  totalVolumeIdr: number;
}

export interface AffiliateDashboardData {
  profile: AffiliateProfileDoc | null;
  referrals: AffiliateReferralDoc[];
  summary: AffiliateCommissionSummary;
}
