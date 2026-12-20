import firebaseConfig from "../firebase-applet-config.json" with { type: "json" };
import {
  getMayarPlan,
  isSafeOutboundWebhookUrl,
  resolveSupabaseApiKey,
  type MayarPlanId,
  type SupabaseActivationEnv,
} from "./mayar.ts";
import {
  extractWhatsAppFromInternalEmail,
  isValidWhatsApp628,
} from "./whatsapp.ts";
import {
  AFFILIATE_LAYER2_COMMISSION_RATE,
  AFFILIATE_TEAM_LEADER_COMMISSION_RATE,
  STANDARD_PP_VALUE,
  calculateTransactionPp,
  computeTeamLeaderFinancialBreakdown,
  computeTeamLeaderSummary,
  createEmptyTeamLeaderSummary,
  formatSprChildCode,
  formatSprLeaderCode,
  getPartnerLayerLabel,
  getPlanBasePpValue,
  getTeamTierById,
  getWibMonthKey,
  getWibMonthWindow,
  isSprLeaderCode,
  isTimestampInWibMonth,
  isValidMonthKey,
  isValidTeamTierId,
  makeMonthlyPayrollId,
  makeTeamBonusConfirmationId,
  normalizeWithdrawalStatusInput,
  parseSprChildSequence,
  parseSprLeaderSequence,
  roundPp,
  type AffiliateMonthlyPayrollMarkRecord,
  type AffiliateMonthlyPayrollPartnerItem,
  type AffiliateMonthlyPayrollPeriodSummary,
  type AffiliateMonthlyPayrollStatus,
  type AffiliateTeamBonusConfirmationRecord,
  type AffiliateTeamDuplicationRecord,
  type AffiliateTeamRelationRecord,
  type MonthlyPerformancePeriodInfo,
  type PartnerLayer,
  type PartnerMonthlyHistoryItem,
  type TeamBonusStatus,
  type TeamLeaderDirectMemberPublicItem,
  type TeamLeaderDuplicationPublicItem,
  type TeamLeaderSummaryPayload,
  type TeamTierId,
} from "./teamLeader.ts";

export type {
  AffiliateMonthlyPayrollMarkRecord,
  AffiliateMonthlyPayrollPartnerItem,
  AffiliateMonthlyPayrollPeriodSummary,
  AffiliateMonthlyPayrollStatus,
  AffiliateTeamBonusConfirmationRecord,
  AffiliateTeamDuplicationRecord,
  AffiliateTeamRelationRecord,
  MonthlyPerformancePeriodInfo,
  PartnerMonthlyHistoryItem,
  TeamBonusStatus,
  TeamLeaderDirectMemberPublicItem,
  TeamLeaderDuplicationPublicItem,
  TeamLeaderSummaryPayload,
  TeamTierId,
};

export interface AffiliateEnv extends SupabaseActivationEnv {
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_DATABASE_ID?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
  [key: string]: unknown;
}

export const AFFILIATE_LEDGER_MARKER_EMAIL = "__superlingo_affiliate_ledger__@internal.local";
export const AFFILIATE_DEFAULT_COMMISSION_RATE = 20;

export interface AffiliatePartnerRecord {
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerWhatsapp?: string;
  partnerName: string;
  partnerSequence?: number;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  sprLeaderSequence?: number;
  sprChildSequence?: number;
  referredByCode?: string;
  referredByUid?: string;
  rootLeaderId?: string;
  rootLeaderCode?: string;
  rootLeaderName?: string;
  commissionEligible?: boolean;
  ppDuplicateToUpline?: boolean;
  teamLeaderCode?: string;
  teamLeaderUid?: string;
  teamLeaderName?: string;
  active?: boolean;
  commissionRate: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateAttributionRecord {
  buyerEmail: string;
  buyerWhatsapp?: string;
  buyerUid: string;
  buyerName: string;
  partnerCode: string;
  pendingPlanId?: MayarPlanId;
  pendingOrderRef?: string;
  capturedAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateServerClosingRecord {
  id: string;
  buyerEmail: string;
  buyerUid: string;
  buyerLabel: string;
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  referredByCode?: string;
  rootLeaderId?: string;
  rootLeaderCode?: string;
  commissionEligible?: boolean;
  uplineCommissionEligible?: boolean;
  ppDuplicateToUpline?: boolean;
  ppValue?: number;
  promoCode?: string;
  isPromoBlast2027?: boolean;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionRate: number;
  commissionIdr: number;
  status: "approved";
  source: "admin_activate";
  orderRef: string;
  createdAtMs: number;
  approvedAtMs: number;
}

export type AffiliatePayoutType = "bank" | "ewallet";

export type AffiliateWithdrawalStatus =
  | "pending_admin"
  | "processing"
  | "completed"
  | "rejected";

export interface AffiliatePayoutSettingRecord {
  partnerUid: string;
  partnerEmail: string;
  partnerCode: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AffiliateWithdrawalRecord {
  id: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  partnerCode: string;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
  amountIdr: number;
  status: AffiliateWithdrawalStatus;
  partnerNote?: string;
  adminNote?: string;
  createdAtMs: number;
  updatedAtMs: number;
  processedAtMs?: number;
}

export interface AffiliateLedgerStore {
  version: 1;
  partners: Record<string, AffiliatePartnerRecord>;
  attributions: Record<string, AffiliateAttributionRecord>;
  closings: Record<string, AffiliateServerClosingRecord>;
  payoutSettings: Record<string, AffiliatePayoutSettingRecord>;
  withdrawals: Record<string, AffiliateWithdrawalRecord>;
  teamRelations?: Record<string, AffiliateTeamRelationRecord>;
  teamDuplications?: Record<string, AffiliateTeamDuplicationRecord>;
  teamBonusConfirmations?: Record<string, AffiliateTeamBonusConfirmationRecord>;
  monthlyPayrollMarks?: Record<string, AffiliateMonthlyPayrollMarkRecord>;
  monthlyPayrollRecords?: Record<string, AffiliateMonthlyPayrollPartnerItem>;
  updatedAtMs: number;
}

export interface AffiliatePartnerSummaryItem {
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerName: string;
  partnerSequence?: number;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  layerLabel?: string;
  referredByCode?: string;
  rootLeaderId?: string;
  rootLeaderCode?: string;
  status: "active" | "inactive";
  registeredAtMs: number | null;
  commissionRate: number;
  closingCount: number;
  referredUserCount: number;
  totalVolumeIdr: number;
  totalCommissionIdr: number;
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
  lifetimeClosingCount?: number;
  lifetimeVolumeIdr?: number;
  lifetimeCommissionIdr?: number;
  lastClosingAtMs: number | null;
  closings: AffiliateServerClosingRecord[];
  teamLeader?: TeamLeaderSummaryPayload;
}

export interface AdminAffiliateRecapPayload {
  storageMode: "supabase" | "memory";
  dataSources?: string[];
  activePeriod?: MonthlyPerformancePeriodInfo;
  totals: {
    totalPartners: number;
    partnersWithClosings: number;
    totalClosings: number;
    totalVolumeIdr: number;
    totalCommissionIdr: number;
    totalOmsetAllTeamIdr?: number;
    totalPpWithDuplication?: number;
    lifetimeClosings?: number;
    lifetimeVolumeIdr?: number;
    lifetimeCommissionIdr?: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsIdr: number;
    totalTeamLeaders?: number;
    totalTeamDuplications?: number;
    totalTeamVolumeIdr?: number;
    pendingTeamBonusConfirmations?: number;
  };
  partners: AffiliatePartnerSummaryItem[];
  recentClosings: AffiliateServerClosingRecord[];
  withdrawals: AffiliateWithdrawalRecord[];
  monthlyPayroll?: AffiliateMonthlyPayrollPeriodSummary[];
  fetchedAt: string;
}

export interface OwnPartnerClosingPublicItem {
  id: string;
  buyerUid: string;
  buyerLabel: string;
  partnerCode: string;
  partnerUid: string;
  partnerLayer?: PartnerLayer;
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionRate: number;
  commissionIdr: number;
  ppValue?: number;
  promoCode?: string;
  isPromoBlast2027?: boolean;
  commissionEligible?: boolean;
  uplineCommissionEligible?: boolean;
  ppDuplicateToUpline?: boolean;
  status: "approved";
  orderRef: string;
  approvedAtMs: number;
}

export interface AdminActivationCommissionResult {
  credited: boolean;
  duplicatePrevented: boolean;
  partnerCode?: string;
  partnerName?: string;
  partnerEmail?: string;
  partnerMemberNumber?: string;
  partnerLayer?: PartnerLayer;
  planId?: MayarPlanId;
  planLabel?: string;
  planPriceIdr?: number;
  commissionRate: number;
  commissionIdr?: number;
  ppValue?: number;
  isPromoBlast2027?: boolean;
  ppDuplicateToUpline?: boolean;
  uplineCommissionEligible?: boolean;
  closing?: AffiliateServerClosingRecord;
  storageMode: "supabase" | "memory";
}

let ledgerMutexChain: Promise<unknown> = Promise.resolve();

function withLedgerLock<T>(task: () => Promise<T>): Promise<T> {
  const run = ledgerMutexChain.then(task, task);
  ledgerMutexChain = run.catch(() => {});
  return run;
}

let memoryLedger: AffiliateLedgerStore = {
  version: 1,
  partners: {},
  attributions: {},
  closings: {},
  payoutSettings: {},
  withdrawals: {},
  teamRelations: {},
  teamDuplications: {},
  teamBonusConfirmations: {},
  monthlyPayrollMarks: {},
  monthlyPayrollRecords: {},
  updatedAtMs: 0,
};

function sanitizePartnerCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 40);
}

function isValidPartnerCode(code: string): boolean {
  return /^[a-z0-9]{2,40}$/.test(code);
}

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
] as const;

export function formatPartnerMemberNumber(
  sequence: number,
  createdAtMs?: number | null
): string {
  const safeSeq =
    typeof sequence === "number" && Number.isFinite(sequence) && sequence >= 1
      ? Math.floor(sequence)
      : 1;
  const seqLabel = String(safeSeq).padStart(3, "0");
  const baseMs =
    typeof createdAtMs === "number" && Number.isFinite(createdAtMs) && createdAtMs > 0
      ? createdAtMs
      : Date.now();
  // Convert to WIB (UTC+7) so Indonesian registration dates align cleanly
  const wibDate = new Date(baseMs + 7 * 60 * 60 * 1000);
  const monthIdx = Math.max(0, Math.min(11, wibDate.getUTCMonth()));
  const year = Math.max(2026, wibDate.getUTCFullYear());
  const romanMonth = ROMAN_MONTHS[monthIdx] || "XII";
  return `${seqLabel}/ITDI/Superlingo-crew/${romanMonth}/${year}`;
}

function readPositiveInt(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return undefined;
}

function getDirectSponsorCodeForPartner(
  ledger: AffiliateLedgerStore,
  partner: AffiliatePartnerRecord
): string {
  const ownCode = sanitizePartnerCode(partner.partnerCode);
  const directCandidate = sanitizePartnerCode(
    partner.referredByCode ||
      partner.teamLeaderCode ||
      (partner.partnerEmail ? ledger.attributions[partner.partnerEmail]?.partnerCode : "")
  );
  if (isValidPartnerCode(directCandidate) && directCandidate !== ownCode) {
    return directCandidate;
  }
  const rel = Object.values(ledger.teamRelations || {}).find(
    (r) =>
      (ownCode && r.memberPartnerCode === ownCode) ||
      (partner.partnerEmail && r.memberEmail && r.memberEmail === partner.partnerEmail) ||
      (partner.partnerUid && r.memberUid && r.memberUid === partner.partnerUid)
  );
  const relLeader = sanitizePartnerCode(rel?.leaderPartnerCode);
  if (isValidPartnerCode(relLeader) && relLeader !== ownCode) {
    return relLeader;
  }
  return "";
}

function resolveSponsorChainLayer(
  ledger: AffiliateLedgerStore,
  partner: AffiliatePartnerRecord,
  layerMemo: Map<string, PartnerLayer>,
  visiting: Set<string>
): {
  layer: PartnerLayer;
  directSponsorCode: string;
  rootLeaderCode: string;
} {
  const code = sanitizePartnerCode(partner.partnerCode);
  if (layerMemo.has(code)) {
    const cached = layerMemo.get(code)!;
    const directSponsorCode = getDirectSponsorCodeForPartner(ledger, partner);
    const rootLeaderCode =
      cached === 1
        ? ""
        : cached === 2
          ? directSponsorCode
          : sanitizePartnerCode(partner.rootLeaderCode) ||
            (directSponsorCode && ledger.partners[directSponsorCode]
              ? getDirectSponsorCodeForPartner(ledger, ledger.partners[directSponsorCode])
              : "");
    return { layer: cached, directSponsorCode, rootLeaderCode };
  }
  if (visiting.has(code)) {
    layerMemo.set(code, 1);
    return { layer: 1, directSponsorCode: "", rootLeaderCode: "" };
  }

  visiting.add(code);
  const directSponsorCode = getDirectSponsorCodeForPartner(ledger, partner);
  if (!directSponsorCode || !ledger.partners[directSponsorCode]) {
    visiting.delete(code);
    layerMemo.set(code, 1);
    return { layer: 1, directSponsorCode: "", rootLeaderCode: "" };
  }

  const sponsor = ledger.partners[directSponsorCode];
  const sponsorChain = resolveSponsorChainLayer(ledger, sponsor, layerMemo, visiting);
  visiting.delete(code);

  if (sponsorChain.layer === 1) {
    layerMemo.set(code, 2);
    return {
      layer: 2,
      directSponsorCode,
      rootLeaderCode: directSponsorCode,
    };
  }

  // Layer 3 cap: anyone registered under Layer 2 (or deeper) stays Layer 3 with NO new SPR code
  const rootLeaderCode =
    sponsorChain.rootLeaderCode ||
    sponsorChain.directSponsorCode ||
    directSponsorCode;
  layerMemo.set(code, 3);
  return {
    layer: 3,
    directSponsorCode,
    rootLeaderCode,
  };
}

export function reconcileAndAssignSprHierarchy(ledger: AffiliateLedgerStore): boolean {
  return ensurePartnerSequenceAssignments(ledger);
}

function ensurePartnerSequenceAssignments(ledger: AffiliateLedgerStore): boolean {
  let changed = false;

  const entries = Object.values(ledger.partners).sort((a, b) => {
    const aTime = a.createdAtMs > 0 ? a.createdAtMs : Number.MAX_SAFE_INTEGER;
    const bTime = b.createdAtMs > 0 ? b.createdAtMs : Number.MAX_SAFE_INTEGER;
    if (aTime !== bTime) return aTime - bTime;
    return a.partnerCode.localeCompare(b.partnerCode);
  });

  // 1. Resolve layer for every partner (strict cap at Layer 3; NO SPR001-01-01)
  const layerMemo = new Map<string, PartnerLayer>();
  const chainByCode = new Map<
    string,
    { layer: PartnerLayer; directSponsorCode: string; rootLeaderCode: string }
  >();
  for (const partner of entries) {
    const chain = resolveSponsorChainLayer(ledger, partner, layerMemo, new Set());
    chainByCode.set(partner.partnerCode, chain);
  }

  // 2. Preserve existing valid Layer 1 SPRxxx numbers first so issued IDs never shift
  const usedLeaderSeqs = new Set<number>();
  const unassignedLeaders: AffiliatePartnerRecord[] = [];

  for (const partner of entries) {
    const chain = chainByCode.get(partner.partnerCode);
    if (!chain || chain.layer !== 1) continue;

    const parsedSeq =
      parseSprLeaderSequence(partner.partnerMemberNumber) ||
      readPositiveInt(partner.sprLeaderSequence);
    if (parsedSeq && !usedLeaderSeqs.has(parsedSeq)) {
      usedLeaderSeqs.add(parsedSeq);
      const memberNum = formatSprLeaderCode(parsedSeq);
      if (
        partner.partnerMemberNumber !== memberNum ||
        partner.sprLeaderSequence !== parsedSeq ||
        partner.partnerSequence !== parsedSeq ||
        partner.partnerLayer !== 1 ||
        partner.commissionRate !== AFFILIATE_TEAM_LEADER_COMMISSION_RATE ||
        partner.commissionEligible !== true
      ) {
        ledger.partners[partner.partnerCode] = {
          ...partner,
          partnerLayer: 1,
          partnerSequence: parsedSeq,
          sprLeaderSequence: parsedSeq,
          sprChildSequence: undefined,
          partnerMemberNumber: memberNum,
          commissionRate: AFFILIATE_TEAM_LEADER_COMMISSION_RATE,
          commissionEligible: true,
          ppDuplicateToUpline: false,
        };
        changed = true;
      }
    } else {
      unassignedLeaders.push(partner);
    }
  }

  let nextLeaderSeq = 1;
  for (const partner of unassignedLeaders) {
    while (usedLeaderSeqs.has(nextLeaderSeq)) {
      nextLeaderSeq += 1;
    }
    usedLeaderSeqs.add(nextLeaderSeq);
    const memberNum = formatSprLeaderCode(nextLeaderSeq);
    ledger.partners[partner.partnerCode] = {
      ...ledger.partners[partner.partnerCode],
      partnerLayer: 1,
      partnerSequence: nextLeaderSeq,
      sprLeaderSequence: nextLeaderSeq,
      sprChildSequence: undefined,
      partnerMemberNumber: memberNum,
      commissionRate: AFFILIATE_TEAM_LEADER_COMMISSION_RATE,
      commissionEligible: true,
      ppDuplicateToUpline: false,
    };
    changed = true;
    nextLeaderSeq += 1;
  }

  // 3. Assign Layer 2 Mitra B numbers: SPR001-01, SPR001-02, ... per leader
  const usedChildSeqsByLeader = new Map<string, Set<number>>();
  const unassignedChildren: Array<{
    partner: AffiliatePartnerRecord;
    leaderCode: string;
    leaderSprCode: string;
  }> = [];

  for (const partner of entries) {
    const chain = chainByCode.get(partner.partnerCode);
    if (!chain || chain.layer !== 2) continue;
    const leaderPartner = ledger.partners[chain.directSponsorCode];
    const leaderSprCode =
      leaderPartner?.partnerMemberNumber && isSprLeaderCode(leaderPartner.partnerMemberNumber)
        ? leaderPartner.partnerMemberNumber
        : formatSprLeaderCode(leaderPartner?.sprLeaderSequence || 1);

    if (!usedChildSeqsByLeader.has(leaderSprCode)) {
      usedChildSeqsByLeader.set(leaderSprCode, new Set());
    }
    const usedChildSet = usedChildSeqsByLeader.get(leaderSprCode)!;

    const parsedChild = parseSprChildSequence(partner.partnerMemberNumber);
    const existingChildSeq =
      parsedChild && parsedChild.leaderSprCode === leaderSprCode
        ? parsedChild.childSeq
        : readPositiveInt(partner.sprChildSequence);

    if (existingChildSeq && !usedChildSet.has(existingChildSeq)) {
      usedChildSet.add(existingChildSeq);
      const memberNum = formatSprChildCode(leaderSprCode, existingChildSeq);
      if (
        partner.partnerMemberNumber !== memberNum ||
        partner.sprChildSequence !== existingChildSeq ||
        partner.partnerLayer !== 2 ||
        partner.referredByCode !== chain.directSponsorCode ||
        partner.rootLeaderCode !== chain.rootLeaderCode ||
        partner.commissionRate !== AFFILIATE_LAYER2_COMMISSION_RATE ||
        partner.commissionEligible !== true
      ) {
        ledger.partners[partner.partnerCode] = {
          ...partner,
          partnerLayer: 2,
          partnerSequence: existingChildSeq,
          sprLeaderSequence: leaderPartner?.sprLeaderSequence,
          sprChildSequence: existingChildSeq,
          partnerMemberNumber: memberNum,
          referredByCode: chain.directSponsorCode,
          referredByUid: leaderPartner?.partnerUid || partner.referredByUid,
          rootLeaderCode: chain.rootLeaderCode,
          rootLeaderId: leaderPartner?.partnerUid || partner.rootLeaderId,
          rootLeaderName: leaderPartner?.partnerName || partner.rootLeaderName,
          teamLeaderCode: chain.directSponsorCode,
          teamLeaderUid: leaderPartner?.partnerUid || partner.teamLeaderUid,
          teamLeaderName: leaderPartner?.partnerName || partner.teamLeaderName,
          commissionRate: AFFILIATE_LAYER2_COMMISSION_RATE,
          commissionEligible: true,
          ppDuplicateToUpline: true,
        };
        changed = true;
      }
    } else {
      unassignedChildren.push({
        partner,
        leaderCode: chain.directSponsorCode,
        leaderSprCode,
      });
    }
  }

  for (const { partner, leaderCode, leaderSprCode } of unassignedChildren) {
    const usedChildSet = usedChildSeqsByLeader.get(leaderSprCode) || new Set<number>();
    usedChildSeqsByLeader.set(leaderSprCode, usedChildSet);
    let nextChildSeq = 1;
    while (usedChildSet.has(nextChildSeq)) {
      nextChildSeq += 1;
    }
    usedChildSet.add(nextChildSeq);
    const leaderPartner = ledger.partners[leaderCode];
    const memberNum = formatSprChildCode(leaderSprCode, nextChildSeq);
    ledger.partners[partner.partnerCode] = {
      ...ledger.partners[partner.partnerCode],
      partnerLayer: 2,
      partnerSequence: nextChildSeq,
      sprLeaderSequence: leaderPartner?.sprLeaderSequence,
      sprChildSequence: nextChildSeq,
      partnerMemberNumber: memberNum,
      referredByCode: leaderCode,
      referredByUid: leaderPartner?.partnerUid || partner.referredByUid,
      rootLeaderCode: leaderCode,
      rootLeaderId: leaderPartner?.partnerUid || partner.rootLeaderId,
      rootLeaderName: leaderPartner?.partnerName || partner.rootLeaderName,
      teamLeaderCode: leaderCode,
      teamLeaderUid: leaderPartner?.partnerUid || partner.teamLeaderUid,
      teamLeaderName: leaderPartner?.partnerName || partner.teamLeaderName,
      commissionRate: AFFILIATE_LAYER2_COMMISSION_RATE,
      commissionEligible: true,
      ppDuplicateToUpline: true,
    };
    changed = true;
  }

  // 4. Layer 3 (Pendaftar C under Mitra B): NO SPR001-01-01 code; store audit trail only
  for (const partner of entries) {
    const chain = chainByCode.get(partner.partnerCode);
    if (!chain || chain.layer !== 3) continue;
    const directSponsor = ledger.partners[chain.directSponsorCode];
    const rootLeader = ledger.partners[chain.rootLeaderCode];
    const rootId = rootLeader?.partnerUid || directSponsor?.rootLeaderId || "";
    const rootName = rootLeader?.partnerName || directSponsor?.rootLeaderName || chain.rootLeaderCode;

    if (
      partner.partnerLayer !== 3 ||
      Boolean(partner.partnerMemberNumber) ||
      partner.referredByCode !== chain.directSponsorCode ||
      partner.rootLeaderCode !== chain.rootLeaderCode ||
      partner.rootLeaderId !== rootId ||
      partner.commissionEligible !== false ||
      partner.ppDuplicateToUpline !== true ||
      partner.commissionRate !== 0
    ) {
      ledger.partners[partner.partnerCode] = {
        ...partner,
        partnerLayer: 3,
        partnerSequence: undefined,
        sprLeaderSequence: undefined,
        sprChildSequence: undefined,
        partnerMemberNumber: undefined,
        referredByCode: chain.directSponsorCode,
        referredByUid: directSponsor?.partnerUid || partner.referredByUid,
        rootLeaderCode: chain.rootLeaderCode,
        rootLeaderId: rootId,
        rootLeaderName: rootName,
        teamLeaderCode: chain.directSponsorCode,
        teamLeaderUid: directSponsor?.partnerUid || partner.teamLeaderUid,
        teamLeaderName: directSponsor?.partnerName || partner.teamLeaderName,
        commissionRate: 0,
        commissionEligible: false,
        ppDuplicateToUpline: true,
      };
      changed = true;
    }
  }

  return changed;
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function maskBuyerLabel(rawName?: string, rawEmail?: string): string {
  const cleanName = (rawName || "").trim();
  if (cleanName.length >= 2) {
    const first = cleanName.split(/\s+/)[0] || cleanName;
    if (first.length <= 2) return `${first[0]}***`;
    return `${first.slice(0, 2)}***${first.slice(-1)}`;
  }
  const emailUser = (rawEmail || "").split("@")[0]?.trim() || "";
  if (emailUser.length >= 2) {
    return `${emailUser.slice(0, 2)}***`;
  }
  return "Member Premium";
}

function resolvePlanFromDurationOrId(params: {
  planId?: string | null;
  durationDays?: number;
}): {
  planId: MayarPlanId;
  planLabel: string;
  planPriceIdr: number;
  commissionIdr: number;
} {
  let planId: MayarPlanId = "30_days";
  if (
    params.planId === "30_days" ||
    params.planId === "60_days" ||
    params.planId === "90_days" ||
    params.planId === "180_days" ||
    params.planId === "365_days" ||
    params.planId === "family_30_days" ||
    params.planId === "test_1_day"
  ) {
    planId = params.planId;
  } else if (typeof params.durationDays === "number" && Number.isFinite(params.durationDays)) {
    const days = Math.round(params.durationDays);
    if (days >= 365) planId = "365_days";
    else if (days >= 180) planId = "180_days";
    else if (days >= 90) planId = "90_days";
    else if (days >= 60) planId = "60_days";
    else if (days === 1) planId = "test_1_day";
    else planId = "30_days";
  }

  const plan = getMayarPlan(planId);
  const priceIdr = Math.max(0, Math.round(plan.priceIdr || 0));
  const commissionIdr = Math.round((priceIdr * AFFILIATE_DEFAULT_COMMISSION_RATE) / 100);
  return {
    planId: plan.id,
    planLabel: plan.label.slice(0, 80),
    planPriceIdr: priceIdr,
    commissionIdr,
  };
}

function decodeJwtRole(jwt: string): string {
  try {
    const parts = jwt.trim().split(".");
    if (parts.length !== 3) return "";
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const jsonStr = atob(padded);
    const parsed = JSON.parse(jsonStr) as { role?: unknown };
    return typeof parsed.role === "string" ? parsed.role.trim().toLowerCase() : "";
  } catch {
    return "";
  }
}

function getSupabaseConfig(env: AffiliateEnv): {
  configured: boolean;
  baseUrl: string;
  serviceKey: string;
  keyRole: string;
  usersTable: string;
  emailCol: string;
} {
  const safeUrl = isSafeOutboundWebhookUrl(env.SUPABASE_URL);
  const serviceKey = resolveSupabaseApiKey(env);
  const usersTable = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(
    (env.SUPABASE_USERS_TABLE || "").trim()
  )
    ? (env.SUPABASE_USERS_TABLE || "").trim()
    : "users";
  const emailCol = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(
    (env.SUPABASE_EMAIL_COLUMN || "").trim()
  )
    ? (env.SUPABASE_EMAIL_COLUMN || "").trim()
    : "email";

  return {
    configured: Boolean(safeUrl && serviceKey),
    baseUrl: safeUrl ? safeUrl.replace(/\/+$/, "") : "",
    serviceKey,
    keyRole: decodeJwtRole(serviceKey),
    usersTable,
    emailCol,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseTimestampMs(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === "string" && raw.trim()) {
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 1e12 ? asNum * 1000 : asNum;
    }
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 0;
}

function isMissingTableResponse(status: number, errText: string): boolean {
  const lower = errText.toLowerCase();
  return (
    status === 404 ||
    errText.includes("PGRST205") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache") ||
    lower.includes("does not exist")
  );
}

const resolvedAffiliateUsersTableCache = new Map<
  string,
  { tableName: string | null; checkedAtMs: number }
>();

async function resolveAvailableSupabaseUsersTable(
  sb: ReturnType<typeof getSupabaseConfig>
): Promise<string | null> {
  if (!sb.configured) return null;
  const cacheKey = `${sb.baseUrl}::${sb.usersTable}`;
  const cached = resolvedAffiliateUsersTableCache.get(cacheKey);
  if (cached && cached.tableName && Date.now() - cached.checkedAtMs < 60_000) {
    return cached.tableName;
  }

  const candidates = Array.from(
    new Set([sb.usersTable, "users", "profiles", "subscribers"])
  );
  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  for (const candidate of candidates) {
    try {
      const res = await fetchWithTimeout(
        `${sb.baseUrl}/rest/v1/${candidate}?select=${sb.emailCol}&limit=1`,
        { method: "GET", headers },
        2500
      );
      if (res.ok) {
        resolvedAffiliateUsersTableCache.set(cacheKey, {
          tableName: candidate,
          checkedAtMs: Date.now(),
        });
        return candidate;
      }
      const errText = await res.text().catch(() => "");
      if (!isMissingTableResponse(res.status, errText)) {
        return candidate;
      }
    } catch {
      // try next table
    }
  }

  return null;
}

async function ensureSupabaseAuthUserId(params: {
  baseUrl: string;
  serviceKey: string;
  email: string;
  name?: string;
}): Promise<string | null> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !isValidEmail(cleanEmail)) return null;

  const authHeaders: Record<string, string> = {
    apikey: params.serviceKey,
    Authorization: `Bearer ${params.serviceKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  try {
    const listUrl = `${params.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(
      cleanEmail
    )}&page=1&per_page=20`;
    const listRes = await fetchWithTimeout(listUrl, { method: "GET", headers: authHeaders }, 3000);
    if (listRes.ok) {
      const data = (await listRes.json().catch(() => null)) as {
        users?: Array<{ id?: string; email?: string }>;
      } | null;
      const match = (data?.users || []).find(
        (u) => typeof u.email === "string" && u.email.trim().toLowerCase() === cleanEmail && u.id
      );
      if (match?.id) return match.id;
    }

    const createRes = await fetchWithTimeout(
      `${params.baseUrl}/auth/v1/admin/users`,
      {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          email: cleanEmail,
          email_confirm: true,
          user_metadata: params.name ? { full_name: params.name, name: params.name } : undefined,
        }),
      },
      3000
    );
    if (createRes.ok) {
      const created = (await createRes.json().catch(() => null)) as {
        id?: string;
        user?: { id?: string };
      } | null;
      return created?.id || created?.user?.id || null;
    }
  } catch {
    // ignore Auth lookup/create error
  }
  return null;
}

function stripMissingColumnFromBody(
  body: Record<string, unknown>,
  errorText: string,
  requiredKeys: string[]
): Record<string, unknown> | null {
  const normalizedError = errorText.replace(/\\"/g, '"');
  const next = { ...body };
  let removed = false;
  for (const key of Object.keys(next)) {
    if (requiredKeys.includes(key)) continue;
    const singleQuoteMatch = normalizedError.includes(`'${key}'`);
    const doubleQuoteMatch = normalizedError.includes(`"${key}"`);
    const dotMatch = normalizedError.includes(`.${key}`);
    const plainMatch = new RegExp(`\\b${key}\\b`, "i").test(normalizedError);
    if (singleQuoteMatch || doubleQuoteMatch || dotMatch || plainMatch) {
      delete next[key];
      removed = true;
    }
  }
  return removed ? next : null;
}

function applyNotNullFallbackToBody(
  body: Record<string, unknown>,
  errorText: string
): Record<string, unknown> | null {
  const normalizedError = errorText.replace(/\\"/g, '"');
  const lower = normalizedError.toLowerCase();
  if (!lower.includes("23502") && !lower.includes("null value in column") && !lower.includes("not-null")) {
    return null;
  }
  const next = { ...body };
  let updated = false;
  if (
    (lower.includes('"id"') || lower.includes("'id'") || /\bcolumn\s+"?id"?\b/i.test(normalizedError)) &&
    !next.id
  ) {
    next.id = crypto.randomUUID();
    updated = true;
  }
  if (
    (lower.includes('"full_name"') ||
      lower.includes("'full_name'") ||
      /\bcolumn\s+"?full_name"?\b/i.test(normalizedError)) &&
    !next.full_name
  ) {
    next.full_name = typeof next.name === "string" && next.name ? next.name : "Superlingo Affiliate";
    updated = true;
  }
  if (
    (lower.includes('"name"') ||
      lower.includes("'name'") ||
      /\bcolumn\s+"?name"?\b/i.test(normalizedError)) &&
    !next.name
  ) {
    next.name = typeof next.full_name === "string" && next.full_name ? next.full_name : "Superlingo Affiliate";
    updated = true;
  }
  if (
    (lower.includes('"role"') || lower.includes("'role'") || /\bcolumn\s+"?role"?\b/i.test(normalizedError)) &&
    !next.role
  ) {
    next.role = "user";
    updated = true;
  }
  if (
    (lower.includes('"updated_at"') ||
      lower.includes("'updated_at'") ||
      /\bcolumn\s+"?updated_at"?\b/i.test(normalizedError)) &&
    !next.updated_at
  ) {
    next.updated_at = new Date().toISOString();
    updated = true;
  }
  if (
    (lower.includes('"created_at"') ||
      lower.includes("'created_at'") ||
      /\bcolumn\s+"?created_at"?\b/i.test(normalizedError)) &&
    !next.created_at
  ) {
    next.created_at = new Date().toISOString();
    updated = true;
  }
  return updated ? next : null;
}

async function resilientSupabaseWrite(params: {
  url: string;
  method: "PATCH" | "POST";
  headers: Record<string, string>;
  body: Record<string, unknown>;
  requiredKeys?: string[];
  fkContext?: {
    baseUrl: string;
    serviceKey: string;
    email: string;
    name?: string;
  };
}): Promise<Response> {
  let payload = { ...params.body };
  const requiredKeys = params.requiredKeys || [];
  const maxAttempts = Object.keys(payload).length + 8;
  let resolvedFkAuthId = false;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await fetchWithTimeout(params.url, {
      method: params.method,
      headers: params.headers,
      body: JSON.stringify(payload),
    });

    if (res.ok) return res;
    if (res.status !== 400 && res.status !== 404 && res.status !== 409 && res.status !== 422) {
      return res;
    }

    const errText = await res.clone().text().catch(() => "");
    const lowerErr = errText.toLowerCase();

    if (
      !resolvedFkAuthId &&
      params.fkContext &&
      (errText.includes("23503") || lowerErr.includes("foreign key constraint"))
    ) {
      resolvedFkAuthId = true;
      const authUid = await ensureSupabaseAuthUserId(params.fkContext);
      if (authUid) {
        payload = { ...payload, id: authUid };
        continue;
      }
    }

    if (res.status === 409) {
      return res;
    }

    const notNullFixed = applyNotNullFallbackToBody(payload, errText);
    if (notNullFixed) {
      payload = notNullFixed;
      continue;
    }

    if (
      !errText.includes("PGRST204") &&
      !errText.includes("42703") &&
      !lowerErr.includes("column") &&
      !lowerErr.includes("schema cache")
    ) {
      return res;
    }

    const stripped = stripMissingColumnFromBody(payload, errText, requiredKeys);
    if (!stripped || Object.keys(stripped).length === 0) {
      return res;
    }
    payload = stripped;
  }

  return fetchWithTimeout(params.url, {
    method: params.method,
    headers: params.headers,
    body: JSON.stringify(payload),
  });
}

function sanitizeLedgerPayload(raw: unknown): AffiliateLedgerStore {
  const base: AffiliateLedgerStore = {
    version: 1,
    partners: {},
    attributions: {},
    closings: {},
    payoutSettings: {},
    withdrawals: {},
    teamRelations: {},
    teamDuplications: {},
    teamBonusConfirmations: {},
    monthlyPayrollMarks: {},
    monthlyPayrollRecords: {},
    updatedAtMs: 0,
  };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  if (obj.partners && typeof obj.partners === "object") {
    for (const [key, val] of Object.entries(obj.partners as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliatePartnerRecord>;
      const code = sanitizePartnerCode(rec.partnerCode || key);
      if (!isValidPartnerCode(code)) continue;
      const seq = readPositiveInt(rec.partnerSequence);
      const sprLeaderSeq = readPositiveInt(rec.sprLeaderSequence);
      const sprChildSeq = readPositiveInt(rec.sprChildSequence);
      const memberNum =
        typeof rec.partnerMemberNumber === "string" && rec.partnerMemberNumber.trim()
          ? rec.partnerMemberNumber.trim().slice(0, 80)
          : undefined;
      const leaderCode = sanitizePartnerCode(rec.teamLeaderCode);
      const referredByCode = sanitizePartnerCode(rec.referredByCode);
      const rootLeaderCode = sanitizePartnerCode(rec.rootLeaderCode);
      const partnerLayer: PartnerLayer | undefined =
        rec.partnerLayer === 1 || rec.partnerLayer === 2 || rec.partnerLayer === 3
          ? rec.partnerLayer
          : undefined;
      const commissionRate =
        typeof rec.commissionRate === "number" &&
        (rec.commissionRate === 0 ||
          rec.commissionRate === AFFILIATE_LAYER2_COMMISSION_RATE ||
          rec.commissionRate === AFFILIATE_TEAM_LEADER_COMMISSION_RATE)
          ? rec.commissionRate
          : AFFILIATE_DEFAULT_COMMISSION_RATE;
      base.partners[code] = {
        partnerCode: code,
        partnerUid: typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "",
        partnerEmail: normalizeEmail(rec.partnerEmail),
        ...(typeof rec.partnerWhatsapp === "string" && isValidWhatsApp628(rec.partnerWhatsapp)
          ? { partnerWhatsapp: rec.partnerWhatsapp.trim() }
          : extractWhatsAppFromInternalEmail(normalizeEmail(rec.partnerEmail))
            ? { partnerWhatsapp: extractWhatsAppFromInternalEmail(normalizeEmail(rec.partnerEmail)) }
            : {}),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : code,
        ...(seq ? { partnerSequence: seq } : {}),
        ...(sprLeaderSeq ? { sprLeaderSequence: sprLeaderSeq } : {}),
        ...(sprChildSeq ? { sprChildSequence: sprChildSeq } : {}),
        ...(memberNum ? { partnerMemberNumber: memberNum } : {}),
        ...(partnerLayer ? { partnerLayer } : {}),
        ...(isValidPartnerCode(referredByCode) && referredByCode !== code
          ? { referredByCode }
          : {}),
        ...(typeof rec.referredByUid === "string" && rec.referredByUid.trim()
          ? { referredByUid: rec.referredByUid.trim().slice(0, 128) }
          : {}),
        ...(typeof rec.rootLeaderId === "string" && rec.rootLeaderId.trim()
          ? { rootLeaderId: rec.rootLeaderId.trim().slice(0, 128) }
          : {}),
        ...(isValidPartnerCode(rootLeaderCode) && rootLeaderCode !== code
          ? { rootLeaderCode }
          : {}),
        ...(typeof rec.rootLeaderName === "string" && rec.rootLeaderName.trim()
          ? { rootLeaderName: rec.rootLeaderName.trim().slice(0, 100) }
          : {}),
        ...(typeof rec.commissionEligible === "boolean"
          ? { commissionEligible: rec.commissionEligible }
          : {}),
        ...(typeof rec.ppDuplicateToUpline === "boolean"
          ? { ppDuplicateToUpline: rec.ppDuplicateToUpline }
          : {}),
        ...(isValidPartnerCode(leaderCode) && leaderCode !== code
          ? {
              teamLeaderCode: leaderCode,
              ...(typeof rec.teamLeaderUid === "string" && rec.teamLeaderUid.trim()
                ? { teamLeaderUid: rec.teamLeaderUid.trim().slice(0, 128) }
                : {}),
              ...(typeof rec.teamLeaderName === "string" && rec.teamLeaderName.trim()
                ? { teamLeaderName: rec.teamLeaderName.trim().slice(0, 100) }
                : {}),
            }
          : {}),
        active: rec.active !== false,
        commissionRate,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : 0,
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : 0,
      };
    }
  }

  if (obj.attributions && typeof obj.attributions === "object") {
    for (const [key, val] of Object.entries(obj.attributions as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateAttributionRecord>;
      const buyerEmail = normalizeEmail(rec.buyerEmail || key);
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) continue;
      base.attributions[buyerEmail] = {
        buyerEmail,
        ...(typeof rec.buyerWhatsapp === "string" && isValidWhatsApp628(rec.buyerWhatsapp)
          ? { buyerWhatsapp: rec.buyerWhatsapp.trim() }
          : extractWhatsAppFromInternalEmail(buyerEmail)
            ? { buyerWhatsapp: extractWhatsAppFromInternalEmail(buyerEmail) }
            : {}),
        buyerUid: typeof rec.buyerUid === "string" ? rec.buyerUid.trim().slice(0, 128) : "",
        buyerName:
          typeof rec.buyerName === "string" ? rec.buyerName.trim().slice(0, 100) : "",
        partnerCode,
        pendingPlanId: rec.pendingPlanId,
        pendingOrderRef:
          typeof rec.pendingOrderRef === "string"
            ? rec.pendingOrderRef.trim().slice(0, 100)
            : undefined,
        capturedAtMs: typeof rec.capturedAtMs === "number" ? rec.capturedAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
      };
    }
  }

  if (obj.closings && typeof obj.closings === "object") {
    for (const [key, val] of Object.entries(obj.closings as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateServerClosingRecord>;
      const buyerEmail = normalizeEmail(rec.buyerEmail || key);
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) continue;
      const pricing = resolvePlanFromDurationOrId({ planId: rec.planId });
      const priceIdr =
        typeof rec.planPriceIdr === "number" && rec.planPriceIdr > 0
          ? Math.round(rec.planPriceIdr)
          : pricing.planPriceIdr;
      const savedLayer: PartnerLayer | undefined =
        rec.partnerLayer === 1 || rec.partnerLayer === 2 || rec.partnerLayer === 3
          ? rec.partnerLayer
          : undefined;
      const savedRate =
        typeof rec.commissionRate === "number" &&
        (rec.commissionRate === 0 ||
          rec.commissionRate === AFFILIATE_LAYER2_COMMISSION_RATE ||
          rec.commissionRate === AFFILIATE_TEAM_LEADER_COMMISSION_RATE)
          ? rec.commissionRate
          : AFFILIATE_DEFAULT_COMMISSION_RATE;
      const commissionIdr =
        typeof rec.commissionIdr === "number" && rec.commissionIdr >= 0
          ? Math.round(rec.commissionIdr)
          : Math.round((priceIdr * savedRate) / 100);
      const createdAtMs = typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now();
      const approvedAtMs = typeof rec.approvedAtMs === "number" ? rec.approvedAtMs : Date.now();
      const orderRef =
        typeof rec.orderRef === "string" && rec.orderRef.trim()
          ? rec.orderRef.trim().slice(0, 100)
          : "ADM-ACTIVATE";
      const planLabel =
        typeof rec.planLabel === "string" && rec.planLabel.trim()
          ? rec.planLabel.trim().slice(0, 80)
          : pricing.planLabel;
      const ppCalc =
        typeof rec.ppValue === "number" && Number.isFinite(rec.ppValue) && rec.ppValue > 0
          ? {
              ppValue: roundPp(rec.ppValue),
              isPromoBlast2027: Boolean(rec.isPromoBlast2027),
              promoCode:
                typeof rec.promoCode === "string" && rec.promoCode.trim()
                  ? rec.promoCode.trim().slice(0, 40)
                  : undefined,
            }
          : calculateTransactionPp({
              planId: pricing.planId,
              promoCode: rec.promoCode,
              isPromoBlast2027: rec.isPromoBlast2027,
              createdAtMs,
              approvedAtMs,
              planLabel,
              orderRef,
            });
      const referredByCode = sanitizePartnerCode(rec.referredByCode);
      const rootLeaderCode = sanitizePartnerCode(rec.rootLeaderCode);

      base.closings[buyerEmail] = {
        id:
          typeof rec.id === "string" && rec.id.trim()
            ? rec.id.trim().slice(0, 80)
            : `aff_${buyerEmail}`,
        buyerEmail,
        buyerUid: typeof rec.buyerUid === "string" ? rec.buyerUid.trim().slice(0, 128) : "",
        buyerLabel:
          typeof rec.buyerLabel === "string" && rec.buyerLabel.trim()
            ? rec.buyerLabel.trim().slice(0, 60)
            : maskBuyerLabel(undefined, buyerEmail),
        partnerCode,
        partnerUid: typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "",
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : partnerCode,
        ...(typeof rec.partnerMemberNumber === "string" && rec.partnerMemberNumber.trim()
          ? { partnerMemberNumber: rec.partnerMemberNumber.trim().slice(0, 80) }
          : {}),
        ...(savedLayer ? { partnerLayer: savedLayer } : {}),
        ...(isValidPartnerCode(referredByCode) ? { referredByCode } : {}),
        ...(typeof rec.rootLeaderId === "string" && rec.rootLeaderId.trim()
          ? { rootLeaderId: rec.rootLeaderId.trim().slice(0, 128) }
          : {}),
        ...(isValidPartnerCode(rootLeaderCode) ? { rootLeaderCode } : {}),
        ...(typeof rec.commissionEligible === "boolean"
          ? { commissionEligible: rec.commissionEligible }
          : {}),
        ...(typeof rec.uplineCommissionEligible === "boolean"
          ? { uplineCommissionEligible: rec.uplineCommissionEligible }
          : {}),
        ...(typeof rec.ppDuplicateToUpline === "boolean"
          ? { ppDuplicateToUpline: rec.ppDuplicateToUpline }
          : {}),
        ppValue: ppCalc.ppValue,
        ...(ppCalc.promoCode ? { promoCode: ppCalc.promoCode } : {}),
        isPromoBlast2027: ppCalc.isPromoBlast2027,
        planId: pricing.planId,
        planLabel,
        planPriceIdr: priceIdr,
        commissionRate: savedRate,
        commissionIdr,
        status: "approved",
        source: "admin_activate",
        orderRef,
        createdAtMs,
        approvedAtMs,
      };
    }
  }

  if (obj.payoutSettings && typeof obj.payoutSettings === "object") {
    for (const [key, val] of Object.entries(obj.payoutSettings as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliatePayoutSettingRecord>;
      const uid =
        typeof rec.partnerUid === "string" && rec.partnerUid.trim()
          ? rec.partnerUid.trim().slice(0, 128)
          : key.trim().slice(0, 128);
      if (!uid) continue;
      const payoutType: AffiliatePayoutType = rec.payoutType === "ewallet" ? "ewallet" : "bank";
      const providerName =
        typeof rec.providerName === "string" ? rec.providerName.trim().slice(0, 40) : "";
      const accountNumber =
        typeof rec.accountNumber === "string" ? rec.accountNumber.trim().slice(0, 40) : "";
      const accountHolderName =
        typeof rec.accountHolderName === "string"
          ? rec.accountHolderName.trim().slice(0, 100)
          : "";
      if (providerName.length < 2 || accountNumber.length < 5 || accountHolderName.length < 2) {
        continue;
      }
      base.payoutSettings[uid] = {
        partnerUid: uid,
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerCode: sanitizePartnerCode(rec.partnerCode),
        payoutType,
        providerName,
        accountNumber,
        accountHolderName,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
      };
    }
  }

  if (obj.withdrawals && typeof obj.withdrawals === "object") {
    for (const [key, val] of Object.entries(obj.withdrawals as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateWithdrawalRecord>;
      const id =
        typeof rec.id === "string" && rec.id.trim()
          ? rec.id.trim().slice(0, 80)
          : key.trim().slice(0, 80);
      const partnerUid =
        typeof rec.partnerUid === "string" ? rec.partnerUid.trim().slice(0, 128) : "";
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      const amountIdr =
        typeof rec.amountIdr === "number" && Number.isFinite(rec.amountIdr)
          ? Math.round(rec.amountIdr)
          : 0;
      if (!id || !partnerUid || amountIdr < 10000) continue;
      const status: AffiliateWithdrawalStatus =
        rec.status === "processing" ||
        rec.status === "completed" ||
        rec.status === "rejected"
          ? rec.status
          : "pending_admin";
      base.withdrawals[id] = {
        id,
        partnerUid,
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : partnerCode || "Mitra Superlingo",
        partnerCode,
        ...(typeof rec.partnerMemberNumber === "string" && rec.partnerMemberNumber.trim()
          ? { partnerMemberNumber: rec.partnerMemberNumber.trim().slice(0, 80) }
          : {}),
        ...(rec.partnerLayer === 1 || rec.partnerLayer === 2 || rec.partnerLayer === 3
          ? { partnerLayer: rec.partnerLayer }
          : {}),
        payoutType: rec.payoutType === "ewallet" ? "ewallet" : "bank",
        providerName:
          typeof rec.providerName === "string" ? rec.providerName.trim().slice(0, 40) : "",
        accountNumber:
          typeof rec.accountNumber === "string" ? rec.accountNumber.trim().slice(0, 40) : "",
        accountHolderName:
          typeof rec.accountHolderName === "string"
            ? rec.accountHolderName.trim().slice(0, 100)
            : "",
        amountIdr,
        status,
        partnerNote:
          typeof rec.partnerNote === "string" && rec.partnerNote.trim()
            ? rec.partnerNote.trim().slice(0, 200)
            : undefined,
        adminNote:
          typeof rec.adminNote === "string" && rec.adminNote.trim()
            ? rec.adminNote.trim().slice(0, 200)
            : undefined,
        createdAtMs: typeof rec.createdAtMs === "number" ? rec.createdAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" ? rec.updatedAtMs : Date.now(),
        processedAtMs:
          typeof rec.processedAtMs === "number" && rec.processedAtMs > 0
            ? rec.processedAtMs
            : undefined,
      };
    }
  }

  if (obj.teamRelations && typeof obj.teamRelations === "object") {
    for (const [key, val] of Object.entries(obj.teamRelations as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateTeamRelationRecord>;
      const leaderCode = sanitizePartnerCode(rec.leaderPartnerCode);
      const memberEmail = normalizeEmail(rec.memberEmail);
      const memberUid = typeof rec.memberUid === "string" ? rec.memberUid.trim().slice(0, 128) : "";
      const memberPartnerCode = sanitizePartnerCode(rec.memberPartnerCode);
      const memberKey =
        (typeof rec.memberKey === "string" && rec.memberKey.trim()) ||
        memberEmail ||
        (memberUid ? `uid:${memberUid}` : "") ||
        (isValidPartnerCode(memberPartnerCode) ? `code:${memberPartnerCode}` : "") ||
        key.trim();
      if (!memberKey || !isValidPartnerCode(leaderCode)) continue;
      if (isValidPartnerCode(memberPartnerCode) && memberPartnerCode === leaderCode) continue;
      base.teamRelations![memberKey] = {
        memberKey: memberKey.slice(0, 200),
        memberEmail: isValidEmail(memberEmail) ? memberEmail : "",
        ...(typeof rec.memberWhatsapp === "string" && isValidWhatsApp628(rec.memberWhatsapp)
          ? { memberWhatsapp: rec.memberWhatsapp.trim() }
          : extractWhatsAppFromInternalEmail(memberEmail)
            ? { memberWhatsapp: extractWhatsAppFromInternalEmail(memberEmail) }
            : {}),
        memberUid,
        memberName:
          typeof rec.memberName === "string" && rec.memberName.trim()
            ? rec.memberName.trim().slice(0, 100)
            : memberPartnerCode || memberEmail || "Mitra Tim",
        memberPartnerCode: isValidPartnerCode(memberPartnerCode) ? memberPartnerCode : "",
        leaderPartnerCode: leaderCode,
        leaderUid: typeof rec.leaderUid === "string" ? rec.leaderUid.trim().slice(0, 128) : "",
        leaderEmail: normalizeEmail(rec.leaderEmail),
        leaderName:
          typeof rec.leaderName === "string" && rec.leaderName.trim()
            ? rec.leaderName.trim().slice(0, 100)
            : leaderCode,
        lockedAtMs: typeof rec.lockedAtMs === "number" && rec.lockedAtMs > 0 ? rec.lockedAtMs : Date.now(),
        updatedAtMs: typeof rec.updatedAtMs === "number" && rec.updatedAtMs > 0 ? rec.updatedAtMs : Date.now(),
        source:
          rec.source === "partner_activation" || rec.source === "discovery"
            ? rec.source
            : "referral_attribution",
        ...(isValidPartnerCode(sanitizePartnerCode(rec.referredByCode))
          ? { referredByCode: sanitizePartnerCode(rec.referredByCode) }
          : {}),
        ...(typeof rec.rootLeaderId === "string" && rec.rootLeaderId.trim()
          ? { rootLeaderId: rec.rootLeaderId.trim().slice(0, 128) }
          : {}),
        ...(isValidPartnerCode(sanitizePartnerCode(rec.rootLeaderCode))
          ? { rootLeaderCode: sanitizePartnerCode(rec.rootLeaderCode) }
          : {}),
        ...(typeof rec.rootLeaderName === "string" && rec.rootLeaderName.trim()
          ? { rootLeaderName: rec.rootLeaderName.trim().slice(0, 100) }
          : {}),
        ...(rec.partnerLayer === 1 || rec.partnerLayer === 2 || rec.partnerLayer === 3
          ? { partnerLayer: rec.partnerLayer }
          : {}),
        ...(typeof rec.commissionEligible === "boolean"
          ? { commissionEligible: rec.commissionEligible }
          : {}),
        ...(typeof rec.ppDuplicateToUpline === "boolean"
          ? { ppDuplicateToUpline: rec.ppDuplicateToUpline }
          : {}),
      };
    }
  }

  if (obj.teamDuplications && typeof obj.teamDuplications === "object") {
    for (const [key, val] of Object.entries(obj.teamDuplications as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateTeamDuplicationRecord>;
      const id = (typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : key.trim()).slice(0, 120);
      const memberPartnerCode = sanitizePartnerCode(rec.memberPartnerCode);
      const leaderPartnerCode = sanitizePartnerCode(rec.leaderPartnerCode);
      if (!id || !isValidPartnerCode(memberPartnerCode) || !isValidPartnerCode(leaderPartnerCode)) continue;
      if (memberPartnerCode === leaderPartnerCode) continue;
      const pricing = resolvePlanFromDurationOrId({ planId: rec.planId });
      const priceIdr =
        typeof rec.planPriceIdr === "number" && rec.planPriceIdr > 0
          ? Math.round(rec.planPriceIdr)
          : pricing.planPriceIdr;
      const commissionEligible = rec.commissionEligible !== false;
      const memberCommissionIdr =
        typeof rec.memberCommissionIdr === "number" && rec.memberCommissionIdr >= 0
          ? Math.round(rec.memberCommissionIdr)
          : commissionEligible
            ? Math.round((priceIdr * AFFILIATE_DEFAULT_COMMISSION_RATE) / 100)
            : 0;
      const ppValue =
        typeof rec.ppValue === "number" && Number.isFinite(rec.ppValue) && rec.ppValue > 0
          ? roundPp(rec.ppValue)
          : STANDARD_PP_VALUE;
      base.teamDuplications![id] = {
        id,
        sourceClosingId:
          typeof rec.sourceClosingId === "string" ? rec.sourceClosingId.trim().slice(0, 100) : id,
        sourceOrderRef:
          typeof rec.sourceOrderRef === "string" && rec.sourceOrderRef.trim()
            ? rec.sourceOrderRef.trim().slice(0, 100)
            : "ADM-ACTIVATE",
        buyerEmail: normalizeEmail(rec.buyerEmail),
        buyerLabel:
          typeof rec.buyerLabel === "string" && rec.buyerLabel.trim()
            ? rec.buyerLabel.trim().slice(0, 80)
            : maskBuyerLabel(undefined, normalizeEmail(rec.buyerEmail)),
        memberPartnerCode,
        ...(typeof rec.memberNumber === "string" && rec.memberNumber.trim()
          ? { memberNumber: rec.memberNumber.trim().slice(0, 80) }
          : {}),
        memberUid: typeof rec.memberUid === "string" ? rec.memberUid.trim().slice(0, 128) : "",
        memberName:
          typeof rec.memberName === "string" && rec.memberName.trim()
            ? rec.memberName.trim().slice(0, 100)
            : memberPartnerCode,
        leaderPartnerCode,
        leaderUid: typeof rec.leaderUid === "string" ? rec.leaderUid.trim().slice(0, 128) : "",
        planId: pricing.planId,
        planLabel:
          typeof rec.planLabel === "string" && rec.planLabel.trim()
            ? rec.planLabel.trim().slice(0, 80)
            : pricing.planLabel,
        planPriceIdr: priceIdr,
        memberCommissionIdr,
        ppValue,
        ppDuplicateToUpline: rec.ppDuplicateToUpline !== false,
        commissionEligible,
        isPromoBlast2027: Boolean(rec.isPromoBlast2027),
        ...(typeof rec.promoCode === "string" && rec.promoCode.trim()
          ? { promoCode: rec.promoCode.trim().slice(0, 40) }
          : {}),
        layerDepth: rec.layerDepth === 2 ? 2 : 1,
        approvedAtMs: typeof rec.approvedAtMs === "number" && rec.approvedAtMs > 0 ? rec.approvedAtMs : Date.now(),
        duplicatedAtMs:
          typeof rec.duplicatedAtMs === "number" && rec.duplicatedAtMs > 0 ? rec.duplicatedAtMs : Date.now(),
      };
    }
  }

  if (obj.teamBonusConfirmations && typeof obj.teamBonusConfirmations === "object") {
    for (const [key, val] of Object.entries(obj.teamBonusConfirmations as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateTeamBonusConfirmationRecord>;
      const leaderCode = sanitizePartnerCode(rec.leaderPartnerCode);
      if (!isValidPartnerCode(leaderCode) || !isValidTeamTierId(rec.tierId)) continue;
      const tier = getTeamTierById(rec.tierId);
      const confirmedAtMs =
        typeof rec.confirmedAtMs === "number" && rec.confirmedAtMs > 0 ? rec.confirmedAtMs : Date.now();
      const periodKey = isValidMonthKey(rec.periodKey)
        ? rec.periodKey
        : getWibMonthKey(confirmedAtMs);
      const id = makeTeamBonusConfirmationId(leaderCode, rec.tierId, periodKey);
      base.teamBonusConfirmations![id] = {
        id: (typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : key.trim()) || id,
        periodKey,
        leaderPartnerCode: leaderCode,
        leaderUid: typeof rec.leaderUid === "string" ? rec.leaderUid.trim().slice(0, 128) : "",
        leaderEmail: normalizeEmail(rec.leaderEmail),
        leaderName:
          typeof rec.leaderName === "string" && rec.leaderName.trim()
            ? rec.leaderName.trim().slice(0, 100)
            : leaderCode,
        tierId: rec.tierId,
        tierName: typeof rec.tierName === "string" && rec.tierName.trim() ? rec.tierName.trim().slice(0, 80) : tier.name,
        bonusAmountIdr:
          typeof rec.bonusAmountIdr === "number" && rec.bonusAmountIdr >= 0
            ? Math.round(rec.bonusAmountIdr)
            : tier.bonusAmountIdr,
        confirmedAtMs,
        confirmedBy:
          typeof rec.confirmedBy === "string" && rec.confirmedBy.trim()
            ? rec.confirmedBy.trim().slice(0, 80)
            : "Admin",
        ...(typeof rec.note === "string" && rec.note.trim() ? { note: rec.note.trim().slice(0, 200) } : {}),
      };
    }
  }

  if (obj.monthlyPayrollMarks && typeof obj.monthlyPayrollMarks === "object") {
    for (const [key, val] of Object.entries(obj.monthlyPayrollMarks as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateMonthlyPayrollMarkRecord>;
      const periodKey = isValidMonthKey(rec.periodKey) ? rec.periodKey : "";
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!periodKey || !isValidPartnerCode(partnerCode)) continue;
      const id = makeMonthlyPayrollId(periodKey, partnerCode);
      base.monthlyPayrollMarks![id] = {
        id: (typeof rec.id === "string" && rec.id.trim()) || key.trim() || id,
        periodKey,
        partnerCode,
        paid: Boolean(rec.paid),
        paidAtMs:
          typeof rec.paidAtMs === "number" && rec.paidAtMs > 0 ? rec.paidAtMs : null,
        paidBy:
          typeof rec.paidBy === "string" && rec.paidBy.trim()
            ? rec.paidBy.trim().slice(0, 80)
            : null,
        ...(typeof rec.note === "string" && rec.note.trim() ? { note: rec.note.trim().slice(0, 200) } : {}),
        updatedAtMs:
          typeof rec.updatedAtMs === "number" && rec.updatedAtMs > 0 ? rec.updatedAtMs : Date.now(),
      };
    }
  }

  if (obj.monthlyPayrollRecords && typeof obj.monthlyPayrollRecords === "object") {
    for (const [key, val] of Object.entries(obj.monthlyPayrollRecords as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Partial<AffiliateMonthlyPayrollPartnerItem>;
      const periodKey = isValidMonthKey(rec.periodKey) ? rec.periodKey : "";
      const partnerCode = sanitizePartnerCode(rec.partnerCode);
      if (!periodKey || !isValidPartnerCode(partnerCode)) continue;
      const id = makeMonthlyPayrollId(periodKey, partnerCode);
      const win = getWibMonthWindow(periodKey);
      base.monthlyPayrollRecords![id] = {
        id,
        periodKey,
        periodLabel: typeof rec.periodLabel === "string" && rec.periodLabel.trim() ? rec.periodLabel.trim() : win.label,
        cutOffAtMs: typeof rec.cutOffAtMs === "number" && rec.cutOffAtMs > 0 ? rec.cutOffAtMs : win.cutOffAtMs,
        cutOffLabel: typeof rec.cutOffLabel === "string" && rec.cutOffLabel.trim() ? rec.cutOffLabel.trim() : win.cutOffLabel,
        periodClosed: Boolean(rec.periodClosed),
        partnerCode,
        partnerUid: typeof rec.partnerUid === "string" ? rec.partnerUid : "",
        partnerEmail: normalizeEmail(rec.partnerEmail),
        partnerName:
          typeof rec.partnerName === "string" && rec.partnerName.trim()
            ? rec.partnerName.trim().slice(0, 100)
            : partnerCode,
        ...(typeof rec.partnerMemberNumber === "string" && rec.partnerMemberNumber.trim()
          ? { partnerMemberNumber: rec.partnerMemberNumber.trim() }
          : {}),
        personalClosingCount: Math.max(0, Math.round(Number(rec.personalClosingCount) || 0)),
        personalVolumeIdr: Math.max(0, Math.round(Number(rec.personalVolumeIdr) || 0)),
        personalCommissionIdr: Math.max(0, Math.round(Number(rec.personalCommissionIdr) || 0)),
        ...(rec.partnerLayer === 1 || rec.partnerLayer === 2 || rec.partnerLayer === 3
          ? { partnerLayer: rec.partnerLayer }
          : {}),
        ...(typeof rec.omsetAllTeamIdr === "number" && rec.omsetAllTeamIdr >= 0
          ? { omsetAllTeamIdr: Math.round(rec.omsetAllTeamIdr) }
          : {}),
        ...(typeof rec.leaderGrossFeeIdr === "number" && rec.leaderGrossFeeIdr >= 0
          ? { leaderGrossFeeIdr: Math.round(rec.leaderGrossFeeIdr) }
          : {}),
        ...(typeof rec.mitraCommissionTotalIdr === "number" && rec.mitraCommissionTotalIdr >= 0
          ? { mitraCommissionTotalIdr: Math.round(rec.mitraCommissionTotalIdr) }
          : {}),
        ...(typeof rec.leaderNetFeeIdr === "number" && rec.leaderNetFeeIdr >= 0
          ? { leaderNetFeeIdr: Math.round(rec.leaderNetFeeIdr) }
          : {}),
        ...(typeof rec.pulsaAllowanceIdr === "number" && rec.pulsaAllowanceIdr >= 0
          ? { pulsaAllowanceIdr: Math.round(rec.pulsaAllowanceIdr) }
          : {}),
        ...(typeof rec.transportAllowanceIdr === "number" && rec.transportAllowanceIdr >= 0
          ? { transportAllowanceIdr: Math.round(rec.transportAllowanceIdr) }
          : {}),
        ...(typeof rec.totalAllowanceIdr === "number" && rec.totalAllowanceIdr >= 0
          ? { totalAllowanceIdr: Math.round(rec.totalAllowanceIdr) }
          : {}),
        ...(typeof rec.leaderTakeHomePayIdr === "number" && rec.leaderTakeHomePayIdr >= 0
          ? { leaderTakeHomePayIdr: Math.round(rec.leaderTakeHomePayIdr) }
          : {}),
        ...(typeof rec.effectiveCommissionIdr === "number" && rec.effectiveCommissionIdr >= 0
          ? { effectiveCommissionIdr: Math.round(rec.effectiveCommissionIdr) }
          : {}),
        ...(typeof rec.personalPp === "number" && rec.personalPp >= 0
          ? { personalPp: roundPp(rec.personalPp) }
          : {}),
        ...(typeof rec.duplicatedPp === "number" && rec.duplicatedPp >= 0
          ? { duplicatedPp: roundPp(rec.duplicatedPp) }
          : {}),
        ...(typeof rec.totalPp === "number" && rec.totalPp >= 0
          ? { totalPp: roundPp(rec.totalPp) }
          : {}),
        directMembersCount: Math.max(0, Math.round(Number(rec.directMembersCount) || 0)),
        teamClosingsCount: Math.max(0, Math.round(Number(rec.teamClosingsCount) || 0)),
        teamVolumeIdr: Math.max(0, Math.round(Number(rec.teamVolumeIdr) || 0)),
        highestReachedTierId: isValidTeamTierId(rec.highestReachedTierId) ? rec.highestReachedTierId : null,
        highestReachedTierName:
          typeof rec.highestReachedTierName === "string" ? rec.highestReachedTierName : null,
        teamBonusStatus:
          rec.teamBonusStatus === "Terkonfirmasi" ||
          rec.teamBonusStatus === "Target Tercapai / Menunggu Konfirmasi Admin"
            ? rec.teamBonusStatus
            : "Dalam Proses",
        teamConfirmedBonusIdr: Math.max(0, Math.round(Number(rec.teamConfirmedBonusIdr) || 0)),
        teamPendingBonusIdr: Math.max(0, Math.round(Number(rec.teamPendingBonusIdr) || 0)),
        teamTiers: Array.isArray(rec.teamTiers) ? rec.teamTiers : [],
        totalPayableIdr: Math.max(0, Math.round(Number(rec.totalPayableIdr) || 0)),
        payrollStatus:
          rec.payrollStatus === "Sudah Dibayar" || rec.payrollStatus === "Siap Penggajian"
            ? rec.payrollStatus
            : "Periode Berjalan",
        paidAtMs: typeof rec.paidAtMs === "number" && rec.paidAtMs > 0 ? rec.paidAtMs : null,
        paidBy: typeof rec.paidBy === "string" ? rec.paidBy : null,
        ...(typeof rec.payrollNote === "string" && rec.payrollNote.trim() ? { payrollNote: rec.payrollNote.trim() } : {}),
        recordedAtMs: typeof rec.recordedAtMs === "number" && rec.recordedAtMs > 0 ? rec.recordedAtMs : Date.now(),
      };
    }
  }

  base.updatedAtMs = typeof obj.updatedAtMs === "number" ? obj.updatedAtMs : Date.now();
  return base;
}

function mergeLedgers(
  remote: AffiliateLedgerStore,
  local: AffiliateLedgerStore
): AffiliateLedgerStore {
  const merged: AffiliateLedgerStore = {
    version: 1,
    partners: { ...remote.partners },
    attributions: { ...remote.attributions },
    closings: { ...remote.closings },
    payoutSettings: { ...remote.payoutSettings },
    withdrawals: { ...remote.withdrawals },
    teamRelations: { ...(remote.teamRelations || {}) },
    teamDuplications: { ...(remote.teamDuplications || {}) },
    teamBonusConfirmations: { ...(remote.teamBonusConfirmations || {}) },
    monthlyPayrollMarks: { ...(remote.monthlyPayrollMarks || {}) },
    monthlyPayrollRecords: { ...(remote.monthlyPayrollRecords || {}) },
    updatedAtMs: Math.max(remote.updatedAtMs, local.updatedAtMs, Date.now()),
  };

  for (const [code, rec] of Object.entries(local.partners)) {
    const existing = merged.partners[code];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.partners[code] = {
        ...rec,
        // Preserve locked teamLeaderCode if already known on either side
        teamLeaderCode: existing?.teamLeaderCode || rec.teamLeaderCode,
        teamLeaderUid: existing?.teamLeaderUid || rec.teamLeaderUid,
        teamLeaderName: existing?.teamLeaderName || rec.teamLeaderName,
      };
    }
  }

  for (const [email, rec] of Object.entries(local.attributions)) {
    const existing = merged.attributions[email];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.attributions[email] = existing?.partnerCode
        ? { ...rec, partnerCode: existing.partnerCode }
        : rec;
    }
  }

  for (const [email, rec] of Object.entries(local.closings)) {
    const existing = merged.closings[email];
    if (!existing) {
      merged.closings[email] = rec;
    } else if (existing.approvedAtMs > 0) {
      // Preserve earliest canonical approved closing to guarantee idempotency
      merged.closings[email] = existing;
    }
  }

  for (const [uid, rec] of Object.entries(local.payoutSettings)) {
    const existing = merged.payoutSettings[uid];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.payoutSettings[uid] = rec;
    }
  }

  for (const [id, rec] of Object.entries(local.withdrawals)) {
    const existing = merged.withdrawals[id];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.withdrawals[id] = rec;
    }
  }

  for (const [memberKey, rec] of Object.entries(local.teamRelations || {})) {
    const existing = merged.teamRelations![memberKey];
    if (!existing) {
      merged.teamRelations![memberKey] = rec;
    } else {
      // Permanent lock: never overwrite existing leaderPartnerCode
      merged.teamRelations![memberKey] = {
        ...existing,
        memberUid: existing.memberUid || rec.memberUid,
        memberEmail: existing.memberEmail || rec.memberEmail,
        memberName:
          existing.memberName && existing.memberName !== existing.memberPartnerCode
            ? existing.memberName
            : rec.memberName || existing.memberName,
        memberPartnerCode: existing.memberPartnerCode || rec.memberPartnerCode,
        leaderUid: existing.leaderUid || rec.leaderUid,
        leaderEmail: existing.leaderEmail || rec.leaderEmail,
        leaderName:
          existing.leaderName && existing.leaderName !== existing.leaderPartnerCode
            ? existing.leaderName
            : rec.leaderName || existing.leaderName,
        lockedAtMs: Math.min(existing.lockedAtMs || Date.now(), rec.lockedAtMs || Date.now()),
        updatedAtMs: Math.max(existing.updatedAtMs || 0, rec.updatedAtMs || 0),
      };
    }
  }

  for (const [id, rec] of Object.entries(local.teamDuplications || {})) {
    if (!merged.teamDuplications![id]) {
      merged.teamDuplications![id] = rec;
    }
  }

  for (const [id, rec] of Object.entries(local.teamBonusConfirmations || {})) {
    const existing = merged.teamBonusConfirmations![id];
    if (!existing || rec.confirmedAtMs >= existing.confirmedAtMs) {
      merged.teamBonusConfirmations![id] = rec;
    }
  }

  for (const [id, rec] of Object.entries(local.monthlyPayrollMarks || {})) {
    const existing = merged.monthlyPayrollMarks![id];
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs) {
      merged.monthlyPayrollMarks![id] = rec;
    }
  }

  for (const [id, rec] of Object.entries(local.monthlyPayrollRecords || {})) {
    const existing = merged.monthlyPayrollRecords![id];
    if (!existing || rec.recordedAtMs >= existing.recordedAtMs) {
      merged.monthlyPayrollRecords![id] = rec;
    }
  }

  return merged;
}

async function readAffiliateLedger(
  env: AffiliateEnv
): Promise<{ ledger: AffiliateLedgerStore; storageMode: "supabase" | "memory" }> {
  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return { ledger: memoryLedger, storageMode: "memory" };
  }

  const headers: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
  };

  const activeTable = await resolveAvailableSupabaseUsersTable(sb);
  const candidateTables = Array.from(
    new Set(
      [activeTable, sb.usersTable, "users", "profiles", "subscribers"].filter(
        (t): t is string => Boolean(t)
      )
    )
  );

  for (const tbl of candidateTables) {
    try {
      const url = `${sb.baseUrl}/rest/v1/${tbl}?${sb.emailCol}=eq.${encodeURIComponent(
        AFFILIATE_LEDGER_MARKER_EMAIL
      )}&limit=1`;
      const res = await fetchWithTimeout(url, { method: "GET", headers }, 3000);
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        if (isMissingTableResponse(res.status, errText)) {
          continue;
        }
        return { ledger: memoryLedger, storageMode: "memory" };
      }
      const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
      if (!Array.isArray(rows) || !rows[0]) {
        continue;
      }
      for (const candidate of [
        rows[0].plan_name,
        rows[0].name,
        rows[0].full_name,
        rows[0].notes,
        rows[0].bio,
        typeof rows[0].metadata === "object" && rows[0].metadata !== null
          ? JSON.stringify(rows[0].metadata)
          : rows[0].metadata,
      ]) {
        if (typeof candidate === "string" && candidate.trim().startsWith("{")) {
          try {
            const parsed = sanitizeLedgerPayload(JSON.parse(candidate));
            const merged = mergeLedgers(parsed, memoryLedger);
            memoryLedger = merged;
            return { ledger: merged, storageMode: "supabase" };
          } catch {
            // try next column
          }
        }
      }
      return { ledger: memoryLedger, storageMode: "supabase" };
    } catch {
      // try next table
    }
  }

  return { ledger: memoryLedger, storageMode: activeTable ? "supabase" : "memory" };
}

async function writeAffiliateLedger(
  env: AffiliateEnv,
  ledger: AffiliateLedgerStore
): Promise<"supabase" | "memory"> {
  ledger.updatedAtMs = Date.now();
  memoryLedger = ledger;

  const sb = getSupabaseConfig(env);
  if (!sb.configured) {
    return "memory";
  }

  const activeTable = (await resolveAvailableSupabaseUsersTable(sb)) || sb.usersTable;
  const encoded = JSON.stringify(ledger);
  const nowIso = new Date().toISOString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    Prefer: "return=representation",
  };

  try {
    const patchUrl = `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=eq.${encodeURIComponent(
      AFFILIATE_LEDGER_MARKER_EMAIL
    )}`;
    const patchRes = await resilientSupabaseWrite({
      url: patchUrl,
      method: "PATCH",
      headers,
      body: {
        plan_name: encoded,
        name: encoded,
        updated_at: nowIso,
      },
    });
    if (patchRes.ok) {
      const rows = (await patchRes.json().catch(() => [])) as unknown[];
      if (Array.isArray(rows) && rows.length > 0) {
        return "supabase";
      }
    }

    const upsertPayload: Record<string, unknown> = {
      [sb.emailCol]: AFFILIATE_LEDGER_MARKER_EMAIL,
      status: "system_internal",
      subscription_status: "system_internal",
      is_premium: false,
      plan_name: encoded,
      name: encoded,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let upsertRes = await resilientSupabaseWrite({
      url: `${sb.baseUrl}/rest/v1/${activeTable}?on_conflict=${sb.emailCol}`,
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: upsertPayload,
      requiredKeys: [sb.emailCol],
      fkContext: {
        baseUrl: sb.baseUrl,
        serviceKey: sb.serviceKey,
        email: AFFILIATE_LEDGER_MARKER_EMAIL,
        name: "Affiliate Ledger",
      },
    });

    if (!upsertRes.ok && (upsertRes.status === 400 || upsertRes.status === 409)) {
      const errText = await upsertRes.clone().text().catch(() => "");
      const lowerErr = errText.toLowerCase();
      if (
        errText.includes("42P10") ||
        lowerErr.includes("no unique") ||
        lowerErr.includes("on conflict")
      ) {
        upsertRes = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${activeTable}`,
          method: "POST",
          headers,
          body: upsertPayload,
          requiredKeys: [sb.emailCol],
          fkContext: {
            baseUrl: sb.baseUrl,
            serviceKey: sb.serviceKey,
            email: AFFILIATE_LEDGER_MARKER_EMAIL,
            name: "Affiliate Ledger",
          },
        });
      }
    }

    return upsertRes.ok ? "supabase" : "memory";
  } catch {
    return "memory";
  }
}

async function syncPartnerToSupabaseAuthAndTable(params: {
  env: AffiliateEnv;
  partner: AffiliatePartnerRecord;
}): Promise<boolean> {
  const sb = getSupabaseConfig(params.env);
  if (!sb.configured) return false;
  let persisted = false;
  const cleanEmail = normalizeEmail(params.partner.partnerEmail);
  const nowIso = new Date().toISOString();

  // 1. Persist onto Supabase Auth user_metadata.superlingo_affiliate (schema-independent & Worker-safe)
  if (sb.keyRole !== "anon" && isValidEmail(cleanEmail)) {
    const authHeaders: Record<string, string> = {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    try {
      const listRes = await fetchWithTimeout(
        `${sb.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(cleanEmail)}&page=1&per_page=20`,
        { method: "GET", headers: authHeaders },
        3000
      );
      let matchedUser: { id?: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
      if (listRes.ok) {
        const data = (await listRes.json().catch(() => null)) as {
          users?: Array<{ id?: string; email?: string; user_metadata?: Record<string, unknown> }>;
        } | null;
        matchedUser =
          (data?.users || []).find(
            (u) => typeof u.email === "string" && u.email.trim().toLowerCase() === cleanEmail && u.id
          ) || null;
      }

      const affiliateMeta = {
        partnerCode: params.partner.partnerCode,
        partnerUid: params.partner.partnerUid,
        partnerEmail: cleanEmail,
        partnerName: params.partner.partnerName,
        ...(params.partner.partnerSequence
          ? { partnerSequence: params.partner.partnerSequence }
          : {}),
        ...(params.partner.partnerMemberNumber
          ? { partnerMemberNumber: params.partner.partnerMemberNumber }
          : {}),
        ...(params.partner.teamLeaderCode
          ? { teamLeaderCode: params.partner.teamLeaderCode }
          : {}),
        ...(params.partner.teamLeaderUid
          ? { teamLeaderUid: params.partner.teamLeaderUid }
          : {}),
        ...(params.partner.teamLeaderName
          ? { teamLeaderName: params.partner.teamLeaderName }
          : {}),
        active: params.partner.active !== false,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        createdAtMs: params.partner.createdAtMs,
        updatedAtMs: params.partner.updatedAtMs,
      };

      if (matchedUser?.id) {
        const nextMeta = {
          ...(matchedUser.user_metadata || {}),
          ...(params.partner.partnerName ? { full_name: params.partner.partnerName } : {}),
          superlingo_affiliate: affiliateMeta,
        };
        const updRes = await fetchWithTimeout(
          `${sb.baseUrl}/auth/v1/admin/users/${encodeURIComponent(matchedUser.id)}`,
          {
            method: "PUT",
            headers: authHeaders,
            body: JSON.stringify({ user_metadata: nextMeta }),
          },
          3000
        );
        if (updRes.ok) persisted = true;
      } else {
        const createRes = await fetchWithTimeout(
          `${sb.baseUrl}/auth/v1/admin/users`,
          {
            method: "POST",
            headers: authHeaders,
            body: JSON.stringify({
              email: cleanEmail,
              email_confirm: true,
              user_metadata: {
                full_name: params.partner.partnerName,
                name: params.partner.partnerName,
                superlingo_affiliate: affiliateMeta,
              },
            }),
          },
          3000
        );
        if (createRes.ok) persisted = true;
      }
    } catch {
      // ignore auth metadata sync failure
    }
  }

  // 2. Best-effort sync to optional partner columns on active users table
  if (isValidEmail(cleanEmail)) {
    try {
      const activeTable = await resolveAvailableSupabaseUsersTable(sb);
      if (activeTable) {
        const res = await resilientSupabaseWrite({
          url: `${sb.baseUrl}/rest/v1/${activeTable}?${sb.emailCol}=eq.${encodeURIComponent(cleanEmail)}`,
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            apikey: sb.serviceKey,
            Authorization: `Bearer ${sb.serviceKey}`,
            Accept: "application/json",
          },
          body: {
            partner_code: params.partner.partnerCode,
            affiliate_code: params.partner.partnerCode,
            kode_mitra: params.partner.partnerCode,
            is_affiliate: true,
            is_partner: true,
            updated_at: nowIso,
          },
        });
        if (res.ok) persisted = true;
      }
    } catch {
      // ignore if user table lacks affiliate columns
    }
  }

  return persisted;
}

async function syncAttributionToSupabaseAuthMeta(params: {
  env: AffiliateEnv;
  attribution: AffiliateAttributionRecord;
}): Promise<void> {
  const sb = getSupabaseConfig(params.env);
  if (!sb.configured || sb.keyRole === "anon" || !isValidEmail(params.attribution.buyerEmail)) {
    return;
  }
  const authHeaders: Record<string, string> = {
    apikey: sb.serviceKey,
    Authorization: `Bearer ${sb.serviceKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  try {
    const listRes = await fetchWithTimeout(
      `${sb.baseUrl}/auth/v1/admin/users?filter=${encodeURIComponent(
        params.attribution.buyerEmail
      )}&page=1&per_page=20`,
      { method: "GET", headers: authHeaders },
      3000
    );
    if (!listRes.ok) return;
    const data = (await listRes.json().catch(() => null)) as {
      users?: Array<{ id?: string; email?: string; user_metadata?: Record<string, unknown> }>;
    } | null;
    const match = (data?.users || []).find(
      (u) =>
        typeof u.email === "string" &&
        u.email.trim().toLowerCase() === params.attribution.buyerEmail &&
        u.id
    );
    if (!match?.id) return;
    const prevMeta = match.user_metadata || {};
    const existingAttr =
      prevMeta.superlingo_referred_by && typeof prevMeta.superlingo_referred_by === "object"
        ? (prevMeta.superlingo_referred_by as Record<string, unknown>)
        : null;
    if (existingAttr && typeof existingAttr.partnerCode === "string" && existingAttr.partnerCode) {
      return; // preserve first-touch attribution
    }
    await fetchWithTimeout(
      `${sb.baseUrl}/auth/v1/admin/users/${encodeURIComponent(match.id)}`,
      {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({
          user_metadata: {
            ...prevMeta,
            superlingo_referred_by: {
              partnerCode: params.attribution.partnerCode,
              buyerUid: params.attribution.buyerUid,
              buyerName: params.attribution.buyerName,
              capturedAtMs: params.attribution.capturedAtMs,
            },
          },
        }),
      },
      3000
    );
  } catch {
    // ignore non-blocking auth metadata attribution failure
  }
}

// Optional Node-side Firestore Admin SDK bridge (set from server.ts if running under Node with ADC)
export interface NodeFirestoreAffiliateSnapshot {
  affiliates: Array<Record<string, unknown>>;
  affiliateCodes: Array<Record<string, unknown>>;
  users: Array<Record<string, unknown>>;
  affiliateReferrals: Array<Record<string, unknown>>;
  affiliateWithdrawals: Array<Record<string, unknown>>;
}

type NodeFirestoreReaderFn = () => Promise<NodeFirestoreAffiliateSnapshot | null>;
let nodeFirestoreReader: NodeFirestoreReaderFn | null = null;

export function registerNodeFirestoreAffiliateReader(fn: NodeFirestoreReaderFn): void {
  nodeFirestoreReader = fn;
}

let cachedFirestoreOAuthToken: {
  token: string;
  clientEmail: string;
  expiresAtMs: number;
} | null = null;

function base64UrlToBytes(input: string): Uint8Array {
  const clean = input.trim().replace(/\s+/g, "");
  const padded =
    clean.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  const bytes = base64UrlToBytes(normalized);
  return bytes.slice().buffer as ArrayBuffer;
}

async function getFirestoreServiceAccountAccessToken(env: AffiliateEnv): Promise<string | null> {
  const clientEmail = typeof env.FIREBASE_CLIENT_EMAIL === "string" ? env.FIREBASE_CLIENT_EMAIL.trim() : "";
  const privateKeyPem = typeof env.FIREBASE_PRIVATE_KEY === "string" ? env.FIREBASE_PRIVATE_KEY.trim() : "";
  if (!clientEmail || !privateKeyPem) return null;

  const nowMs = Date.now();
  if (
    cachedFirestoreOAuthToken &&
    cachedFirestoreOAuthToken.clientEmail === clientEmail &&
    cachedFirestoreOAuthToken.expiresAtMs > nowMs + 60_000
  ) {
    return cachedFirestoreOAuthToken.token;
  }

  try {
    const iat = Math.floor(nowMs / 1000);
    const exp = iat + 3600;
    const encoder = new TextEncoder();
    const headerB64 = bytesToBase64Url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
    const claimB64 = bytesToBase64Url(
      encoder.encode(
        JSON.stringify({
          iss: clientEmail,
          scope: "https://www.googleapis.com/auth/datastore",
          aud: "https://oauth2.googleapis.com/token",
          iat,
          exp,
        })
      )
    );
    const signingInput = `${headerB64}.${claimB64}`;
    const key = await crypto.subtle.importKey(
      "pkcs8",
      pemToArrayBuffer(privateKeyPem),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      encoder.encode(signingInput)
    );
    const assertion = `${signingInput}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;
    const tokenRes = await fetchWithTimeout(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion,
        }).toString(),
      },
      4500
    );
    if (!tokenRes.ok) return null;
    const tokenData = (await tokenRes.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
    } | null;
    if (!tokenData?.access_token) return null;
    cachedFirestoreOAuthToken = {
      token: tokenData.access_token,
      clientEmail,
      expiresAtMs: nowMs + (Number(tokenData.expires_in) || 3500) * 1000,
    };
    return cachedFirestoreOAuthToken.token;
  } catch {
    return null;
  }
}

function decodeFirestoreValue(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return undefined;
  const v = raw as Record<string, unknown>;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("mapValue" in v && v.mapValue && typeof v.mapValue === "object") {
    const fields = (v.mapValue as { fields?: Record<string, unknown> }).fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(fv);
    }
    return out;
  }
  if ("arrayValue" in v && v.arrayValue && typeof v.arrayValue === "object") {
    const vals = (v.arrayValue as { values?: unknown[] }).values || [];
    return vals.map(decodeFirestoreValue);
  }
  return undefined;
}

function decodeFirestoreDocument(doc: {
  name?: string;
  createTime?: string;
  updateTime?: string;
  fields?: Record<string, unknown>;
}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (doc.name) {
    const parts = doc.name.split("/");
    out._docId = parts[parts.length - 1] || "";
  }
  if (doc.createTime) out._createTime = doc.createTime;
  if (doc.updateTime) out._updateTime = doc.updateTime;
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function listFirestoreCollectionRest(params: {
  projectId: string;
  databaseId: string;
  collectionName: string;
  accessToken: string;
}): Promise<Array<Record<string, unknown>>> {
  const out: Array<Record<string, unknown>> = [];
  let pageToken = "";
  for (let page = 0; page < 4; page += 1) {
    try {
      const url = new URL(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          params.projectId
        )}/databases/${encodeURIComponent(params.databaseId)}/documents/${encodeURIComponent(
          params.collectionName
        )}`
      );
      url.searchParams.set("pageSize", "300");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetchWithTimeout(
        url.toString(),
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${params.accessToken}`,
          },
        },
        4500
      );
      if (!res.ok) break;
      const json = (await res.json().catch(() => null)) as {
        documents?: Array<{
          name?: string;
          createTime?: string;
          updateTime?: string;
          fields?: Record<string, unknown>;
        }>;
        nextPageToken?: string;
      } | null;
      if (Array.isArray(json?.documents)) {
        for (const doc of json.documents) {
          out.push(decodeFirestoreDocument(doc));
        }
      }
      if (!json?.nextPageToken) break;
      pageToken = json.nextPageToken;
    } catch {
      break;
    }
  }
  return out;
}

function readFirstStr(row: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const val = row[k];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

function readFirstBool(row: Record<string, unknown>, keys: string[]): boolean | undefined {
  for (const k of keys) {
    const val = row[k];
    if (typeof val === "boolean") return val;
    if (typeof val === "string") {
      const lower = val.trim().toLowerCase();
      if (lower === "true" || lower === "1" || lower === "yes" || lower === "active" || lower === "aktif") {
        return true;
      }
      if (lower === "false" || lower === "0" || lower === "no" || lower === "inactive" || lower === "nonaktif") {
        return false;
      }
    }
    if (typeof val === "number") {
      return val !== 0;
    }
  }
  return undefined;
}

function upsertDiscoveredPartner(
  ledger: AffiliateLedgerStore,
  candidate: {
    partnerCode: string;
    partnerUid?: string;
    partnerEmail?: string;
    partnerName?: string;
    partnerSequence?: number;
    partnerMemberNumber?: string;
    teamLeaderCode?: string;
    teamLeaderUid?: string;
    teamLeaderName?: string;
    active?: boolean;
    createdAtMs?: number;
    updatedAtMs?: number;
  }
): void {
  const code = sanitizePartnerCode(candidate.partnerCode);
  if (!isValidPartnerCode(code)) return;
  const cleanUid = (candidate.partnerUid || "").trim().slice(0, 128);
  const cleanEmail = normalizeEmail(candidate.partnerEmail);
  const rawName = (candidate.partnerName || "").trim().slice(0, 100);
  const candidateSeq = readPositiveInt(candidate.partnerSequence);
  const candidateMemberNum = (candidate.partnerMemberNumber || "").trim().slice(0, 80);
  const candidateLeaderCode = sanitizePartnerCode(candidate.teamLeaderCode);
  const validCandidateLeader =
    isValidPartnerCode(candidateLeaderCode) && candidateLeaderCode !== code
      ? candidateLeaderCode
      : "";
  const existing = ledger.partners[code];
  const nowMs = Date.now();

  if (!existing) {
    ledger.partners[code] = {
      partnerCode: code,
      partnerUid: cleanUid,
      partnerEmail: isValidEmail(cleanEmail) ? cleanEmail : "",
      partnerName: rawName || (cleanEmail ? cleanEmail.split("@")[0] : "") || code,
      ...(candidateSeq ? { partnerSequence: candidateSeq } : {}),
      ...(candidateMemberNum ? { partnerMemberNumber: candidateMemberNum } : {}),
      ...(validCandidateLeader
        ? {
            teamLeaderCode: validCandidateLeader,
            ...(candidate.teamLeaderUid ? { teamLeaderUid: candidate.teamLeaderUid.trim().slice(0, 128) } : {}),
            ...(candidate.teamLeaderName ? { teamLeaderName: candidate.teamLeaderName.trim().slice(0, 100) } : {}),
          }
        : {}),
      active: candidate.active !== false,
      commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
      createdAtMs: candidate.createdAtMs && candidate.createdAtMs > 0 ? candidate.createdAtMs : nowMs,
      updatedAtMs: candidate.updatedAtMs && candidate.updatedAtMs > 0 ? candidate.updatedAtMs : nowMs,
    };
    return;
  }

  const nextUid = existing.partnerUid || cleanUid;
  const nextEmail = existing.partnerEmail || (isValidEmail(cleanEmail) ? cleanEmail : "");
  const nextName =
    existing.partnerName && existing.partnerName !== code
      ? existing.partnerName
      : rawName || existing.partnerName || code;
  const resolvedSeq = readPositiveInt(existing.partnerSequence) || candidateSeq;
  const resolvedMemberNum =
    (existing.partnerMemberNumber || "").trim() || candidateMemberNum || undefined;
  const resolvedLeaderCode =
    sanitizePartnerCode(existing.teamLeaderCode) || validCandidateLeader || undefined;

  ledger.partners[code] = {
    ...existing,
    partnerUid: nextUid,
    partnerEmail: nextEmail,
    partnerName: nextName,
    ...(resolvedSeq ? { partnerSequence: resolvedSeq } : {}),
    ...(resolvedMemberNum ? { partnerMemberNumber: resolvedMemberNum } : {}),
    ...(resolvedLeaderCode && resolvedLeaderCode !== code
      ? {
          teamLeaderCode: resolvedLeaderCode,
          ...(existing.teamLeaderUid || candidate.teamLeaderUid
            ? { teamLeaderUid: (existing.teamLeaderUid || candidate.teamLeaderUid || "").trim().slice(0, 128) }
            : {}),
          ...(existing.teamLeaderName || candidate.teamLeaderName
            ? { teamLeaderName: (existing.teamLeaderName || candidate.teamLeaderName || "").trim().slice(0, 100) }
            : {}),
        }
      : {}),
    active: candidate.active === undefined ? existing.active !== false : candidate.active,
    createdAtMs:
      existing.createdAtMs > 0 && candidate.createdAtMs && candidate.createdAtMs > 0
        ? Math.min(existing.createdAtMs, candidate.createdAtMs)
        : existing.createdAtMs || candidate.createdAtMs || nowMs,
    updatedAtMs: Math.max(existing.updatedAtMs || 0, candidate.updatedAtMs || 0),
  };
}

interface DiscoveredAffiliateState {
  ledger: AffiliateLedgerStore;
  storageMode: "supabase" | "memory";
  dataSources: string[];
}

async function discoverComprehensiveAffiliateState(
  env: AffiliateEnv
): Promise<DiscoveredAffiliateState> {
  const { ledger: baseLedger, storageMode: initialStorageMode } = await readAffiliateLedger(env);
  const ledger: AffiliateLedgerStore = {
    version: 1,
    partners: { ...baseLedger.partners },
    attributions: { ...baseLedger.attributions },
    closings: { ...baseLedger.closings },
    payoutSettings: { ...baseLedger.payoutSettings },
    withdrawals: { ...baseLedger.withdrawals },
    teamRelations: { ...(baseLedger.teamRelations || {}) },
    teamDuplications: { ...(baseLedger.teamDuplications || {}) },
    teamBonusConfirmations: { ...(baseLedger.teamBonusConfirmations || {}) },
    updatedAtMs: baseLedger.updatedAtMs,
  };

  let storageMode = initialStorageMode;
  const dataSources = new Set<string>();
  if (initialStorageMode === "supabase") {
    dataSources.add("Supabase");
  }

  const identityByUid = new Map<string, { email: string; name: string }>();
  const identityByEmail = new Map<string, { uid: string; name: string }>();
  const rememberIdentity = (uid: string, email: string, name: string) => {
    const cleanUid = uid.trim();
    const cleanEmail = normalizeEmail(email);
    const cleanName = name.trim();
    if (cleanUid) {
      const prev = identityByUid.get(cleanUid);
      identityByUid.set(cleanUid, {
        email: cleanEmail && isValidEmail(cleanEmail) ? cleanEmail : prev?.email || "",
        name: cleanName || prev?.name || "",
      });
    }
    if (cleanEmail && isValidEmail(cleanEmail)) {
      const prev = identityByEmail.get(cleanEmail);
      identityByEmail.set(cleanEmail, {
        uid: cleanUid || prev?.uid || "",
        name: cleanName || prev?.name || "",
      });
    }
  };

  const sb = getSupabaseConfig(env);

  // 1. Discover from Supabase (Auth Admin API + active user tables + dedicated affiliate tables)
  if (sb.configured) {
    const sbHeaders: Record<string, string> = {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      Accept: "application/json",
    };

    const discoverSupabaseAuth = async () => {
      if (sb.keyRole === "anon") return;
      for (let page = 1; page <= 2; page += 1) {
        try {
          const res = await fetchWithTimeout(
            `${sb.baseUrl}/auth/v1/admin/users?page=${page}&per_page=500`,
            { method: "GET", headers: sbHeaders },
            4000
          );
          if (!res.ok) break;
          const data = (await res.json().catch(() => null)) as {
            users?: Array<{
              id?: string;
              email?: string;
              created_at?: string;
              updated_at?: string;
              user_metadata?: Record<string, unknown>;
            }>;
          } | null;
          const list = Array.isArray(data?.users) ? data.users : [];
          if (list.length > 0) {
            storageMode = "supabase";
            dataSources.add("Supabase Auth");
          }
          for (const u of list) {
            const email = normalizeEmail(u.email);
            const uid = typeof u.id === "string" ? u.id.trim() : "";
            const meta = (u.user_metadata && typeof u.user_metadata === "object"
              ? u.user_metadata
              : {}) as Record<string, unknown>;
            const name =
              readFirstStr(meta, ["full_name", "name", "display_name", "displayName"]) ||
              (email ? email.split("@")[0] : "");
            if (email && !email.endsWith("@internal.local")) {
              rememberIdentity(uid, email, name);
            }

            const affMeta =
              meta.superlingo_affiliate &&
              typeof meta.superlingo_affiliate === "object" &&
              !Array.isArray(meta.superlingo_affiliate)
                ? (meta.superlingo_affiliate as Record<string, unknown>)
                : null;
            if (affMeta) {
              const code = sanitizePartnerCode(
                readFirstStr(affMeta, ["partnerCode", "partner_code", "code"])
              );
              if (isValidPartnerCode(code)) {
                upsertDiscoveredPartner(ledger, {
                  partnerCode: code,
                  partnerUid: readFirstStr(affMeta, ["partnerUid", "partner_uid", "uid"]) || uid,
                  partnerEmail: readFirstStr(affMeta, ["partnerEmail", "partner_email", "email"]) || email,
                  partnerName: readFirstStr(affMeta, ["partnerName", "partner_name", "displayName"]) || name,
                  partnerSequence: readPositiveInt(affMeta.partnerSequence ?? affMeta.partner_sequence),
                  partnerMemberNumber: readFirstStr(affMeta, ["partnerMemberNumber", "partner_member_number"]),
                  teamLeaderCode: readFirstStr(affMeta, ["teamLeaderCode", "team_leader_code"]),
                  teamLeaderUid: readFirstStr(affMeta, ["teamLeaderUid", "team_leader_uid"]),
                  teamLeaderName: readFirstStr(affMeta, ["teamLeaderName", "team_leader_name"]),
                  active: readFirstBool(affMeta, ["active", "is_active"]) ?? true,
                  createdAtMs: parseTimestampMs(affMeta.createdAtMs) || parseTimestampMs(u.created_at),
                  updatedAtMs: parseTimestampMs(affMeta.updatedAtMs) || parseTimestampMs(u.updated_at),
                });
              }
            }

            const directCode = sanitizePartnerCode(
              readFirstStr(meta, [
                "partnerCode",
                "partner_code",
                "affiliateCode",
                "affiliate_code",
                "kode_mitra",
                "kodeMitra",
              ])
            );
            if (isValidPartnerCode(directCode)) {
              upsertDiscoveredPartner(ledger, {
                partnerCode: directCode,
                partnerUid: uid,
                partnerEmail: email,
                partnerName: name,
                active: true,
                createdAtMs: parseTimestampMs(u.created_at),
                updatedAtMs: parseTimestampMs(u.updated_at),
              });
            }

            const refMeta =
              meta.superlingo_referred_by &&
              typeof meta.superlingo_referred_by === "object" &&
              !Array.isArray(meta.superlingo_referred_by)
                ? (meta.superlingo_referred_by as Record<string, unknown>)
                : null;
            const referredCode = sanitizePartnerCode(
              (refMeta && readFirstStr(refMeta, ["partnerCode", "partner_code"])) ||
                readFirstStr(meta, ["referred_by", "referredBy", "referrer_code", "affiliate_ref"])
            );
            if (isValidEmail(email) && isValidPartnerCode(referredCode) && !ledger.attributions[email]) {
              ledger.attributions[email] = {
                buyerEmail: email,
                buyerUid: uid,
                buyerName: name,
                partnerCode: referredCode,
                capturedAtMs:
                  (refMeta && parseTimestampMs(refMeta.capturedAtMs)) ||
                  parseTimestampMs(u.created_at) ||
                  Date.now(),
                updatedAtMs: parseTimestampMs(u.updated_at) || Date.now(),
              };
            }
          }
          if (list.length < 500) break;
        } catch {
          break;
        }
      }
    };

    const discoverSupabaseUserTables = async () => {
      const tableCandidates = Array.from(
        new Set([sb.usersTable, "users", "profiles", "subscribers"])
      );
      for (const tbl of tableCandidates) {
        try {
          const res = await fetchWithTimeout(
            `${sb.baseUrl}/rest/v1/${tbl}?select=*&limit=1000`,
            { method: "GET", headers: sbHeaders },
            3500
          );
          if (!res.ok) continue;
          const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
          if (!Array.isArray(rows)) continue;
          storageMode = "supabase";
          dataSources.add("Supabase");
          let foundRealUserRows = false;
          for (const row of rows) {
            const rawEmail = readFirstStr(row, [
              sb.emailCol,
              "email",
              "user_email",
              "email_address",
              "customer_email",
            ]);
            const email = normalizeEmail(rawEmail);
            if (!email || email.endsWith("@internal.local")) continue;
            foundRealUserRows = true;
            const uid = readFirstStr(row, ["user_id", "uid", "auth_id", "id"]);
            const name =
              readFirstStr(row, [
                "name",
                "full_name",
                "fullName",
                "display_name",
                "displayName",
                "username",
                "nama",
              ]) || email.split("@")[0];
            rememberIdentity(uid, email, name);

            const explicitPartnerCode = sanitizePartnerCode(
              readFirstStr(row, [
                "partner_code",
                "partnerCode",
                "affiliate_code",
                "affiliateCode",
                "kode_mitra",
                "kodeMitra",
                "own_referral_code",
                "my_referral_code",
              ])
            );
            const flagPartner = readFirstBool(row, [
              "is_affiliate",
              "isAffiliate",
              "is_partner",
              "isPartner",
              "is_mitra",
              "affiliate_active",
              "partner_active",
            ]);
            const roleStr = readFirstStr(row, ["role", "account_role"]).toLowerCase();
            const isRolePartner =
              roleStr === "partner" || roleStr === "affiliate" || roleStr === "mitra";
            const fallbackReferralCode =
              flagPartner === true || isRolePartner
                ? sanitizePartnerCode(readFirstStr(row, ["referral_code", "referralCode", "ref_code"]))
                : "";
            const resolvedCode = explicitPartnerCode || fallbackReferralCode;

            if (isValidPartnerCode(resolvedCode)) {
              upsertDiscoveredPartner(ledger, {
                partnerCode: resolvedCode,
                partnerUid: uid,
                partnerEmail: email,
                partnerName: name,
                active: flagPartner ?? true,
                createdAtMs: parseTimestampMs(row.created_at ?? row.inserted_at),
                updatedAtMs: parseTimestampMs(row.updated_at),
              });
            }

            const referredByCode = sanitizePartnerCode(
              readFirstStr(row, [
                "referred_by",
                "referredBy",
                "referrer_code",
                "referrerCode",
                "invited_by",
                "invitedBy",
                "affiliate_ref",
                "affiliateRef",
                "href_code",
                "sales_code",
              ])
            );
            if (isValidEmail(email) && isValidPartnerCode(referredByCode) && !ledger.attributions[email]) {
              ledger.attributions[email] = {
                buyerEmail: email,
                buyerUid: uid,
                buyerName: name,
                partnerCode: referredByCode,
                capturedAtMs: parseTimestampMs(row.created_at) || Date.now(),
                updatedAtMs: parseTimestampMs(row.updated_at) || Date.now(),
              };
            }
          }
          if (foundRealUserRows) break;
        } catch {
          // ignore table probe error
        }
      }
    };

    const discoverDedicatedAffiliateTables = async () => {
      const partnerTables = ["affiliates", "affiliate_partners", "partners", "mitra", "affiliate_codes"];
      for (const tbl of partnerTables) {
        try {
          const res = await fetchWithTimeout(
            `${sb.baseUrl}/rest/v1/${tbl}?select=*&limit=1000`,
            { method: "GET", headers: sbHeaders },
            2500
          );
          if (!res.ok) continue;
          const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
          if (!Array.isArray(rows) || rows.length === 0) continue;
          storageMode = "supabase";
          dataSources.add(`Supabase (${tbl})`);
          for (const row of rows) {
            const code = sanitizePartnerCode(
              readFirstStr(row, [
                "partner_code",
                "partnerCode",
                "code",
                "affiliate_code",
                "affiliateCode",
                "kode_mitra",
                "kodeMitra",
                "referral_code",
                "slug",
              ])
            );
            if (!isValidPartnerCode(code)) continue;
            const uid = readFirstStr(row, [
              "partner_uid",
              "partnerUid",
              "owner_uid",
              "ownerUid",
              "user_id",
              "userId",
              "uid",
              "id",
            ]);
            const email = normalizeEmail(
              readFirstStr(row, ["partner_email", "partnerEmail", "email", "user_email"])
            );
            const name = readFirstStr(row, [
              "partner_name",
              "partnerName",
              "display_name",
              "displayName",
              "full_name",
              "fullName",
              "name",
            ]);
            const active = readFirstBool(row, ["active", "is_active", "isActive"]) ?? true;
            upsertDiscoveredPartner(ledger, {
              partnerCode: code,
              partnerUid: uid,
              partnerEmail: email,
              partnerName: name,
              active,
              createdAtMs: parseTimestampMs(row.created_at ?? row.createdAt),
              updatedAtMs: parseTimestampMs(row.updated_at ?? row.updatedAt),
            });
          }
        } catch {
          // ignore missing optional table
        }
      }
    };

    await Promise.all([
      discoverSupabaseAuth(),
      discoverSupabaseUserTables(),
      discoverDedicatedAffiliateTables(),
    ]);
  }

  // 2. Discover from Firestore (via Service Account REST API OR Node Admin SDK bridge)
  const applyFirestoreSnapshot = (snap: {
    affiliates: Array<Record<string, unknown>>;
    affiliateCodes: Array<Record<string, unknown>>;
    users: Array<Record<string, unknown>>;
    affiliateReferrals: Array<Record<string, unknown>>;
    affiliateWithdrawals: Array<Record<string, unknown>>;
  }) => {
    const hasAny =
      snap.affiliates.length > 0 ||
      snap.affiliateCodes.length > 0 ||
      snap.affiliateReferrals.length > 0 ||
      snap.affiliateWithdrawals.length > 0;
    if (hasAny) {
      dataSources.add("Firestore");
    }

    for (const u of snap.users) {
      const uid = readFirstStr(u, ["uid", "_docId"]);
      const email = normalizeEmail(readFirstStr(u, ["email"]));
      const name = readFirstStr(u, ["fullName", "name", "displayName"]);
      if (uid || isValidEmail(email)) {
        rememberIdentity(uid, email, name);
      }
    }

    for (const aff of snap.affiliates) {
      const code = sanitizePartnerCode(readFirstStr(aff, ["partnerCode", "code"]));
      if (!isValidPartnerCode(code)) continue;
      const uid = readFirstStr(aff, ["uid", "_docId"]);
      const idInfo = uid ? identityByUid.get(uid) : undefined;
      const name = readFirstStr(aff, ["displayName", "partnerName", "fullName"]) || idInfo?.name || "";
      upsertDiscoveredPartner(ledger, {
        partnerCode: code,
        partnerUid: uid,
        partnerEmail: readFirstStr(aff, ["email", "partnerEmail"]) || idInfo?.email || "",
        partnerName: name,
        active: readFirstBool(aff, ["active"]) ?? true,
        createdAtMs: parseTimestampMs(aff.createdAt ?? aff._createTime),
        updatedAtMs: parseTimestampMs(aff.updatedAt ?? aff._updateTime),
      });
    }

    for (const ac of snap.affiliateCodes) {
      const code = sanitizePartnerCode(readFirstStr(ac, ["code", "_docId"]));
      if (!isValidPartnerCode(code)) continue;
      const ownerUid = readFirstStr(ac, ["ownerUid", "uid"]);
      const idInfo = ownerUid ? identityByUid.get(ownerUid) : undefined;
      upsertDiscoveredPartner(ledger, {
        partnerCode: code,
        partnerUid: ownerUid,
        partnerEmail: idInfo?.email || "",
        partnerName: idInfo?.name || "",
        active: readFirstBool(ac, ["active"]) ?? true,
        createdAtMs: parseTimestampMs(ac.createdAt ?? ac._createTime),
        updatedAtMs: parseTimestampMs(ac._updateTime),
      });
    }

    const existingBuyerUids = new Set(
      Object.values(ledger.closings)
        .map((c) => c.buyerUid)
        .filter(Boolean)
    );
    const existingOrderRefs = new Set(
      Object.values(ledger.closings)
        .map((c) => c.orderRef.trim().toUpperCase())
        .filter(Boolean)
    );

    for (const ref of snap.affiliateReferrals) {
      const code = sanitizePartnerCode(readFirstStr(ref, ["partnerCode"]));
      if (!isValidPartnerCode(code)) continue;
      const buyerUid = readFirstStr(ref, ["buyerUid", "_docId"]);
      const buyerUserInfo = buyerUid ? identityByUid.get(buyerUid) : undefined;
      const buyerEmail = normalizeEmail(buyerUserInfo?.email || readFirstStr(ref, ["buyerEmail"]));
      const buyerLabel =
        readFirstStr(ref, ["buyerLabel"]) ||
        maskBuyerLabel(buyerUserInfo?.name, buyerEmail) ||
        "Member Premium";
      const partnerUid = readFirstStr(ref, ["partnerUid"]);
      const partnerInfo = partnerUid ? identityByUid.get(partnerUid) : undefined;
      const status = readFirstStr(ref, ["status"]).toLowerCase();
      const orderRef = readFirstStr(ref, ["orderRef"]) || `FS-${buyerUid.slice(0, 8)}`;

      if (buyerEmail && isValidEmail(buyerEmail) && !ledger.attributions[buyerEmail]) {
        ledger.attributions[buyerEmail] = {
          buyerEmail,
          buyerUid,
          buyerName: buyerUserInfo?.name || buyerLabel,
          partnerCode: code,
          pendingOrderRef: orderRef,
          capturedAtMs: parseTimestampMs(ref.createdAt ?? ref._createTime) || Date.now(),
          updatedAtMs: parseTimestampMs(ref.updatedAt ?? ref._updateTime) || Date.now(),
        };
      }

      if (status === "approved") {
        const alreadyInClosings =
          (buyerEmail && Boolean(ledger.closings[buyerEmail])) ||
          (buyerUid && existingBuyerUids.has(buyerUid)) ||
          (orderRef && existingOrderRefs.has(orderRef.trim().toUpperCase()));
        if (!alreadyInClosings) {
          const closingKey = isValidEmail(buyerEmail) ? buyerEmail : `uid:${buyerUid || orderRef}`;
          const pricing = resolvePlanFromDurationOrId({ planId: readFirstStr(ref, ["planId"]) });
          const priceIdr =
            typeof ref.planPriceIdr === "number" && ref.planPriceIdr > 0
              ? Math.round(ref.planPriceIdr)
              : pricing.planPriceIdr;
          const commissionIdr =
            typeof ref.commissionIdr === "number" && ref.commissionIdr >= 0
              ? Math.round(ref.commissionIdr)
              : Math.round((priceIdr * AFFILIATE_DEFAULT_COMMISSION_RATE) / 100);
          const approvedAtMs =
            parseTimestampMs(ref.approvedAtMs) ||
            parseTimestampMs(ref.updatedAt ?? ref._updateTime) ||
            Date.now();
          ledger.closings[closingKey] = {
            id: `fs_${buyerUid || orderRef}`,
            buyerEmail: isValidEmail(buyerEmail) ? buyerEmail : buyerLabel,
            buyerUid,
            buyerLabel,
            partnerCode: code,
            partnerUid,
            partnerEmail: partnerInfo?.email || ledger.partners[code]?.partnerEmail || "",
            partnerName: partnerInfo?.name || ledger.partners[code]?.partnerName || code,
            planId: pricing.planId,
            planLabel: readFirstStr(ref, ["planLabel"]) || pricing.planLabel,
            planPriceIdr: priceIdr,
            commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
            commissionIdr,
            status: "approved",
            source: "admin_activate",
            orderRef,
            createdAtMs: parseTimestampMs(ref.createdAt ?? ref._createTime) || approvedAtMs,
            approvedAtMs,
          };
          if (buyerUid) existingBuyerUids.add(buyerUid);
          existingOrderRefs.add(orderRef.trim().toUpperCase());
        }
      }
    }

    for (const wd of snap.affiliateWithdrawals) {
      const id = readFirstStr(wd, ["id", "_docId"]);
      const partnerUid = readFirstStr(wd, ["partnerUid"]);
      const partnerCode = sanitizePartnerCode(readFirstStr(wd, ["partnerCode"]));
      const amountIdr =
        typeof wd.amountIdr === "number" && Number.isFinite(wd.amountIdr)
          ? Math.round(wd.amountIdr)
          : 0;
      if (!id || !partnerUid || amountIdr < 10000 || ledger.withdrawals[id]) continue;
      const partnerInfo = identityByUid.get(partnerUid);
      const rawStatus = readFirstStr(wd, ["status"]);
      const status: AffiliateWithdrawalStatus =
        rawStatus === "processing" || rawStatus === "completed" || rawStatus === "rejected"
          ? rawStatus
          : "pending_admin";
      ledger.withdrawals[id] = {
        id,
        partnerUid,
        partnerEmail: partnerInfo?.email || ledger.partners[partnerCode]?.partnerEmail || "",
        partnerName:
          partnerInfo?.name ||
          ledger.partners[partnerCode]?.partnerName ||
          readFirstStr(wd, ["accountHolderName"]) ||
          partnerCode ||
          "Mitra Superlingo",
        partnerCode,
        payoutType: readFirstStr(wd, ["payoutType"]) === "ewallet" ? "ewallet" : "bank",
        providerName: readFirstStr(wd, ["providerName"]),
        accountNumber: readFirstStr(wd, ["accountNumber"]),
        accountHolderName: readFirstStr(wd, ["accountHolderName"]),
        amountIdr,
        status,
        partnerNote: readFirstStr(wd, ["note"]) || undefined,
        createdAtMs: parseTimestampMs(wd.createdAtMs ?? wd.createdAt ?? wd._createTime) || Date.now(),
        updatedAtMs: parseTimestampMs(wd.updatedAt ?? wd._updateTime) || Date.now(),
      };
    }
  };

  let firestoreLoaded = false;
  const fsToken = await getFirestoreServiceAccountAccessToken(env);
  if (fsToken) {
    const projectId =
      (typeof env.FIREBASE_PROJECT_ID === "string" && env.FIREBASE_PROJECT_ID.trim()) ||
      firebaseConfig.projectId ||
      "gen-lang-client-0567877745";
    const databaseId =
      (typeof env.FIREBASE_DATABASE_ID === "string" && env.FIREBASE_DATABASE_ID.trim()) ||
      firebaseConfig.firestoreDatabaseId ||
      "(default)";
    const [affiliates, affiliateCodes, users, affiliateReferrals, affiliateWithdrawals] =
      await Promise.all([
        listFirestoreCollectionRest({ projectId, databaseId, collectionName: "affiliates", accessToken: fsToken }),
        listFirestoreCollectionRest({ projectId, databaseId, collectionName: "affiliateCodes", accessToken: fsToken }),
        listFirestoreCollectionRest({ projectId, databaseId, collectionName: "users", accessToken: fsToken }),
        listFirestoreCollectionRest({ projectId, databaseId, collectionName: "affiliateReferrals", accessToken: fsToken }),
        listFirestoreCollectionRest({ projectId, databaseId, collectionName: "affiliateWithdrawals", accessToken: fsToken }),
      ]);
    applyFirestoreSnapshot({
      affiliates,
      affiliateCodes,
      users,
      affiliateReferrals,
      affiliateWithdrawals,
    });
    firestoreLoaded = true;
  }

  if (!firestoreLoaded && nodeFirestoreReader) {
    try {
      const nodeSnap = await nodeFirestoreReader();
      if (nodeSnap) {
        applyFirestoreSnapshot(nodeSnap);
      }
    } catch {
      // non-fatal Node Firestore fallback
    }
  }

  // 3. Final enrichment pass: populate missing email/name on all partners from identity maps, payoutSettings, and withdrawals
  for (const [code, partner] of Object.entries(ledger.partners)) {
    const byUid = partner.partnerUid ? identityByUid.get(partner.partnerUid) : undefined;
    const byEmail = partner.partnerEmail ? identityByEmail.get(partner.partnerEmail) : undefined;
    const payout = partner.partnerUid ? ledger.payoutSettings[partner.partnerUid] : undefined;

    const resolvedUid = partner.partnerUid || byEmail?.uid || "";
    const resolvedEmail = partner.partnerEmail || byUid?.email || payout?.partnerEmail || "";
    const resolvedName =
      partner.partnerName && partner.partnerName !== code
        ? partner.partnerName
        : byUid?.name || byEmail?.name || payout?.accountHolderName || (resolvedEmail ? resolvedEmail.split("@")[0] : "") || code;

    ledger.partners[code] = {
      ...partner,
      partnerUid: resolvedUid,
      partnerEmail: resolvedEmail,
      partnerName: resolvedName,
    };
  }

  const relationsChanged = reconcileTeamRelationsInLedger(ledger);
  const duplicationsChanged = syncTeamDuplicationsInLedger(ledger);
  const sequencesAssigned = ensurePartnerSequenceAssignments(ledger);
  if (sequencesAssigned || relationsChanged || duplicationsChanged) {
    try {
      await writeAffiliateLedger(env, ledger);
    } catch {
      // non-fatal sequence/team persist fallback
    }
  }

  if (dataSources.size === 0) {
    dataSources.add("Memori Sesi Server");
  }

  return {
    ledger,
    storageMode,
    dataSources: Array.from(dataSources),
  };
}

function findTeamRelationForIdentity(
  ledger: AffiliateLedgerStore,
  identity: {
    email?: string;
    uid?: string;
    partnerCode?: string;
  }
): AffiliateTeamRelationRecord | null {
  try {
    const relations = ledger.teamRelations;
    if (!relations) return null;
    const cleanEmail = normalizeEmail(identity.email);
    const cleanUid = (identity.uid || "").trim();
    const cleanCode = sanitizePartnerCode(identity.partnerCode);

    if (cleanEmail && relations[cleanEmail]) {
      return relations[cleanEmail];
    }
    if (cleanUid && relations[`uid:${cleanUid}`]) {
      return relations[`uid:${cleanUid}`];
    }
    for (const rel of Object.values(relations)) {
      if (cleanEmail && rel.memberEmail && rel.memberEmail === cleanEmail) return rel;
      if (cleanUid && rel.memberUid && rel.memberUid === cleanUid) return rel;
      if (cleanCode && rel.memberPartnerCode && rel.memberPartnerCode === cleanCode) return rel;
    }
    return null;
  } catch {
    return null;
  }
}

function isSamePersonAsPartner(
  partner: AffiliatePartnerRecord | undefined,
  candidate: { email?: string; uid?: string; partnerCode?: string }
): boolean {
  if (!partner) return false;
  const cCode = sanitizePartnerCode(candidate.partnerCode);
  const cEmail = normalizeEmail(candidate.email);
  const cUid = (candidate.uid || "").trim();
  if (cCode && partner.partnerCode === cCode) return true;
  if (cUid && partner.partnerUid && partner.partnerUid === cUid) return true;
  if (cEmail && partner.partnerEmail && partner.partnerEmail === cEmail) return true;
  return false;
}

function lockTeamLeaderRelationInLedger(
  ledger: AffiliateLedgerStore,
  params: {
    memberEmail?: string;
    memberWhatsapp?: string;
    memberUid?: string;
    memberName?: string;
    memberPartnerCode?: string;
    leaderPartnerCode?: string;
    source: "referral_attribution" | "partner_activation" | "discovery";
  }
): boolean {
  try {
    if (!ledger.teamRelations) {
      ledger.teamRelations = {};
    }
    const cleanEmail = normalizeEmail(params.memberEmail);
    const cleanWhatsapp =
      params.memberWhatsapp && isValidWhatsApp628(params.memberWhatsapp)
        ? params.memberWhatsapp.trim()
        : extractWhatsAppFromInternalEmail(cleanEmail) || "";
    const cleanUid = (params.memberUid || "").trim().slice(0, 128);
    const cleanMemberCode = sanitizePartnerCode(params.memberPartnerCode);
    const leaderCode = sanitizePartnerCode(params.leaderPartnerCode);

    const existing = findTeamRelationForIdentity(ledger, {
      email: cleanEmail,
      uid: cleanUid,
      partnerCode: cleanMemberCode,
    });

    const effectiveLeaderCode = existing?.leaderPartnerCode || leaderCode;
    if (!isValidPartnerCode(effectiveLeaderCode)) {
      return false;
    }

    const leaderPartner = ledger.partners[effectiveLeaderCode];
    // Prevent self-referral
    if (
      (cleanMemberCode && cleanMemberCode === effectiveLeaderCode) ||
      isSamePersonAsPartner(leaderPartner, {
        email: cleanEmail,
        uid: cleanUid,
        partnerCode: cleanMemberCode,
      })
    ) {
      return false;
    }

    const nowMs = Date.now();
    if (existing) {
      let changed = false;
      const next: AffiliateTeamRelationRecord = { ...existing };
      if (!next.memberEmail && isValidEmail(cleanEmail)) {
        next.memberEmail = cleanEmail;
        changed = true;
      }
      if (cleanWhatsapp && !next.memberWhatsapp) {
        next.memberWhatsapp = cleanWhatsapp;
        changed = true;
      }
      if (!next.memberUid && cleanUid) {
        next.memberUid = cleanUid;
        changed = true;
      }
      if (params.memberName && params.memberName.trim() && (!next.memberName || next.memberName === next.memberPartnerCode || next.memberName === "Mitra Tim")) {
        next.memberName = params.memberName.trim().slice(0, 100);
        changed = true;
      }
      if (!next.memberPartnerCode && isValidPartnerCode(cleanMemberCode)) {
        next.memberPartnerCode = cleanMemberCode;
        changed = true;
      }
      if (!next.leaderUid && leaderPartner?.partnerUid) {
        next.leaderUid = leaderPartner.partnerUid;
        changed = true;
      }
      if (!next.leaderEmail && leaderPartner?.partnerEmail) {
        next.leaderEmail = leaderPartner.partnerEmail;
        changed = true;
      }
      if (leaderPartner?.partnerName && (!next.leaderName || next.leaderName === next.leaderPartnerCode)) {
        next.leaderName = leaderPartner.partnerName;
        changed = true;
      }
      if (changed) {
        next.updatedAtMs = nowMs;
        ledger.teamRelations[existing.memberKey] = next;
      }
      if (cleanMemberCode && ledger.partners[cleanMemberCode] && !ledger.partners[cleanMemberCode].teamLeaderCode) {
        ledger.partners[cleanMemberCode] = {
          ...ledger.partners[cleanMemberCode],
          teamLeaderCode: existing.leaderPartnerCode,
          ...(next.leaderUid ? { teamLeaderUid: next.leaderUid } : {}),
          ...(next.leaderName ? { teamLeaderName: next.leaderName } : {}),
        };
        changed = true;
      }
      return changed;
    }

    const memberKey =
      (isValidEmail(cleanEmail) ? cleanEmail : "") ||
      (cleanUid ? `uid:${cleanUid}` : "") ||
      (isValidPartnerCode(cleanMemberCode) ? `code:${cleanMemberCode}` : "");
    if (!memberKey) return false;

    const cleanMemberName =
      (params.memberName || "").trim().slice(0, 100) ||
      (isValidEmail(cleanEmail) ? cleanEmail.split("@")[0] : "") ||
      cleanMemberCode ||
      "Mitra Tim";

    const newRelation: AffiliateTeamRelationRecord = {
      memberKey,
      memberEmail: isValidEmail(cleanEmail) ? cleanEmail : "",
      ...(cleanWhatsapp ? { memberWhatsapp: cleanWhatsapp } : {}),
      memberUid: cleanUid,
      memberName: cleanMemberName,
      memberPartnerCode: isValidPartnerCode(cleanMemberCode) ? cleanMemberCode : "",
      leaderPartnerCode: effectiveLeaderCode,
      leaderUid: leaderPartner?.partnerUid || "",
      leaderEmail: leaderPartner?.partnerEmail || "",
      leaderName: leaderPartner?.partnerName || effectiveLeaderCode,
      lockedAtMs: nowMs,
      updatedAtMs: nowMs,
      source: params.source,
    };

    ledger.teamRelations[memberKey] = newRelation;

    if (cleanMemberCode && ledger.partners[cleanMemberCode] && !ledger.partners[cleanMemberCode].teamLeaderCode) {
      ledger.partners[cleanMemberCode] = {
        ...ledger.partners[cleanMemberCode],
        teamLeaderCode: effectiveLeaderCode,
        ...(newRelation.leaderUid ? { teamLeaderUid: newRelation.leaderUid } : {}),
        ...(newRelation.leaderName ? { teamLeaderName: newRelation.leaderName } : {}),
      };
    }

    return true;
  } catch {
    return false;
  }
}

function reconcileTeamRelationsInLedger(ledger: AffiliateLedgerStore): boolean {
  let changed = false;
  try {
    if (!ledger.teamRelations) {
      ledger.teamRelations = {};
    }

    // 1. Lock from attributions (first-touch referrals)
    for (const attr of Object.values(ledger.attributions)) {
      const matchedPartner = Object.values(ledger.partners).find(
        (p) =>
          (attr.buyerEmail && p.partnerEmail === attr.buyerEmail) ||
          (attr.buyerUid && p.partnerUid === attr.buyerUid)
      );
      if (
        lockTeamLeaderRelationInLedger(ledger, {
          memberEmail: attr.buyerEmail,
          memberUid: attr.buyerUid || matchedPartner?.partnerUid,
          memberName: matchedPartner?.partnerName || attr.buyerName,
          memberPartnerCode: matchedPartner?.partnerCode,
          leaderPartnerCode: attr.partnerCode,
          source: "discovery",
        })
      ) {
        changed = true;
      }
    }

    // 2. Ensure any partner with teamLeaderCode or matching attribution is synced in teamRelations
    for (const partner of Object.values(ledger.partners)) {
      const attr = partner.partnerEmail ? ledger.attributions[partner.partnerEmail] : undefined;
      const leaderCode = partner.teamLeaderCode || attr?.partnerCode || "";
      if (
        lockTeamLeaderRelationInLedger(ledger, {
          memberEmail: partner.partnerEmail,
          memberUid: partner.partnerUid,
          memberName: partner.partnerName,
          memberPartnerCode: partner.partnerCode,
          leaderPartnerCode: leaderCode,
          source: "discovery",
        })
      ) {
        changed = true;
      }
    }

    // 3. Enrich leaderUid / leaderName on existing teamRelations if partner registered/enriched later
    for (const [key, rel] of Object.entries(ledger.teamRelations)) {
      const leaderPartner = ledger.partners[rel.leaderPartnerCode];
      if (!leaderPartner) continue;
      let relDirty = false;
      const next = { ...rel };
      if (!next.leaderUid && leaderPartner.partnerUid) {
        next.leaderUid = leaderPartner.partnerUid;
        relDirty = true;
      }
      if (!next.leaderEmail && leaderPartner.partnerEmail) {
        next.leaderEmail = leaderPartner.partnerEmail;
        relDirty = true;
      }
      if (leaderPartner.partnerName && (!next.leaderName || next.leaderName === next.leaderPartnerCode)) {
        next.leaderName = leaderPartner.partnerName;
        relDirty = true;
      }
      if (relDirty) {
        ledger.teamRelations[key] = next;
        changed = true;
      }
    }
  } catch {
    return changed;
  }
  return changed;
}

function syncTeamDuplicationsInLedger(ledger: AffiliateLedgerStore): boolean {
  let changed = false;
  try {
    if (!ledger.teamDuplications) {
      ledger.teamDuplications = {};
    }
    const existingSourceLeaderKeys = new Set<string>();
    const existingBuyerMemberLeaderKeys = new Set<string>();

    for (const dup of Object.values(ledger.teamDuplications)) {
      if (dup.sourceClosingId && dup.leaderPartnerCode) {
        existingSourceLeaderKeys.add(`${dup.sourceClosingId}::${dup.leaderPartnerCode}`);
      }
      if (dup.buyerEmail && dup.memberPartnerCode && dup.leaderPartnerCode) {
        existingBuyerMemberLeaderKeys.add(
          `${dup.buyerEmail}::${dup.memberPartnerCode}::${dup.leaderPartnerCode}`
        );
      }
    }

    const pushDuplication = (params: {
      closing: AffiliateServerClosingRecord;
      memberCode: string;
      memberUid: string;
      memberName: string;
      memberNumber?: string;
      leaderCode: string;
      leaderPartner?: AffiliatePartnerRecord;
      fallbackLeaderUid?: string;
      layerDepth: 1 | 2;
      commissionEligible: boolean;
      ppValue: number;
      ppDuplicateToUpline: boolean;
      isPromoBlast2027: boolean;
      promoCode?: string;
    }): boolean => {
      const { closing, memberCode, leaderCode, leaderPartner } = params;
      if (!isValidPartnerCode(leaderCode) || leaderCode === memberCode) return false;
      if (
        isSamePersonAsPartner(leaderPartner, {
          partnerCode: memberCode,
          email: normalizeEmail(ledger.partners[memberCode]?.partnerEmail || closing.partnerEmail),
          uid: params.memberUid,
        })
      ) {
        return false;
      }
      if (
        isSamePersonAsPartner(leaderPartner, {
          email: closing.buyerEmail,
          uid: closing.buyerUid,
        })
      ) {
        return false;
      }

      const sourceKey = `${closing.id}::${leaderCode}`;
      const buyerKey = `${closing.buyerEmail}::${memberCode}::${leaderCode}`;
      if (
        existingSourceLeaderKeys.has(sourceKey) ||
        (closing.buyerEmail && existingBuyerMemberLeaderKeys.has(buyerKey))
      ) {
        return false;
      }

      const nowMs = Date.now();
      const dupId = `tdup_${closing.id}_${leaderCode}`.slice(0, 120);
      if (ledger.teamDuplications![dupId]) {
        existingSourceLeaderKeys.add(sourceKey);
        if (closing.buyerEmail) existingBuyerMemberLeaderKeys.add(buyerKey);
        return false;
      }

      ledger.teamDuplications![dupId] = {
        id: dupId,
        sourceClosingId: closing.id,
        sourceOrderRef: closing.orderRef,
        buyerEmail: closing.buyerEmail,
        buyerLabel: closing.buyerLabel,
        memberPartnerCode: memberCode,
        ...(params.memberNumber ? { memberNumber: params.memberNumber } : {}),
        memberUid: params.memberUid,
        memberName: params.memberName,
        leaderPartnerCode: leaderCode,
        leaderUid: leaderPartner?.partnerUid || params.fallbackLeaderUid || "",
        planId: closing.planId,
        planLabel: closing.planLabel,
        planPriceIdr: closing.planPriceIdr,
        memberCommissionIdr: params.commissionEligible ? closing.commissionIdr : 0,
        ppValue: roundPp(params.ppValue),
        ppDuplicateToUpline: params.ppDuplicateToUpline,
        commissionEligible: params.commissionEligible,
        isPromoBlast2027: params.isPromoBlast2027,
        ...(params.promoCode ? { promoCode: params.promoCode } : {}),
        layerDepth: params.layerDepth,
        approvedAtMs: closing.approvedAtMs || nowMs,
        duplicatedAtMs: nowMs,
      };
      existingSourceLeaderKeys.add(sourceKey);
      if (closing.buyerEmail) existingBuyerMemberLeaderKeys.add(buyerKey);
      return true;
    };

    for (const closing of Object.values(ledger.closings)) {
      if (closing.status !== "approved") continue;
      const memberCode = sanitizePartnerCode(closing.partnerCode);
      if (!isValidPartnerCode(memberCode)) continue;

      const memberPartner = ledger.partners[memberCode];
      const memberEmail = normalizeEmail(memberPartner?.partnerEmail || closing.partnerEmail);
      const memberUid = (memberPartner?.partnerUid || closing.partnerUid || "").trim();
      const memberName = memberPartner?.partnerName || closing.partnerName || memberCode;
      const memberNumber = memberPartner?.partnerMemberNumber || closing.partnerMemberNumber;
      const memberLayer: PartnerLayer =
        memberPartner?.partnerLayer || closing.partnerLayer || 1;

      const ppCalc =
        typeof closing.ppValue === "number" && closing.ppValue > 0
          ? {
              ppValue: roundPp(closing.ppValue),
              isPromoBlast2027: Boolean(closing.isPromoBlast2027),
              promoCode: closing.promoCode,
            }
          : calculateTransactionPp({
              planId: closing.planId,
              promoCode: closing.promoCode,
              isPromoBlast2027: closing.isPromoBlast2027,
              createdAtMs: closing.createdAtMs,
              approvedAtMs: closing.approvedAtMs,
              planLabel: closing.planLabel,
              orderRef: closing.orderRef,
            });

      const relation = findTeamRelationForIdentity(ledger, {
        partnerCode: memberCode,
        email: memberEmail,
        uid: memberUid,
      });

      const directLeaderCode = sanitizePartnerCode(
        memberPartner?.referredByCode ||
          relation?.leaderPartnerCode ||
          memberPartner?.teamLeaderCode ||
          (memberEmail ? ledger.attributions[memberEmail]?.partnerCode : "")
      );
      if (!isValidPartnerCode(directLeaderCode) || directLeaderCode === memberCode) continue;

      const directLeaderPartner = ledger.partners[directLeaderCode];
      const isLayer3Member =
        memberLayer === 3 ||
        closing.uplineCommissionEligible === false ||
        directLeaderPartner?.partnerLayer === 2;

      if (isLayer3Member) {
        // Pendaftar C (under Mitra B):
        // - Commission stops completely (commissionEligible = false, Rp 0 for B & A)
        // - PP duplicates to direct sponsor Mitra B (layerDepth 1) AND Team Leader A (layerDepth 2)
        if (
          pushDuplication({
            closing,
            memberCode,
            memberUid,
            memberName,
            memberNumber,
            leaderCode: directLeaderCode,
            leaderPartner: directLeaderPartner,
            fallbackLeaderUid: relation?.leaderUid,
            layerDepth: 1,
            commissionEligible: false,
            ppValue: ppCalc.ppValue,
            ppDuplicateToUpline: true,
            isPromoBlast2027: ppCalc.isPromoBlast2027,
            promoCode: ppCalc.promoCode,
          })
        ) {
          changed = true;
        }

        const rootLeaderCode = sanitizePartnerCode(
          memberPartner?.rootLeaderCode ||
            closing.rootLeaderCode ||
            directLeaderPartner?.rootLeaderCode ||
            directLeaderPartner?.referredByCode ||
            directLeaderPartner?.teamLeaderCode
        );
        if (
          isValidPartnerCode(rootLeaderCode) &&
          rootLeaderCode !== directLeaderCode &&
          rootLeaderCode !== memberCode
        ) {
          const rootLeaderPartner = ledger.partners[rootLeaderCode];
          if (
            pushDuplication({
              closing,
              memberCode,
              memberUid,
              memberName,
              memberNumber,
              leaderCode: rootLeaderCode,
              leaderPartner: rootLeaderPartner,
              fallbackLeaderUid: memberPartner?.rootLeaderId || closing.rootLeaderId,
              layerDepth: 2,
              commissionEligible: false,
              ppValue: ppCalc.ppValue,
              ppDuplicateToUpline: true,
              isPromoBlast2027: ppCalc.isPromoBlast2027,
              promoCode: ppCalc.promoCode,
            })
          ) {
            changed = true;
          }
        }
      } else {
        // Layer 2 Mitra B under Layer 1 Team Leader A:
        // - Counts in A's omsetAllTeamIdr (60%) and PP
        if (
          pushDuplication({
            closing,
            memberCode,
            memberUid,
            memberName,
            memberNumber,
            leaderCode: directLeaderCode,
            leaderPartner: directLeaderPartner,
            fallbackLeaderUid: relation?.leaderUid,
            layerDepth: 1,
            commissionEligible: true,
            ppValue: ppCalc.ppValue,
            ppDuplicateToUpline: true,
            isPromoBlast2027: ppCalc.isPromoBlast2027,
            promoCode: ppCalc.promoCode,
          })
        ) {
          changed = true;
        }
      }
    }
  } catch {
    return changed;
  }
  return changed;
}

function buildTeamLeaderSummaryForPartner(
  ledger: AffiliateLedgerStore,
  params: {
    partnerCode?: string | null;
    uid?: string;
    email?: string;
    includePrivateEmails: boolean;
    periodKey?: string;
    nowMs?: number;
  }
): TeamLeaderSummaryPayload {
  const targetNowMs =
    typeof params.nowMs === "number" && Number.isFinite(params.nowMs) && params.nowMs > 0
      ? params.nowMs
      : Date.now();
  const targetPeriodKey = isValidMonthKey(params.periodKey)
    ? params.periodKey.trim()
    : getWibMonthKey(targetNowMs);
  const periodInfo = getWibMonthWindow(targetPeriodKey, targetNowMs);

  try {
    const cleanCode = sanitizePartnerCode(params.partnerCode);
    const cleanUid = (params.uid || "").trim();
    const cleanEmail = normalizeEmail(params.email);

    const myRelation = findTeamRelationForIdentity(ledger, {
      partnerCode: cleanCode,
      uid: cleanUid,
      email: cleanEmail,
    });
    const selfPartner = cleanCode ? ledger.partners[cleanCode] : undefined;
    const myLeaderCode = sanitizePartnerCode(
      myRelation?.leaderPartnerCode || selfPartner?.teamLeaderCode
    );
    const myLeaderPartner = isValidPartnerCode(myLeaderCode)
      ? ledger.partners[myLeaderCode]
      : undefined;

    const myLeader: TeamLeaderSummaryPayload["myLeader"] =
      isValidPartnerCode(myLeaderCode) && myLeaderCode !== cleanCode
        ? {
            partnerCode: myLeaderCode,
            ...(myLeaderPartner?.partnerMemberNumber
              ? { partnerMemberNumber: myLeaderPartner.partnerMemberNumber }
              : {}),
            partnerName:
              myLeaderPartner?.partnerName ||
              myRelation?.leaderName ||
              selfPartner?.teamLeaderName ||
              myLeaderCode,
            partnerUid:
              myLeaderPartner?.partnerUid || myRelation?.leaderUid || selfPartner?.teamLeaderUid || undefined,
            lockedAtMs: myRelation?.lockedAtMs || selfPartner?.createdAtMs || 0,
          }
        : null;
    const partnerLayer: PartnerLayer = selfPartner?.partnerLayer || (myLeader ? 2 : 1);
    const layerLabel = getPartnerLayerLabel(partnerLayer);

    // Personal confirmed closings in this period for commission, omset, and PP separation
    const personalClosingsInPeriod = Object.values(ledger.closings || {}).filter((closing) => {
      if (closing.status !== "approved") return false;
      const matchesOwner =
        (cleanCode && closing.partnerCode === cleanCode) ||
        (cleanUid && closing.partnerUid && closing.partnerUid === cleanUid) ||
        (cleanEmail && closing.partnerEmail && closing.partnerEmail === cleanEmail);
      if (!matchesOwner) return false;
      return isTimestampInWibMonth(closing.approvedAtMs, targetPeriodKey);
    });
    const personalVolumeIdr = personalClosingsInPeriod.reduce(
      (sum, c) => sum + Math.max(0, Math.round(Number(c.planPriceIdr) || 0)),
      0
    );
    const personalPp = roundPp(
      personalClosingsInPeriod.reduce((sum, c) => {
        if (c.isPromoBlast2027 && typeof c.ppValue === "number" && c.ppValue > 0) {
          return sum + c.ppValue;
        }
        const planPp = getPlanBasePpValue(c.planId, c.planLabel);
        if (typeof c.ppValue === "number" && c.ppValue > planPp) {
          return sum + c.ppValue;
        }
        return sum + planPp;
      }, 0)
    );

    const matchedDuplicationsRaw = Object.values(ledger.teamDuplications || {})
      .filter((dup) => {
        const matchesLeader =
          (cleanCode && dup.leaderPartnerCode === cleanCode) ||
          (cleanUid && dup.leaderUid && dup.leaderUid === cleanUid);
        if (!matchesLeader) return false;
        return isTimestampInWibMonth(dup.approvedAtMs, targetPeriodKey);
      })
      .sort((a, b) => b.approvedAtMs - a.approvedAtMs);

    const memberStatsByCode = new Map<
      string,
      { closingCount: number; totalVolumeIdr: number; ppValue: number }
    >();
    let commissionEligibleTeamVolumeIdr = 0;
    let eligibleMitraCommissionTotalIdr = 0;
    let duplicatedPpRaw = 0;

    const duplications: TeamLeaderDuplicationPublicItem[] = matchedDuplicationsRaw.map((dup) => {
      const planPp = getPlanBasePpValue(dup.planId, dup.planLabel);
      const dupPp = roundPp(
        dup.isPromoBlast2027 && typeof dup.ppValue === "number" && dup.ppValue > 0
          ? dup.ppValue
          : typeof dup.ppValue === "number" && dup.ppValue > planPp
            ? dup.ppValue
            : planPp
      );
      const isCommissionEligible =
        dup.commissionEligible !== false && dup.layerDepth !== 2;
      const computedMitraComm = isCommissionEligible
        ? Math.max(
            0,
            Math.round(
              typeof dup.memberCommissionIdr === "number" && dup.memberCommissionIdr > 0
                ? dup.memberCommissionIdr
                : ((Number(dup.planPriceIdr) || 0) * AFFILIATE_LAYER2_COMMISSION_RATE) / 100
            )
          )
        : 0;
      duplicatedPpRaw += dupPp;
      if (isCommissionEligible) {
        commissionEligibleTeamVolumeIdr += Math.max(0, Math.round(Number(dup.planPriceIdr) || 0));
        eligibleMitraCommissionTotalIdr += computedMitraComm;
      }

      const prevStat = memberStatsByCode.get(dup.memberPartnerCode) || {
        closingCount: 0,
        totalVolumeIdr: 0,
        ppValue: 0,
      };
      memberStatsByCode.set(dup.memberPartnerCode, {
        closingCount: prevStat.closingCount + 1,
        totalVolumeIdr: prevStat.totalVolumeIdr + (dup.planPriceIdr || 0),
        ppValue: roundPp(prevStat.ppValue + dupPp),
      });

      const memberPartner = ledger.partners[dup.memberPartnerCode];
      return {
        id: dup.id,
        sourceClosingId: dup.sourceClosingId,
        sourceOrderRef: dup.sourceOrderRef,
        buyerLabel: dup.buyerLabel,
        ...(params.includePrivateEmails ? { buyerEmail: dup.buyerEmail } : {}),
        memberPartnerCode: dup.memberPartnerCode,
        ...(memberPartner?.partnerMemberNumber || dup.memberNumber
          ? { memberNumber: memberPartner?.partnerMemberNumber || dup.memberNumber }
          : {}),
        memberName: memberPartner?.partnerName || dup.memberName || dup.memberPartnerCode,
        planLabel: dup.planLabel,
        planPriceIdr: dup.planPriceIdr,
        memberCommissionIdr: computedMitraComm,
        ppValue: dupPp,
        ppDuplicateToUpline: dup.ppDuplicateToUpline !== false,
        commissionEligible: isCommissionEligible,
        isPromoBlast2027: Boolean(dup.isPromoBlast2027),
        ...(dup.promoCode ? { promoCode: dup.promoCode } : {}),
        layerDepth: dup.layerDepth === 2 ? 2 : 1,
        approvedAtMs: dup.approvedAtMs,
      };
    });

    const duplicatedPp = roundPp(duplicatedPpRaw);
    const totalPp = roundPp(personalPp + duplicatedPp);

    // PK Team Leader Mitra Superlingo 2026 (v2) strict 2-layer rules:
    // - Layer 1 (Team Leader A, SPRxxx):
    //   Gross Fee = 60% × omsetAllTeamIdr (A direct + Layer 2 B under A, excluding C)
    //   Potongan Komisi Mitra = sum(20% × omset transaksi Mitra B) — MEMOTONG fee leader
    //   Nett Fee = Gross Fee - Potongan Komisi Mitra (efektif 40% × omset mitra + 60% × omset pribadi leader)
    //   Tunjangan target >= Rp50.000.000/bulan: Pulsa Rp250.000 + Transport Rp1.500.000
    // - Layer 2 (Mitra B, SPRxxx-yy): 20% × personalVolumeIdr (direct only)
    // - Layer 3 (Pendaftar C under B): 0% (no commission layer)
    const commissionRate =
      partnerLayer === 1
        ? AFFILIATE_TEAM_LEADER_COMMISSION_RATE
        : partnerLayer === 2
          ? AFFILIATE_LAYER2_COMMISSION_RATE
          : 0;
    const omsetAllTeamIdr =
      partnerLayer === 1
        ? personalVolumeIdr + commissionEligibleTeamVolumeIdr
        : personalVolumeIdr;
    const leaderFinancial = computeTeamLeaderFinancialBreakdown({
      omsetAllTeamIdr: partnerLayer === 1 ? omsetAllTeamIdr : 0,
      mitraCommissionTotalIdr: partnerLayer === 1 ? eligibleMitraCommissionTotalIdr : 0,
    });
    const personalCommissionIdr =
      partnerLayer === 1
        ? Math.round((personalVolumeIdr * AFFILIATE_TEAM_LEADER_COMMISSION_RATE) / 100)
        : partnerLayer === 2
          ? Math.round((personalVolumeIdr * AFFILIATE_LAYER2_COMMISSION_RATE) / 100)
          : 0;
    const teamLeaderCommissionIdr =
      partnerLayer === 1 ? leaderFinancial.leaderNetFeeIdr : 0;
    const effectiveCommissionIdr =
      partnerLayer === 1
        ? leaderFinancial.leaderNetFeeIdr
        : partnerLayer === 2
          ? personalCommissionIdr
          : 0;

    const directMembersMap = new Map<string, TeamLeaderDirectMemberPublicItem>();
    for (const rel of Object.values(ledger.teamRelations || {})) {
      const isLeaderMatch =
        (cleanCode && rel.leaderPartnerCode === cleanCode) ||
        (cleanUid && rel.leaderUid && rel.leaderUid === cleanUid) ||
        (cleanEmail && rel.leaderEmail && rel.leaderEmail === cleanEmail);
      if (!isLeaderMatch) continue;
      if (cleanCode && rel.memberPartnerCode === cleanCode) continue;

      const hasPartnerCode = isValidPartnerCode(rel.memberPartnerCode);
      const memberPartner = hasPartnerCode ? ledger.partners[rel.memberPartnerCode] : undefined;
      const memberWhatsapp =
        (memberPartner?.partnerWhatsapp && isValidWhatsApp628(memberPartner.partnerWhatsapp)
          ? memberPartner.partnerWhatsapp
          : "") ||
        (rel.memberWhatsapp && isValidWhatsApp628(rel.memberWhatsapp) ? rel.memberWhatsapp : "") ||
        extractWhatsAppFromInternalEmail(memberPartner?.partnerEmail || rel.memberEmail) ||
        "";

      // Include active partners OR referred members who registered with WhatsApp 628
      if (!hasPartnerCode && !memberWhatsapp) continue;

      const stats = hasPartnerCode
        ? memberStatsByCode.get(rel.memberPartnerCode) || {
            closingCount: 0,
            totalVolumeIdr: 0,
            ppValue: 0,
          }
        : {
            closingCount: 0,
            totalVolumeIdr: 0,
            ppValue: 0,
          };
      if (
        periodInfo.closed &&
        rel.lockedAtMs > 0 &&
        rel.lockedAtMs >= periodInfo.cutOffAtMs &&
        stats.closingCount === 0
      ) {
        continue;
      }

      const mLayer = memberPartner?.partnerLayer || rel.partnerLayer;
      const mapKey = hasPartnerCode
        ? rel.memberPartnerCode
        : rel.memberUid
          ? `uid:${rel.memberUid}`
          : rel.memberEmail || `wa:${memberWhatsapp}`;
      directMembersMap.set(mapKey, {
        memberPartnerCode: hasPartnerCode ? rel.memberPartnerCode : "",
        ...(memberPartner?.partnerMemberNumber
          ? { partnerMemberNumber: memberPartner.partnerMemberNumber }
          : {}),
        ...(mLayer ? { partnerLayer: mLayer, layerLabel: getPartnerLayerLabel(mLayer) } : {}),
        memberUid: memberPartner?.partnerUid || rel.memberUid,
        memberName:
          memberPartner?.partnerName ||
          rel.memberName ||
          (hasPartnerCode ? rel.memberPartnerCode : memberWhatsapp || "Mitra Baru"),
        ...(params.includePrivateEmails
          ? { memberEmail: memberPartner?.partnerEmail || rel.memberEmail }
          : {}),
        ...(memberWhatsapp ? { memberWhatsapp } : {}),
        lockedAtMs: rel.lockedAtMs,
        closingCount: stats.closingCount,
        totalVolumeIdr: stats.totalVolumeIdr,
        ppValue: stats.ppValue,
        ...(memberPartner?.referredByCode || rel.referredByCode
          ? { referredByCode: memberPartner?.referredByCode || rel.referredByCode }
          : {}),
        commissionEligible: mLayer !== 3 && memberPartner?.commissionEligible !== false,
      });
    }

    // Also include any partner whose partner record directly references cleanCode
    for (const partner of Object.values(ledger.partners)) {
      if (
        partner.teamLeaderCode !== cleanCode &&
        partner.referredByCode !== cleanCode
      ) {
        continue;
      }
      if (partner.partnerCode === cleanCode) continue;
      if (directMembersMap.has(partner.partnerCode)) continue;
      const stats = memberStatsByCode.get(partner.partnerCode) || {
        closingCount: 0,
        totalVolumeIdr: 0,
        ppValue: 0,
      };
      if (
        periodInfo.closed &&
        partner.createdAtMs > 0 &&
        partner.createdAtMs >= periodInfo.cutOffAtMs &&
        stats.closingCount === 0
      ) {
        continue;
      }
      const partnerWa =
        (partner.partnerWhatsapp && isValidWhatsApp628(partner.partnerWhatsapp)
          ? partner.partnerWhatsapp
          : "") || extractWhatsAppFromInternalEmail(partner.partnerEmail);
      directMembersMap.set(partner.partnerCode, {
        memberPartnerCode: partner.partnerCode,
        ...(partner.partnerMemberNumber
          ? { partnerMemberNumber: partner.partnerMemberNumber }
          : {}),
        ...(partner.partnerLayer
          ? { partnerLayer: partner.partnerLayer, layerLabel: getPartnerLayerLabel(partner.partnerLayer) }
          : {}),
        memberUid: partner.partnerUid,
        memberName: partner.partnerName,
        ...(params.includePrivateEmails ? { memberEmail: partner.partnerEmail } : {}),
        ...(partnerWa ? { memberWhatsapp: partnerWa } : {}),
        lockedAtMs: partner.createdAtMs || 0,
        closingCount: stats.closingCount,
        totalVolumeIdr: stats.totalVolumeIdr,
        ppValue: stats.ppValue,
        ...(partner.referredByCode ? { referredByCode: partner.referredByCode } : {}),
        commissionEligible: partner.partnerLayer !== 3 && partner.commissionEligible !== false,
      });
    }

    const directMembers = Array.from(directMembersMap.values()).sort((a, b) => {
      if (b.closingCount !== a.closingCount) return b.closingCount - a.closingCount;
      return (b.lockedAtMs || 0) - (a.lockedAtMs || 0);
    });

    const confirmationsByTierId: Partial<Record<TeamTierId, AffiliateTeamBonusConfirmationRecord>> = {};
    for (const conf of Object.values(ledger.teamBonusConfirmations || {})) {
      const matchesLeader =
        (cleanCode && conf.leaderPartnerCode === cleanCode) ||
        (cleanUid && conf.leaderUid && conf.leaderUid === cleanUid) ||
        (cleanEmail && conf.leaderEmail && conf.leaderEmail === cleanEmail);
      if (!matchesLeader) continue;
      const confPeriodKey = isValidMonthKey(conf.periodKey)
        ? conf.periodKey
        : getWibMonthKey(conf.confirmedAtMs);
      if (confPeriodKey !== targetPeriodKey) continue;
      confirmationsByTierId[conf.tierId] = conf;
    }

    const baseSummary = computeTeamLeaderSummary({
      period: periodInfo,
      myLeader,
      directMembers,
      duplications: duplications.filter((d) => d.commissionEligible !== false && d.layerDepth !== 2),
      confirmationsByTierId,
    });

    return {
      ...baseSummary,
      // Show all duplications (including PP-only duplications from C) in the detail feed
      duplications,
      teamVolumeIdr: commissionEligibleTeamVolumeIdr,
      partnerLayer,
      partnerMemberNumber: selfPartner?.partnerMemberNumber || null,
      layerLabel,
      referredByCode: selfPartner?.referredByCode || myLeaderCode || null,
      rootLeaderId: selfPartner?.rootLeaderId || null,
      rootLeaderCode: selfPartner?.rootLeaderCode || null,
      rootLeaderName: selfPartner?.rootLeaderName || null,
      commissionRate,
      commissionEligible: partnerLayer !== 3 && selfPartner?.commissionEligible !== false,
      personalVolumeIdr,
      personalCommissionIdr,
      omsetAllTeamIdr,
      teamLeaderCommissionIdr,
      leaderGrossFeeIdr: leaderFinancial.leaderGrossFeeIdr,
      mitraCommissionTotalIdr: leaderFinancial.mitraCommissionTotalIdr,
      leaderNetFeeIdr: leaderFinancial.leaderNetFeeIdr,
      allowanceTargetVolumeIdr: leaderFinancial.allowanceTargetVolumeIdr,
      allowanceTargetProgressPct: leaderFinancial.allowanceTargetProgressPct,
      allowanceEligible: partnerLayer === 1 ? leaderFinancial.allowanceEligible : false,
      pulsaAllowanceIdr: partnerLayer === 1 ? leaderFinancial.pulsaAllowanceIdr : 0,
      pulsaAllowanceStatus:
        partnerLayer === 1 ? leaderFinancial.pulsaAllowanceStatus : "Belum Tercapai",
      transportAllowanceIdr: partnerLayer === 1 ? leaderFinancial.transportAllowanceIdr : 0,
      transportAllowanceStatus:
        partnerLayer === 1 ? leaderFinancial.transportAllowanceStatus : "Belum Tercapai",
      totalAllowanceIdr: partnerLayer === 1 ? leaderFinancial.totalAllowanceIdr : 0,
      leaderTakeHomePayIdr:
        partnerLayer === 1 ? leaderFinancial.leaderTakeHomePayIdr : effectiveCommissionIdr,
      effectiveCommissionIdr,
      personalPp,
      duplicatedPp,
      totalPp,
    };
  } catch {
    return createEmptyTeamLeaderSummary(periodInfo);
  }
}

function findPayoutSummaryForPartner(
  ledger: AffiliateLedgerStore,
  params: { partnerCode: string; partnerUid?: string; partnerEmail?: string }
): AffiliateMonthlyPayrollPartnerItem["payoutSummary"] {
  try {
    const cleanUid = (params.partnerUid || "").trim();
    const cleanEmail = normalizeEmail(params.partnerEmail);
    const cleanCode = sanitizePartnerCode(params.partnerCode);
    const matched =
      (cleanUid ? ledger.payoutSettings[cleanUid] : undefined) ||
      Object.values(ledger.payoutSettings || {}).find(
        (item) =>
          (cleanEmail && item.partnerEmail === cleanEmail) ||
          (cleanCode && sanitizePartnerCode(item.partnerCode) === cleanCode)
      );
    if (!matched) return null;
    return {
      payoutType: matched.payoutType,
      providerName: matched.providerName,
      accountNumber: matched.accountNumber,
      accountHolderName: matched.accountHolderName,
    };
  } catch {
    return null;
  }
}

function collectObservedMonthKeys(
  ledger: AffiliateLedgerStore,
  nowMs = Date.now()
): string[] {
  const keys = new Set<string>([getWibMonthKey(nowMs)]);
  try {
    for (const closing of Object.values(ledger.closings || {})) {
      if (closing.approvedAtMs > 0) {
        keys.add(getWibMonthKey(closing.approvedAtMs));
      }
    }
    for (const dup of Object.values(ledger.teamDuplications || {})) {
      if (dup.approvedAtMs > 0) {
        keys.add(getWibMonthKey(dup.approvedAtMs));
      }
    }
    for (const conf of Object.values(ledger.teamBonusConfirmations || {})) {
      if (isValidMonthKey(conf.periodKey)) {
        keys.add(conf.periodKey.trim());
      } else if (conf.confirmedAtMs > 0) {
        keys.add(getWibMonthKey(conf.confirmedAtMs));
      }
    }
    for (const mark of Object.values(ledger.monthlyPayrollMarks || {})) {
      if (isValidMonthKey(mark.periodKey)) {
        keys.add(mark.periodKey.trim());
      }
    }
    for (const rec of Object.values(ledger.monthlyPayrollRecords || {})) {
      if (isValidMonthKey(rec.periodKey)) {
        keys.add(rec.periodKey.trim());
      }
    }
  } catch {
    // non-fatal period key scan fallback
  }
  return Array.from(keys).sort((a, b) => b.localeCompare(a));
}

function syncMonthlyPerformanceArchiveInLedger(
  ledger: AffiliateLedgerStore,
  nowMs = Date.now()
): boolean {
  let changed = false;
  try {
    if (!ledger.monthlyPayrollRecords) {
      ledger.monthlyPayrollRecords = {};
    }
    if (!ledger.monthlyPayrollMarks) {
      ledger.monthlyPayrollMarks = {};
    }

    const periodKeys = collectObservedMonthKeys(ledger, nowMs);
    const activePeriodKey = getWibMonthKey(nowMs);

    const allCodes = new Set<string>(Object.keys(ledger.partners || {}));
    for (const closing of Object.values(ledger.closings || {})) {
      if (isValidPartnerCode(closing.partnerCode)) allCodes.add(closing.partnerCode);
    }
    for (const attr of Object.values(ledger.attributions || {})) {
      if (isValidPartnerCode(attr.partnerCode)) allCodes.add(attr.partnerCode);
    }
    for (const dup of Object.values(ledger.teamDuplications || {})) {
      if (isValidPartnerCode(dup.leaderPartnerCode)) allCodes.add(dup.leaderPartnerCode);
      if (isValidPartnerCode(dup.memberPartnerCode)) allCodes.add(dup.memberPartnerCode);
    }
    for (const rel of Object.values(ledger.teamRelations || {})) {
      if (isValidPartnerCode(rel.leaderPartnerCode)) allCodes.add(rel.leaderPartnerCode);
      if (isValidPartnerCode(rel.memberPartnerCode)) allCodes.add(rel.memberPartnerCode);
    }

    for (const periodKey of periodKeys) {
      const win = getWibMonthWindow(periodKey, nowMs);
      for (const code of allCodes) {
        if (!isValidPartnerCode(code)) continue;
        const meta = ledger.partners[code];
        const partnerClosings = Object.values(ledger.closings || {}).filter(
          (c) =>
            c.partnerCode === code &&
            c.status === "approved" &&
            isTimestampInWibMonth(c.approvedAtMs, periodKey)
        );
        const personalClosingCount = partnerClosings.length;
        const personalVolumeIdr = partnerClosings.reduce(
          (sum, c) => sum + (c.planPriceIdr || 0),
          0
        );
        const personalCommissionIdr = partnerClosings.reduce(
          (sum, c) => sum + (c.commissionIdr || 0),
          0
        );

        const partnerUid = meta?.partnerUid || partnerClosings[0]?.partnerUid || "";
        const partnerEmail = meta?.partnerEmail || partnerClosings[0]?.partnerEmail || "";
        const partnerName = meta?.partnerName || partnerClosings[0]?.partnerName || code;

        const tl = buildTeamLeaderSummaryForPartner(ledger, {
          partnerCode: code,
          uid: partnerUid,
          email: partnerEmail,
          includePrivateEmails: true,
          periodKey,
          nowMs,
        });

        const payrollId = makeMonthlyPayrollId(periodKey, code);
        const mark = ledger.monthlyPayrollMarks[payrollId];
        const existingRecord = ledger.monthlyPayrollRecords[payrollId];

        const hasActivity =
          personalClosingCount > 0 ||
          tl.teamClosingsCount > 0 ||
          tl.totalConfirmedBonusIdr > 0 ||
          tl.totalPendingBonusIdr > 0 ||
          Boolean(mark);

        const registeredByCutoff =
          Boolean(meta) &&
          (!meta.createdAtMs || meta.createdAtMs <= win.cutOffAtMs);

        if (periodKey !== activePeriodKey && !hasActivity && !registeredByCutoff) {
          continue;
        }

        const payrollStatus: AffiliateMonthlyPayrollStatus = mark?.paid
          ? "Sudah Dibayar"
          : win.closed
            ? "Siap Penggajian"
            : "Periode Berjalan";

        const payoutSummary = findPayoutSummaryForPartner(ledger, {
          partnerCode: code,
          partnerUid,
          partnerEmail,
        });

        const effectiveComm =
          typeof tl.effectiveCommissionIdr === "number"
            ? tl.effectiveCommissionIdr
            : personalCommissionIdr;
        const totalAllowanceIdr =
          tl.partnerLayer === 1 ? tl.totalAllowanceIdr ?? 0 : 0;
        const leaderTakeHomePayIdr =
          tl.partnerLayer === 1
            ? tl.leaderTakeHomePayIdr ?? effectiveComm + totalAllowanceIdr
            : effectiveComm;
        const totalPayableIdr = leaderTakeHomePayIdr + tl.totalConfirmedBonusIdr;

        const nextRecord: AffiliateMonthlyPayrollPartnerItem = {
          id: payrollId,
          periodKey,
          periodLabel: win.label,
          cutOffAtMs: win.cutOffAtMs,
          cutOffLabel: win.cutOffLabel,
          periodClosed: win.closed,
          partnerCode: code,
          partnerUid,
          partnerEmail,
          partnerName,
          ...(meta?.partnerMemberNumber ? { partnerMemberNumber: meta.partnerMemberNumber } : {}),
          ...(tl.partnerLayer ? { partnerLayer: tl.partnerLayer } : {}),
          payoutSummary,
          personalClosingCount,
          personalVolumeIdr,
          personalCommissionIdr: tl.personalCommissionIdr ?? personalCommissionIdr,
          omsetAllTeamIdr: tl.omsetAllTeamIdr ?? personalVolumeIdr,
          leaderGrossFeeIdr: tl.leaderGrossFeeIdr ?? 0,
          mitraCommissionTotalIdr: tl.mitraCommissionTotalIdr ?? 0,
          leaderNetFeeIdr: tl.leaderNetFeeIdr ?? 0,
          pulsaAllowanceIdr: tl.pulsaAllowanceIdr ?? 0,
          transportAllowanceIdr: tl.transportAllowanceIdr ?? 0,
          totalAllowanceIdr,
          leaderTakeHomePayIdr,
          effectiveCommissionIdr: effectiveComm,
          personalPp: tl.personalPp ?? 0,
          duplicatedPp: tl.duplicatedPp ?? 0,
          totalPp: tl.totalPp ?? 0,
          directMembersCount: tl.directMembers.length,
          teamClosingsCount: tl.teamClosingsCount,
          teamVolumeIdr: tl.teamVolumeIdr,
          highestReachedTierId: tl.highestReachedTier?.tier.id ?? null,
          highestReachedTierName: tl.highestReachedTier?.tier.name ?? null,
          teamBonusStatus: tl.overallStatus,
          teamConfirmedBonusIdr: tl.totalConfirmedBonusIdr,
          teamPendingBonusIdr: tl.totalPendingBonusIdr,
          teamTiers: tl.tiers,
          totalPayableIdr,
          payrollStatus,
          paidAtMs: mark?.paid ? mark.paidAtMs : null,
          paidBy: mark?.paid ? mark.paidBy : null,
          ...(mark?.note ? { payrollNote: mark.note } : {}),
          recordedAtMs: existingRecord?.recordedAtMs || nowMs,
        };

        if (
          !existingRecord ||
          existingRecord.periodClosed !== nextRecord.periodClosed ||
          existingRecord.personalClosingCount !== nextRecord.personalClosingCount ||
          existingRecord.personalVolumeIdr !== nextRecord.personalVolumeIdr ||
          existingRecord.personalCommissionIdr !== nextRecord.personalCommissionIdr ||
          existingRecord.omsetAllTeamIdr !== nextRecord.omsetAllTeamIdr ||
          existingRecord.leaderGrossFeeIdr !== nextRecord.leaderGrossFeeIdr ||
          existingRecord.mitraCommissionTotalIdr !== nextRecord.mitraCommissionTotalIdr ||
          existingRecord.leaderNetFeeIdr !== nextRecord.leaderNetFeeIdr ||
          existingRecord.totalAllowanceIdr !== nextRecord.totalAllowanceIdr ||
          existingRecord.leaderTakeHomePayIdr !== nextRecord.leaderTakeHomePayIdr ||
          existingRecord.effectiveCommissionIdr !== nextRecord.effectiveCommissionIdr ||
          existingRecord.totalPp !== nextRecord.totalPp ||
          existingRecord.partnerMemberNumber !== nextRecord.partnerMemberNumber ||
          existingRecord.teamClosingsCount !== nextRecord.teamClosingsCount ||
          existingRecord.teamVolumeIdr !== nextRecord.teamVolumeIdr ||
          existingRecord.teamConfirmedBonusIdr !== nextRecord.teamConfirmedBonusIdr ||
          existingRecord.teamPendingBonusIdr !== nextRecord.teamPendingBonusIdr ||
          existingRecord.payrollStatus !== nextRecord.payrollStatus ||
          existingRecord.totalPayableIdr !== nextRecord.totalPayableIdr ||
          existingRecord.directMembersCount !== nextRecord.directMembersCount ||
          existingRecord.paidAtMs !== nextRecord.paidAtMs
        ) {
          ledger.monthlyPayrollRecords[payrollId] = nextRecord;
          changed = true;
        }
      }
    }
  } catch {
    return changed;
  }
  return changed;
}

function buildMonthlyPayrollPeriods(
  ledger: AffiliateLedgerStore,
  options: { includePrivateEmails: boolean; nowMs?: number }
): AffiliateMonthlyPayrollPeriodSummary[] {
  const nowMs =
    typeof options.nowMs === "number" && Number.isFinite(options.nowMs) && options.nowMs > 0
      ? options.nowMs
      : Date.now();
  try {
    syncMonthlyPerformanceArchiveInLedger(ledger, nowMs);
    const periodKeys = collectObservedMonthKeys(ledger, nowMs);
    const recordsByPeriod = new Map<string, AffiliateMonthlyPayrollPartnerItem[]>();

    for (const rec of Object.values(ledger.monthlyPayrollRecords || {})) {
      const list = recordsByPeriod.get(rec.periodKey) || [];
      list.push(
        options.includePrivateEmails
          ? rec
          : {
              ...rec,
              partnerEmail: "",
              payoutSummary: undefined,
            }
      );
      recordsByPeriod.set(rec.periodKey, list);
    }

    return periodKeys.map((periodKey) => {
      const period = getWibMonthWindow(periodKey, nowMs);
      const records = (recordsByPeriod.get(periodKey) || []).sort((a, b) => {
        if (b.totalPayableIdr !== a.totalPayableIdr) {
          return b.totalPayableIdr - a.totalPayableIdr;
        }
        const aActivity = a.personalClosingCount + a.teamClosingsCount;
        const bActivity = b.personalClosingCount + b.teamClosingsCount;
        if (bActivity !== aActivity) return bActivity - aActivity;
        return a.partnerCode.localeCompare(b.partnerCode);
      });

      let activePerformersCount = 0;
      let totalPersonalClosings = 0;
      let totalPersonalVolumeIdr = 0;
      let totalPersonalCommissionIdr = 0;
      let totalTeamClosings = 0;
      let totalTeamVolumeIdr = 0;
      let totalTeamConfirmedBonusIdr = 0;
      let totalTeamPendingBonusIdr = 0;
      let totalPayableIdr = 0;
      let paidPartnersCount = 0;

      for (const r of records) {
        if (r.personalClosingCount > 0 || r.teamClosingsCount > 0 || r.totalPayableIdr > 0) {
          activePerformersCount += 1;
        }
        totalPersonalClosings += r.personalClosingCount;
        totalPersonalVolumeIdr += r.personalVolumeIdr;
        totalPersonalCommissionIdr += r.personalCommissionIdr;
        totalTeamClosings += r.teamClosingsCount;
        totalTeamVolumeIdr += r.teamVolumeIdr;
        totalTeamConfirmedBonusIdr += r.teamConfirmedBonusIdr;
        totalTeamPendingBonusIdr += r.teamPendingBonusIdr;
        totalPayableIdr += r.totalPayableIdr;
        if (r.payrollStatus === "Sudah Dibayar") {
          paidPartnersCount += 1;
        }
      }

      return {
        period,
        partnerCount: records.length,
        activePerformersCount,
        totalPersonalClosings,
        totalPersonalVolumeIdr,
        totalPersonalCommissionIdr,
        totalTeamClosings,
        totalTeamVolumeIdr,
        totalTeamConfirmedBonusIdr,
        totalTeamPendingBonusIdr,
        totalPayableIdr,
        paidPartnersCount,
        records,
      };
    });
  } catch {
    return [];
  }
}

export async function registerAffiliatePartnerInStore(params: {
  env: AffiliateEnv;
  partnerCode: string;
  partnerUid: string;
  partnerEmail: string;
  partnerWhatsapp?: string;
  partnerName?: string;
  referredByCode?: string;
}): Promise<{
  partner: AffiliatePartnerRecord;
  storageMode: "supabase" | "memory";
}> {
  return withLedgerLock(async () => {
    const code = sanitizePartnerCode(params.partnerCode);
    if (!isValidPartnerCode(code)) {
      throw new Error("Kode mitra tidak valid.");
    }
    const cleanEmail = normalizeEmail(params.partnerEmail);
    const cleanWhatsapp =
      params.partnerWhatsapp && isValidWhatsApp628(params.partnerWhatsapp)
        ? params.partnerWhatsapp.trim()
        : extractWhatsAppFromInternalEmail(cleanEmail) || "";
    const cleanUid = (params.partnerUid || "").trim().slice(0, 128);
    const cleanName =
      (params.partnerName || "").trim().slice(0, 100) ||
      cleanWhatsapp ||
      cleanEmail.split("@")[0] ||
      code;

    let { ledger } = await readAffiliateLedger(params.env);
    if (!ledger.partners[code]?.partnerLayer) {
      const discovered = await discoverComprehensiveAffiliateState(params.env);
      ledger = discovered.ledger;
    }

    const nowMs = Date.now();
    const existing = ledger.partners[code];

    // Prevent hijacking an existing code owned by a different user
    if (
      existing &&
      existing.partnerUid &&
      cleanUid &&
      existing.partnerUid !== cleanUid &&
      existing.partnerEmail &&
      cleanEmail &&
      existing.partnerEmail !== cleanEmail
    ) {
      return {
        partner: existing,
        storageMode: "memory",
      };
    }

    const createdAtMs = existing?.createdAtMs || nowMs;
    const candidateRef = sanitizePartnerCode(
      existing?.referredByCode ||
        existing?.teamLeaderCode ||
        (cleanEmail ? ledger.attributions[cleanEmail]?.partnerCode : "") ||
        params.referredByCode
    );
    const resolvedWhatsapp = cleanWhatsapp || existing?.partnerWhatsapp || "";
    const nextRecord: AffiliatePartnerRecord = {
      partnerCode: code,
      partnerUid: cleanUid || existing?.partnerUid || "",
      partnerEmail: cleanEmail || existing?.partnerEmail || "",
      ...(resolvedWhatsapp ? { partnerWhatsapp: resolvedWhatsapp } : {}),
      partnerName: cleanName || existing?.partnerName || code,
      ...(existing?.partnerSequence ? { partnerSequence: existing.partnerSequence } : {}),
      ...(existing?.sprLeaderSequence ? { sprLeaderSequence: existing.sprLeaderSequence } : {}),
      ...(existing?.sprChildSequence ? { sprChildSequence: existing.sprChildSequence } : {}),
      ...(existing?.partnerMemberNumber ? { partnerMemberNumber: existing.partnerMemberNumber } : {}),
      ...(existing?.partnerLayer ? { partnerLayer: existing.partnerLayer } : {}),
      ...(isValidPartnerCode(candidateRef) && candidateRef !== code
        ? { referredByCode: candidateRef }
        : {}),
      ...(existing?.rootLeaderId ? { rootLeaderId: existing.rootLeaderId } : {}),
      ...(existing?.rootLeaderCode ? { rootLeaderCode: existing.rootLeaderCode } : {}),
      ...(existing?.rootLeaderName ? { rootLeaderName: existing.rootLeaderName } : {}),
      ...(existing?.teamLeaderCode ? { teamLeaderCode: existing.teamLeaderCode } : {}),
      ...(existing?.teamLeaderUid ? { teamLeaderUid: existing.teamLeaderUid } : {}),
      ...(existing?.teamLeaderName ? { teamLeaderName: existing.teamLeaderName } : {}),
      active: true,
      commissionRate: existing?.commissionRate ?? AFFILIATE_DEFAULT_COMMISSION_RATE,
      createdAtMs,
      updatedAtMs: nowMs,
    };
    ledger.partners[code] = nextRecord;

    // Permanently lock Team Leader / Sponsor relation BEFORE assigning SPR hierarchy numbers
    try {
      const existingRelation = findTeamRelationForIdentity(ledger, {
        email: cleanEmail,
        uid: cleanUid,
        partnerCode: code,
      });
      const candidateLeaderCode = sanitizePartnerCode(
        existingRelation?.leaderPartnerCode ||
          existing?.referredByCode ||
          existing?.teamLeaderCode ||
          (cleanEmail ? ledger.attributions[cleanEmail]?.partnerCode : "") ||
          params.referredByCode
      );
      if (isValidPartnerCode(candidateLeaderCode) && candidateLeaderCode !== code) {
        lockTeamLeaderRelationInLedger(ledger, {
          memberEmail: cleanEmail,
          memberUid: cleanUid,
          memberName: cleanName,
          memberPartnerCode: code,
          leaderPartnerCode: candidateLeaderCode,
          source: "partner_activation",
        });
      }
      reconcileTeamRelationsInLedger(ledger);
      ensurePartnerSequenceAssignments(ledger);
      syncTeamDuplicationsInLedger(ledger);
    } catch {
      ensurePartnerSequenceAssignments(ledger);
    }

    const finalRecord = ledger.partners[code] || nextRecord;

    // Backfill partner info onto existing closings/recap items if they only had partnerCode earlier
    for (const closing of Object.values(ledger.closings)) {
      if (closing.partnerCode === code) {
        if (!closing.partnerUid && finalRecord.partnerUid) {
          closing.partnerUid = finalRecord.partnerUid;
        }
        if (!closing.partnerEmail && finalRecord.partnerEmail) {
          closing.partnerEmail = finalRecord.partnerEmail;
        }
        if (
          (!closing.partnerName || closing.partnerName === code) &&
          finalRecord.partnerName
        ) {
          closing.partnerName = finalRecord.partnerName;
        }
        if (!closing.partnerMemberNumber && finalRecord.partnerMemberNumber) {
          closing.partnerMemberNumber = finalRecord.partnerMemberNumber;
        }
      }
    }

    const [ledgerMode, authOrRowSynced] = await Promise.all([
      writeAffiliateLedger(params.env, ledger),
      syncPartnerToSupabaseAuthAndTable({ env: params.env, partner: finalRecord }),
    ]);
    return {
      partner: finalRecord,
      storageMode: ledgerMode === "supabase" || authOrRowSynced ? "supabase" : "memory",
    };
  });
}

export async function recordBuyerAffiliateAttributionInStore(params: {
  env: AffiliateEnv;
  buyerEmail: string;
  buyerWhatsapp?: string;
  buyerUid?: string;
  buyerName?: string;
  partnerCode: string;
  pendingPlanId?: string | null;
  pendingOrderRef?: string | null;
}): Promise<{
  recorded: boolean;
  reason?: string;
  attribution?: AffiliateAttributionRecord;
  storageMode: "supabase" | "memory";
}> {
  const buyerEmail = normalizeEmail(params.buyerEmail);
  const buyerWhatsapp =
    params.buyerWhatsapp && isValidWhatsApp628(params.buyerWhatsapp)
      ? params.buyerWhatsapp.trim()
      : extractWhatsAppFromInternalEmail(buyerEmail) || "";
  const partnerCode = sanitizePartnerCode(params.partnerCode);
  const buyerUid = (params.buyerUid || "").trim().slice(0, 128);
  const buyerName = (params.buyerName || "").trim().slice(0, 100);

  if (!isValidEmail(buyerEmail) || !isValidPartnerCode(partnerCode)) {
    return { recorded: false, reason: "invalid_params", storageMode: "memory" };
  }

  const { ledger, storageMode: readMode } = await readAffiliateLedger(params.env);
  const partner = ledger.partners[partnerCode];

  // Prevent self-referral
  if (
    partner &&
    ((partner.partnerUid && buyerUid && partner.partnerUid === buyerUid) ||
      (partner.partnerEmail && partner.partnerEmail === buyerEmail))
  ) {
    return { recorded: false, reason: "self_referral", storageMode: readMode };
  }

  const existingAttribution = ledger.attributions[buyerEmail];
  const nowMs = Date.now();

  let safePendingPlanId: MayarPlanId | undefined = existingAttribution?.pendingPlanId;
  if (
    params.pendingPlanId === "30_days" ||
    params.pendingPlanId === "60_days" ||
    params.pendingPlanId === "90_days" ||
    params.pendingPlanId === "180_days" ||
    params.pendingPlanId === "365_days" ||
    params.pendingPlanId === "test_1_day"
  ) {
    safePendingPlanId = params.pendingPlanId;
  }

  // First-touch attribution wins for partnerCode so attribution cannot be overwritten later
  const resolvedPartnerCode = existingAttribution?.partnerCode || partnerCode;
  const resolvedBuyerWhatsapp = buyerWhatsapp || existingAttribution?.buyerWhatsapp || "";
  const nextAttr: AffiliateAttributionRecord = {
    buyerEmail,
    ...(resolvedBuyerWhatsapp ? { buyerWhatsapp: resolvedBuyerWhatsapp } : {}),
    buyerUid: buyerUid || existingAttribution?.buyerUid || "",
    buyerName: buyerName || existingAttribution?.buyerName || "",
    partnerCode: resolvedPartnerCode,
    pendingPlanId: safePendingPlanId,
    pendingOrderRef:
      (params.pendingOrderRef || "").trim().slice(0, 100) ||
      existingAttribution?.pendingOrderRef,
    capturedAtMs: existingAttribution?.capturedAtMs || nowMs,
    updatedAtMs: nowMs,
  };

  ledger.attributions[buyerEmail] = nextAttr;
  try {
    const matchedPartner = Object.values(ledger.partners).find(
      (p) =>
        (buyerEmail && p.partnerEmail === buyerEmail) ||
        (buyerUid && p.partnerUid === buyerUid)
    );
    lockTeamLeaderRelationInLedger(ledger, {
      memberEmail: buyerEmail,
      memberWhatsapp: resolvedBuyerWhatsapp || matchedPartner?.partnerWhatsapp,
      memberUid: buyerUid || matchedPartner?.partnerUid,
      memberName: matchedPartner?.partnerName || buyerName,
      memberPartnerCode: matchedPartner?.partnerCode,
      leaderPartnerCode: resolvedPartnerCode,
      source: "referral_attribution",
    });
  } catch {
    // non-fatal team relation lock fallback
  }
  const [writeMode] = await Promise.all([
    writeAffiliateLedger(params.env, ledger),
    syncAttributionToSupabaseAuthMeta({ env: params.env, attribution: nextAttr }),
  ]);
  return {
    recorded: true,
    attribution: nextAttr,
    storageMode: writeMode,
  };
}

export async function approveAffiliateCommissionForAdminActivation(params: {
  env: AffiliateEnv;
  buyerEmail: string;
  buyerName?: string;
  durationDays: number;
  planId?: string | null;
  promoCode?: string | null;
}): Promise<AdminActivationCommissionResult> {
  return withLedgerLock(async () => {
    const cleanEmail = normalizeEmail(params.buyerEmail);
    if (!isValidEmail(cleanEmail)) {
      return {
        credited: false,
        duplicatePrevented: false,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        storageMode: "memory",
      };
    }

    const { ledger, storageMode: readMode } = await discoverComprehensiveAffiliateState(params.env);
    ensurePartnerSequenceAssignments(ledger);

    // Strict anti-duplication: if an approved closing already exists for this buyer, return immediately without adding commission
    const existingClosing = ledger.closings[cleanEmail];
    if (existingClosing && existingClosing.status === "approved") {
      return {
        credited: false,
        duplicatePrevented: true,
        partnerCode: existingClosing.partnerCode,
        partnerName: existingClosing.partnerName,
        partnerEmail: existingClosing.partnerEmail,
        partnerMemberNumber: existingClosing.partnerMemberNumber,
        partnerLayer: existingClosing.partnerLayer,
        planId: existingClosing.planId,
        planLabel: existingClosing.planLabel,
        planPriceIdr: existingClosing.planPriceIdr,
        commissionRate: existingClosing.commissionRate,
        commissionIdr: existingClosing.commissionIdr,
        ppValue: existingClosing.ppValue,
        isPromoBlast2027: existingClosing.isPromoBlast2027,
        ppDuplicateToUpline: existingClosing.ppDuplicateToUpline,
        uplineCommissionEligible: existingClosing.uplineCommissionEligible,
        closing: existingClosing,
        storageMode: readMode,
      };
    }

    const attribution = ledger.attributions[cleanEmail];
    if (!attribution || !isValidPartnerCode(attribution.partnerCode)) {
      return {
        credited: false,
        duplicatePrevented: false,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        storageMode: readMode,
      };
    }

    const partner = ledger.partners[attribution.partnerCode];
    if (
      partner &&
      ((partner.partnerEmail && partner.partnerEmail === cleanEmail) ||
        (partner.partnerUid && attribution.buyerUid && partner.partnerUid === attribution.buyerUid))
    ) {
      return {
        credited: false,
        duplicatePrevented: false,
        commissionRate: AFFILIATE_DEFAULT_COMMISSION_RATE,
        storageMode: readMode,
      };
    }

    const pricing = resolvePlanFromDurationOrId({
      planId: params.planId,
      durationDays: params.durationDays,
    });

    const nowMs = Date.now();
    const safeOrderRef =
      attribution.pendingOrderRef ||
      `ADM-${Math.round(params.durationDays)}D-${nowMs.toString(36).slice(-5).toUpperCase()}`;

    // Strict 2-layer commission rule:
    // - Layer 1 (Team Leader A, SPRxxx): 60%
    // - Layer 2 (Mitra B, SPRxxx-yy): 20%
    // - Layer 3 (Pendaftar C under Mitra B): 0%, uplineCommissionEligible = false, ppDuplicateToUpline = true
    const partnerLayer: PartnerLayer = partner?.partnerLayer || 1;
    const isLayer3 = partnerLayer === 3;
    const effectiveCommissionRate =
      partnerLayer === 1
        ? AFFILIATE_TEAM_LEADER_COMMISSION_RATE
        : partnerLayer === 2
          ? AFFILIATE_LAYER2_COMMISSION_RATE
          : 0;
    const effectiveCommissionIdr = isLayer3
      ? 0
      : Math.round((pricing.planPriceIdr * effectiveCommissionRate) / 100);

    const ppCalc = calculateTransactionPp({
      planId: pricing.planId,
      promoCode: params.promoCode,
      createdAtMs: attribution.capturedAtMs || nowMs,
      approvedAtMs: nowMs,
      planLabel: pricing.planLabel,
      orderRef: safeOrderRef,
    });

    const closingRecord: AffiliateServerClosingRecord = {
      id: `aff_${cleanEmail}_${nowMs.toString(36)}`,
      buyerEmail: cleanEmail,
      buyerUid: attribution.buyerUid || "",
      buyerLabel: maskBuyerLabel(
        params.buyerName || attribution.buyerName,
        cleanEmail
      ),
      partnerCode: attribution.partnerCode,
      partnerUid: partner?.partnerUid || "",
      partnerEmail: partner?.partnerEmail || "",
      partnerName: partner?.partnerName || attribution.partnerCode,
      ...(partner?.partnerMemberNumber ? { partnerMemberNumber: partner.partnerMemberNumber } : {}),
      partnerLayer,
      ...(partner?.referredByCode ? { referredByCode: partner.referredByCode } : {}),
      ...(partner?.rootLeaderId ? { rootLeaderId: partner.rootLeaderId } : {}),
      ...(partner?.rootLeaderCode ? { rootLeaderCode: partner.rootLeaderCode } : {}),
      commissionEligible: !isLayer3,
      uplineCommissionEligible: !isLayer3,
      ppDuplicateToUpline: partnerLayer !== 1,
      ppValue: ppCalc.ppValue,
      ...(ppCalc.promoCode ? { promoCode: ppCalc.promoCode } : {}),
      isPromoBlast2027: ppCalc.isPromoBlast2027,
      planId: pricing.planId,
      planLabel: pricing.planLabel,
      planPriceIdr: pricing.planPriceIdr,
      commissionRate: effectiveCommissionRate,
      commissionIdr: effectiveCommissionIdr,
      status: "approved",
      source: "admin_activate",
      orderRef: safeOrderRef,
      createdAtMs: attribution.capturedAtMs || nowMs,
      approvedAtMs: nowMs,
    };

    ledger.closings[cleanEmail] = closingRecord;
    try {
      reconcileTeamRelationsInLedger(ledger);
      ensurePartnerSequenceAssignments(ledger);
      syncTeamDuplicationsInLedger(ledger);
      syncMonthlyPerformanceArchiveInLedger(ledger, nowMs);
    } catch {
      // non-fatal team performance duplication fallback
    }
    const writeMode = await writeAffiliateLedger(params.env, ledger);

    return {
      credited: true,
      duplicatePrevented: false,
      partnerCode: closingRecord.partnerCode,
      partnerName: closingRecord.partnerName,
      partnerEmail: closingRecord.partnerEmail,
      partnerMemberNumber: closingRecord.partnerMemberNumber,
      partnerLayer,
      planId: closingRecord.planId,
      planLabel: closingRecord.planLabel,
      planPriceIdr: closingRecord.planPriceIdr,
      commissionRate: effectiveCommissionRate,
      commissionIdr: closingRecord.commissionIdr,
      ppValue: ppCalc.ppValue,
      isPromoBlast2027: ppCalc.isPromoBlast2027,
      ppDuplicateToUpline: closingRecord.ppDuplicateToUpline,
      uplineCommissionEligible: closingRecord.uplineCommissionEligible,
      closing: closingRecord,
      storageMode: writeMode,
    };
  });
}

export async function getAffiliateRecapForAdmin(
  env: AffiliateEnv,
  nowMs = Date.now()
): Promise<AdminAffiliateRecapPayload> {
  const { ledger, storageMode, dataSources } = await discoverComprehensiveAffiliateState(env);
  const targetNowMs =
    typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0 ? nowMs : Date.now();
  const activePeriodKey = getWibMonthKey(targetNowMs);
  const activePeriod = getWibMonthWindow(activePeriodKey, targetNowMs);

  try {
    const relUpdated = reconcileTeamRelationsInLedger(ledger);
    const seqUpdated = ensurePartnerSequenceAssignments(ledger);
    const dupUpdated = syncTeamDuplicationsInLedger(ledger);
    const archiveUpdated = syncMonthlyPerformanceArchiveInLedger(ledger, targetNowMs);
    if (relUpdated || seqUpdated || dupUpdated || archiveUpdated) {
      await writeAffiliateLedger(env, ledger).catch(() => {});
    }
  } catch {
    // non-fatal team sync fallback
  }

  const activeReferralCountByPartner = new Map<string, Set<string>>();
  for (const attr of Object.values(ledger.attributions)) {
    if (!isTimestampInWibMonth(attr.capturedAtMs, activePeriodKey)) continue;
    const set = activeReferralCountByPartner.get(attr.partnerCode) || new Set<string>();
    set.add(attr.buyerEmail);
    activeReferralCountByPartner.set(attr.partnerCode, set);
  }

  const lifetimeClosingsByPartner = new Map<string, AffiliateServerClosingRecord[]>();
  const activeClosingsByPartner = new Map<string, AffiliateServerClosingRecord[]>();
  const allClosings: AffiliateServerClosingRecord[] = [];
  const activePeriodAllClosings: AffiliateServerClosingRecord[] = [];

  for (const closing of Object.values(ledger.closings)) {
    const partnerMeta = ledger.partners[closing.partnerCode];
    const enriched: AffiliateServerClosingRecord = partnerMeta
      ? {
          ...closing,
          partnerUid: closing.partnerUid || partnerMeta.partnerUid,
          partnerEmail: closing.partnerEmail || partnerMeta.partnerEmail,
          partnerMemberNumber: closing.partnerMemberNumber || partnerMeta.partnerMemberNumber,
          partnerLayer: closing.partnerLayer || partnerMeta.partnerLayer,
          partnerName:
            closing.partnerName && closing.partnerName !== closing.partnerCode
              ? closing.partnerName
              : partnerMeta.partnerName,
        }
      : closing;
    allClosings.push(enriched);

    const lifetimeList = lifetimeClosingsByPartner.get(enriched.partnerCode) || [];
    lifetimeList.push(enriched);
    lifetimeClosingsByPartner.set(enriched.partnerCode, lifetimeList);

    if (isTimestampInWibMonth(enriched.approvedAtMs, activePeriodKey)) {
      activePeriodAllClosings.push(enriched);
      const activeList = activeClosingsByPartner.get(enriched.partnerCode) || [];
      activeList.push(enriched);
      activeClosingsByPartner.set(enriched.partnerCode, activeList);

      const refSet =
        activeReferralCountByPartner.get(enriched.partnerCode) || new Set<string>();
      refSet.add(enriched.buyerEmail || enriched.buyerUid || enriched.id);
      activeReferralCountByPartner.set(enriched.partnerCode, refSet);
    }
  }

  allClosings.sort((a, b) => b.approvedAtMs - a.approvedAtMs);
  activePeriodAllClosings.sort((a, b) => b.approvedAtMs - a.approvedAtMs);

  const allPartnerCodes = new Set<string>([
    ...Object.keys(ledger.partners),
    ...Array.from(lifetimeClosingsByPartner.keys()),
    ...Array.from(activeReferralCountByPartner.keys()),
  ]);

  const partners: AffiliatePartnerSummaryItem[] = [];
  let totalVolumeIdr = 0;
  let totalCommissionIdr = 0;
  let totalOmsetAllTeamIdr = 0;
  let totalPpWithDuplication = 0;
  let lifetimeVolumeIdr = 0;
  let lifetimeCommissionIdr = 0;
  let partnersWithClosings = 0;
  let totalTeamLeaders = 0;
  let totalTeamDuplications = 0;
  let totalTeamVolumeIdr = 0;
  let pendingTeamBonusConfirmations = 0;

  for (const code of allPartnerCodes) {
    if (!isValidPartnerCode(code)) continue;
    const meta = ledger.partners[code];
    const lifetimePartnerClosings = (lifetimeClosingsByPartner.get(code) || []).sort(
      (a, b) => b.approvedAtMs - a.approvedAtMs
    );
    const activePartnerClosings = (activeClosingsByPartner.get(code) || []).sort(
      (a, b) => b.approvedAtMs - a.approvedAtMs
    );

    const activeVolume = activePartnerClosings.reduce(
      (sum, item) => sum + (item.planPriceIdr || 0),
      0
    );
    const lifetimePartnerVolume = lifetimePartnerClosings.reduce(
      (sum, item) => sum + (item.planPriceIdr || 0),
      0
    );
    const lifetimePartnerCommission = lifetimePartnerClosings.reduce(
      (sum, item) => sum + (item.commissionIdr || 0),
      0
    );

    if (activePartnerClosings.length > 0) {
      partnersWithClosings += 1;
    }
    totalVolumeIdr += activeVolume;
    lifetimeVolumeIdr += lifetimePartnerVolume;
    lifetimeCommissionIdr += lifetimePartnerCommission;

    const registeredAtMs =
      meta?.createdAtMs && meta.createdAtMs > 0
        ? meta.createdAtMs
        : meta?.updatedAtMs && meta.updatedAtMs > 0
          ? meta.updatedAtMs
          : lifetimePartnerClosings[lifetimePartnerClosings.length - 1]?.createdAtMs || null;

    const teamLeader = buildTeamLeaderSummaryForPartner(ledger, {
      partnerCode: code,
      uid: meta?.partnerUid || lifetimePartnerClosings[0]?.partnerUid || "",
      email: meta?.partnerEmail || lifetimePartnerClosings[0]?.partnerEmail || "",
      includePrivateEmails: true,
      periodKey: activePeriodKey,
      nowMs: targetNowMs,
    });
    const partnerEffectiveCommission =
      typeof teamLeader.effectiveCommissionIdr === "number"
        ? teamLeader.effectiveCommissionIdr
        : activePartnerClosings.reduce((sum, item) => sum + (item.commissionIdr || 0), 0);
    const partnerOmsetAllTeam =
      typeof teamLeader.omsetAllTeamIdr === "number"
        ? teamLeader.omsetAllTeamIdr
        : activeVolume;
    const partnerTotalPp = roundPp(teamLeader.totalPp ?? 0);
    const partnerLayer: PartnerLayer = teamLeader.partnerLayer || meta?.partnerLayer || 1;

    totalCommissionIdr += partnerEffectiveCommission;
    totalOmsetAllTeamIdr += partnerOmsetAllTeam;
    totalPpWithDuplication = roundPp(totalPpWithDuplication + partnerTotalPp);

    if (teamLeader.directMembers.length > 0 || teamLeader.teamClosingsCount > 0) {
      totalTeamLeaders += 1;
    }
    totalTeamDuplications += teamLeader.teamClosingsCount;
    totalTeamVolumeIdr += teamLeader.teamVolumeIdr;
    if (teamLeader.overallStatus === "Target Tercapai / Menunggu Konfirmasi Admin") {
      pendingTeamBonusConfirmations += 1;
    }

    partners.push({
      partnerCode: code,
      partnerUid: meta?.partnerUid || lifetimePartnerClosings[0]?.partnerUid || "",
      partnerEmail: meta?.partnerEmail || lifetimePartnerClosings[0]?.partnerEmail || "",
      partnerName: meta?.partnerName || lifetimePartnerClosings[0]?.partnerName || code,
      partnerSequence: meta?.partnerSequence,
      partnerMemberNumber: meta?.partnerMemberNumber,
      partnerLayer,
      layerLabel: getPartnerLayerLabel(partnerLayer),
      ...(meta?.referredByCode ? { referredByCode: meta.referredByCode } : {}),
      ...(meta?.rootLeaderId ? { rootLeaderId: meta.rootLeaderId } : {}),
      ...(meta?.rootLeaderCode ? { rootLeaderCode: meta.rootLeaderCode } : {}),
      status: meta?.active === false ? "inactive" : "active",
      registeredAtMs,
      commissionRate:
        teamLeader.commissionRate ??
        meta?.commissionRate ??
        AFFILIATE_DEFAULT_COMMISSION_RATE,
      closingCount: activePartnerClosings.length,
      referredUserCount:
        activeReferralCountByPartner.get(code)?.size || activePartnerClosings.length,
      totalVolumeIdr: activeVolume,
      totalCommissionIdr: partnerEffectiveCommission,
      omsetAllTeamIdr: partnerOmsetAllTeam,
      leaderGrossFeeIdr: teamLeader.leaderGrossFeeIdr ?? 0,
      mitraCommissionTotalIdr: teamLeader.mitraCommissionTotalIdr ?? 0,
      leaderNetFeeIdr: teamLeader.leaderNetFeeIdr ?? 0,
      pulsaAllowanceIdr: teamLeader.pulsaAllowanceIdr ?? 0,
      transportAllowanceIdr: teamLeader.transportAllowanceIdr ?? 0,
      totalAllowanceIdr: teamLeader.totalAllowanceIdr ?? 0,
      leaderTakeHomePayIdr: teamLeader.leaderTakeHomePayIdr ?? partnerEffectiveCommission,
      effectiveCommissionIdr: partnerEffectiveCommission,
      personalPp: teamLeader.personalPp ?? 0,
      duplicatedPp: teamLeader.duplicatedPp ?? 0,
      totalPp: partnerTotalPp,
      lifetimeClosingCount: lifetimePartnerClosings.length,
      lifetimeVolumeIdr: lifetimePartnerVolume,
      lifetimeCommissionIdr: lifetimePartnerCommission,
      lastClosingAtMs: activePartnerClosings[0]?.approvedAtMs || null,
      closings: activePartnerClosings,
      teamLeader,
    });
  }

  partners.sort((a, b) => {
    if (b.totalCommissionIdr !== a.totalCommissionIdr) {
      return b.totalCommissionIdr - a.totalCommissionIdr;
    }
    if (b.closingCount !== a.closingCount) {
      return b.closingCount - a.closingCount;
    }
    if (b.referredUserCount !== a.referredUserCount) {
      return b.referredUserCount - a.referredUserCount;
    }
    return (b.registeredAtMs || b.lastClosingAtMs || 0) - (a.registeredAtMs || a.lastClosingAtMs || 0);
  });

  const withdrawals = Object.values(ledger.withdrawals)
    .map((w) => {
      const pMeta =
        ledger.partners[w.partnerCode] ||
        Object.values(ledger.partners).find(
          (p) =>
            (w.partnerUid && p.partnerUid === w.partnerUid) ||
            (w.partnerEmail && p.partnerEmail === w.partnerEmail)
        );
      return {
        ...w,
        partnerMemberNumber: w.partnerMemberNumber || pMeta?.partnerMemberNumber || undefined,
        partnerLayer: w.partnerLayer || pMeta?.partnerLayer || undefined,
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
  let pendingWithdrawalsCount = 0;
  let pendingWithdrawalsIdr = 0;
  for (const w of withdrawals) {
    if (w.status === "pending_admin" || w.status === "processing") {
      pendingWithdrawalsCount += 1;
      pendingWithdrawalsIdr += w.amountIdr || 0;
    }
  }

  const monthlyPayroll = buildMonthlyPayrollPeriods(ledger, {
    includePrivateEmails: true,
    nowMs: targetNowMs,
  });

  return {
    storageMode,
    dataSources,
    activePeriod,
    totals: {
      totalPartners: partners.length,
      partnersWithClosings,
      totalClosings: activePeriodAllClosings.length,
      totalVolumeIdr,
      totalCommissionIdr,
      totalOmsetAllTeamIdr,
      totalPpWithDuplication,
      lifetimeClosings: allClosings.length,
      lifetimeVolumeIdr,
      lifetimeCommissionIdr,
      pendingWithdrawalsCount,
      pendingWithdrawalsIdr,
      totalTeamLeaders,
      totalTeamDuplications,
      totalTeamVolumeIdr,
      pendingTeamBonusConfirmations,
    },
    partners,
    recentClosings: activePeriodAllClosings.slice(0, 50),
    withdrawals,
    monthlyPayroll,
    fetchedAt: new Date(targetNowMs).toISOString(),
  };
}

function findPartnerMatchesForIdentity(
  ledger: AffiliateLedgerStore,
  cleanUid: string,
  cleanEmail: string
): {
  matchedPartnerCodes: Set<string>;
  matchedPartnerName: string;
} {
  const matchedPartnerCodes = new Set<string>();
  let matchedPartnerName = "";
  for (const partner of Object.values(ledger.partners)) {
    if (
      (cleanUid && partner.partnerUid && partner.partnerUid === cleanUid) ||
      (cleanEmail && partner.partnerEmail && partner.partnerEmail === cleanEmail)
    ) {
      matchedPartnerCodes.add(partner.partnerCode);
      if (!matchedPartnerName && partner.partnerName) {
        matchedPartnerName = partner.partnerName;
      }
    }
  }
  return { matchedPartnerCodes, matchedPartnerName };
}

export async function saveAffiliatePayoutSettingInStore(params: {
  env: AffiliateEnv;
  uid: string;
  email: string;
  partnerCode?: string;
  payoutType: AffiliatePayoutType;
  providerName: string;
  accountNumber: string;
  accountHolderName: string;
}): Promise<{
  payoutSetting: AffiliatePayoutSettingRecord;
  storageMode: "supabase" | "memory";
}> {
  const cleanUid = (params.uid || "").trim().slice(0, 128);
  const cleanEmail = normalizeEmail(params.email);
  const payoutType: AffiliatePayoutType = params.payoutType === "ewallet" ? "ewallet" : "bank";
  const providerName = (params.providerName || "").trim().slice(0, 40);
  const accountNumber = (params.accountNumber || "").trim().slice(0, 40);
  const accountHolderName = (params.accountHolderName || "").trim().slice(0, 100);

  if (!cleanUid) {
    throw new Error("Sesi mitra tidak valid.");
  }
  if (providerName.length < 2) {
    throw new Error("Nama Bank / E-Wallet minimal 2 karakter.");
  }
  if (!/^[a-zA-Z0-9\s\-+]{5,40}$/.test(accountNumber)) {
    throw new Error("Nomor rekening atau nomor HP E-Wallet harus 5-40 karakter valid.");
  }
  if (accountHolderName.length < 2) {
    throw new Error("Nama pemilik rekening / akun wajib diisi.");
  }

  const { ledger } = await readAffiliateLedger(params.env);
  const { matchedPartnerCodes } = findPartnerMatchesForIdentity(ledger, cleanUid, cleanEmail);
  const resolvedCode =
    sanitizePartnerCode(params.partnerCode) || Array.from(matchedPartnerCodes)[0] || "";

  const existing = ledger.payoutSettings[cleanUid];
  const nowMs = Date.now();
  const nextSetting: AffiliatePayoutSettingRecord = {
    partnerUid: cleanUid,
    partnerEmail: cleanEmail || existing?.partnerEmail || "",
    partnerCode: resolvedCode || existing?.partnerCode || "",
    payoutType,
    providerName,
    accountNumber,
    accountHolderName,
    createdAtMs: existing?.createdAtMs || nowMs,
    updatedAtMs: nowMs,
  };

  ledger.payoutSettings[cleanUid] = nextSetting;
  const storageMode = await writeAffiliateLedger(params.env, ledger);
  return { payoutSetting: nextSetting, storageMode };
}

function computeLifetimeEffectiveCommissionForPartner(
  ledger: AffiliateLedgerStore,
  params: {
    partnerCodes: Set<string>;
    uid: string;
    email: string;
  }
): number {
  let personalVolumeIdr = 0;
  let layer: PartnerLayer = 1;
  for (const code of params.partnerCodes) {
    const meta = ledger.partners[code];
    if (meta?.partnerLayer) {
      layer = meta.partnerLayer;
      break;
    }
  }

  for (const item of Object.values(ledger.closings)) {
    if (item.status !== "approved") continue;
    const matchesOwner =
      (params.uid && item.partnerUid && item.partnerUid === params.uid) ||
      (params.email && item.partnerEmail && item.partnerEmail === params.email) ||
      params.partnerCodes.has(item.partnerCode);
    if (!matchesOwner) continue;
    personalVolumeIdr += Math.max(0, Math.round(Number(item.planPriceIdr) || 0));
  }

  if (layer === 3) return 0;
  if (layer === 2) {
    return Math.round((personalVolumeIdr * AFFILIATE_LAYER2_COMMISSION_RATE) / 100);
  }

  // PK v2 Layer 1 (Team Leader A): Gross 60% × omsetAllTeam - Total Komisi Mitra 20%
  // (efektif 40% × omset mitra + 60% × omset langsung leader)
  let eligibleTeamVolumeIdr = 0;
  let mitraCommissionTotalIdr = 0;
  for (const dup of Object.values(ledger.teamDuplications || {})) {
    const matchesLeader =
      params.partnerCodes.has(dup.leaderPartnerCode) ||
      (params.uid && dup.leaderUid && dup.leaderUid === params.uid);
    if (!matchesLeader) continue;
    if (dup.commissionEligible === false || dup.layerDepth === 2) continue;
    const price = Math.max(0, Math.round(Number(dup.planPriceIdr) || 0));
    eligibleTeamVolumeIdr += price;
    const mitraComm =
      typeof dup.memberCommissionIdr === "number" && dup.memberCommissionIdr > 0
        ? Math.round(dup.memberCommissionIdr)
        : Math.round((price * AFFILIATE_LAYER2_COMMISSION_RATE) / 100);
    mitraCommissionTotalIdr += mitraComm;
  }
  const grossFeeIdr = Math.round(
    ((personalVolumeIdr + eligibleTeamVolumeIdr) * AFFILIATE_TEAM_LEADER_COMMISSION_RATE) / 100
  );
  return Math.max(0, grossFeeIdr - mitraCommissionTotalIdr);
}

export async function requestAffiliateWithdrawalInStore(params: {
  env: AffiliateEnv;
  uid: string;
  email: string;
  partnerName?: string;
  partnerCode?: string;
  amountIdr: number;
  withdrawalId?: string;
  note?: string;
}): Promise<{
  withdrawal: AffiliateWithdrawalRecord;
  availableBalanceIdr: number;
  storageMode: "supabase" | "memory";
}> {
  return withLedgerLock(async () => {
    const cleanUid = (params.uid || "").trim().slice(0, 128);
    const cleanEmail = normalizeEmail(params.email);
    const requestedAmount = Math.round(Number(params.amountIdr) || 0);
    const cleanNote = typeof params.note === "string" ? params.note.trim().slice(0, 200) : "";

    if (!cleanUid) {
      throw new Error("Sesi mitra tidak valid.");
    }
    if (!Number.isFinite(requestedAmount) || requestedAmount < 10000) {
      throw new Error("Minimal pengajuan penarikan komisi adalah Rp 10.000.");
    }
    if (requestedAmount > 100_000_000) {
      throw new Error("Nominal penarikan melebihi batas per transaksi.");
    }

    const [{ ledger: discoveredLedger }, { ledger }] = await Promise.all([
      discoverComprehensiveAffiliateState(params.env),
      readAffiliateLedger(params.env),
    ]);
    ensurePartnerSequenceAssignments(discoveredLedger);
    syncTeamDuplicationsInLedger(discoveredLedger);

    const payoutSetting =
      ledger.payoutSettings[cleanUid] ||
      discoveredLedger.payoutSettings[cleanUid] ||
      Object.values(ledger.payoutSettings).find(
        (item) => cleanEmail && item.partnerEmail === cleanEmail
      ) ||
      Object.values(discoveredLedger.payoutSettings).find(
        (item) => cleanEmail && item.partnerEmail === cleanEmail
      );

    if (!payoutSetting) {
      throw new Error("Simpan data Rekening Bank atau E-Wallet terlebih dahulu sebelum menarik komisi.");
    }

    const { matchedPartnerCodes, matchedPartnerName } = findPartnerMatchesForIdentity(
      discoveredLedger,
      cleanUid,
      cleanEmail
    );
    const requestedCode = sanitizePartnerCode(params.partnerCode);
    if (requestedCode) {
      matchedPartnerCodes.add(requestedCode);
    }

    const approvedTotalIdr = computeLifetimeEffectiveCommissionForPartner(
      discoveredLedger,
      {
        partnerCodes: matchedPartnerCodes,
        uid: cleanUid,
        email: cleanEmail,
      }
    );

    let committedWithdrawalsIdr = 0;
    for (const wd of Object.values(discoveredLedger.withdrawals)) {
      const matchesOwner =
        (cleanUid && wd.partnerUid === cleanUid) ||
        (cleanEmail && wd.partnerEmail === cleanEmail);
      if (matchesOwner && wd.status !== "rejected") {
        committedWithdrawalsIdr += wd.amountIdr || 0;
      }
    }

    const availableBeforeIdr = Math.max(0, approvedTotalIdr - committedWithdrawalsIdr);
    if (requestedAmount > availableBeforeIdr) {
      throw new Error(
        `Saldo komisi tersedia (${availableBeforeIdr.toLocaleString("id-ID")}) tidak mencukupi untuk penarikan ini.`
      );
    }

    const resolvedCode =
      requestedCode || payoutSetting.partnerCode || Array.from(matchedPartnerCodes)[0] || "mitra";
    const resolvedPartnerMeta = discoveredLedger.partners[resolvedCode];
    const resolvedPartnerName =
      (params.partnerName || "").trim().slice(0, 100) ||
      matchedPartnerName ||
      resolvedPartnerMeta?.partnerName ||
      payoutSetting.accountHolderName ||
      cleanEmail.split("@")[0] ||
      resolvedCode;

    const nowMs = Date.now();
    const safeId =
      typeof params.withdrawalId === "string" && /^[a-zA-Z0-9_-]{6,80}$/.test(params.withdrawalId.trim())
        ? params.withdrawalId.trim()
        : `wd_${cleanUid.slice(0, 10)}_${nowMs.toString(36)}`;

    if (ledger.withdrawals[safeId]) {
      return {
        withdrawal: ledger.withdrawals[safeId],
        availableBalanceIdr: availableBeforeIdr,
        storageMode: "memory",
      };
    }

    const withdrawal: AffiliateWithdrawalRecord = {
      id: safeId,
      partnerUid: cleanUid,
      partnerEmail: cleanEmail || payoutSetting.partnerEmail,
      partnerName: resolvedPartnerName,
      partnerCode: resolvedCode,
      ...(resolvedPartnerMeta?.partnerMemberNumber
        ? { partnerMemberNumber: resolvedPartnerMeta.partnerMemberNumber }
        : {}),
      ...(resolvedPartnerMeta?.partnerLayer
        ? { partnerLayer: resolvedPartnerMeta.partnerLayer }
        : {}),
      payoutType: payoutSetting.payoutType,
      providerName: payoutSetting.providerName,
      accountNumber: payoutSetting.accountNumber,
      accountHolderName: payoutSetting.accountHolderName,
      amountIdr: requestedAmount,
      status: "pending_admin",
      ...(cleanNote ? { partnerNote: cleanNote } : {}),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };

    ledger.withdrawals[safeId] = withdrawal;
    const storageMode = await writeAffiliateLedger(params.env, ledger);
    return {
      withdrawal,
      availableBalanceIdr: Math.max(0, availableBeforeIdr - requestedAmount),
      storageMode,
    };
  });
}

export async function updateAffiliateWithdrawalStatusByAdmin(params: {
  env: AffiliateEnv;
  withdrawalId: string;
  status: AffiliateWithdrawalStatus | string;
  adminNote?: string;
}): Promise<{
  withdrawal: AffiliateWithdrawalRecord;
  storageMode: "supabase" | "memory";
}> {
  return withLedgerLock(async () => {
    const cleanId = (params.withdrawalId || "").trim().slice(0, 80);
    if (!cleanId) {
      throw new Error("ID pengajuan penarikan tidak valid.");
    }
    const nextStatus: AffiliateWithdrawalStatus = normalizeWithdrawalStatusInput(params.status);

    const { ledger } = await readAffiliateLedger(params.env);
    let existing = ledger.withdrawals[cleanId];
    if (!existing) {
      const discovered = await discoverComprehensiveAffiliateState(params.env);
      existing = discovered.ledger.withdrawals[cleanId];
    }
    if (!existing) {
      throw new Error("Data pengajuan penarikan komisi tidak ditemukan.");
    }

    const pMeta =
      ledger.partners[existing.partnerCode] ||
      Object.values(ledger.partners).find(
        (p) =>
          (existing.partnerUid && p.partnerUid === existing.partnerUid) ||
          (existing.partnerEmail && p.partnerEmail === existing.partnerEmail)
      );

    const nowMs = Date.now();
    const cleanAdminNote =
      typeof params.adminNote === "string" ? params.adminNote.trim().slice(0, 200) : "";

    const updated: AffiliateWithdrawalRecord = {
      ...existing,
      ...(existing.partnerMemberNumber || pMeta?.partnerMemberNumber
        ? { partnerMemberNumber: existing.partnerMemberNumber || pMeta?.partnerMemberNumber }
        : {}),
      ...(existing.partnerLayer || pMeta?.partnerLayer
        ? { partnerLayer: existing.partnerLayer || pMeta?.partnerLayer }
        : {}),
      status: nextStatus,
      adminNote: cleanAdminNote || existing.adminNote,
      updatedAtMs: nowMs,
      processedAtMs:
        nextStatus === "completed" || nextStatus === "rejected" || nextStatus === "processing"
          ? nowMs
          : existing.processedAtMs,
    };

    ledger.withdrawals[cleanId] = updated;
    const storageMode = await writeAffiliateLedger(params.env, ledger);
    return { withdrawal: updated, storageMode };
  });
}

export async function confirmTeamLeaderBonusByAdmin(params: {
  env: AffiliateEnv;
  leaderPartnerCode: string;
  tierId: TeamTierId;
  periodKey?: string;
  confirmedBy?: string;
  note?: string;
  nowMs?: number;
}): Promise<{
  confirmation: AffiliateTeamBonusConfirmationRecord;
  teamLeader: TeamLeaderSummaryPayload;
  periodKey: string;
  storageMode: "supabase" | "memory";
}> {
  const leaderCode = sanitizePartnerCode(params.leaderPartnerCode);
  if (!isValidPartnerCode(leaderCode)) {
    throw new Error("Kode mitra Team Leader tidak valid.");
  }
  if (!isValidTeamTierId(params.tierId)) {
    throw new Error("Tier bonus Team Leader tidak valid.");
  }

  const targetNowMs =
    typeof params.nowMs === "number" && Number.isFinite(params.nowMs) && params.nowMs > 0
      ? params.nowMs
      : Date.now();
  const targetPeriodKey = isValidMonthKey(params.periodKey)
    ? params.periodKey.trim()
    : getWibMonthKey(targetNowMs);

  const { ledger } = await discoverComprehensiveAffiliateState(params.env);
  try {
    reconcileTeamRelationsInLedger(ledger);
    syncTeamDuplicationsInLedger(ledger);
  } catch {
    // non-fatal sync fallback
  }

  const leaderPartner = ledger.partners[leaderCode];
  const teamLeaderSummary = buildTeamLeaderSummaryForPartner(ledger, {
    partnerCode: leaderCode,
    uid: leaderPartner?.partnerUid,
    email: leaderPartner?.partnerEmail,
    includePrivateEmails: true,
    periodKey: targetPeriodKey,
    nowMs: targetNowMs,
  });

  const tierItem = teamLeaderSummary.tiers.find((t) => t.tier.id === params.tierId);
  if (!tierItem || !tierItem.reached) {
    throw new Error(
      `Mitra ${leaderCode} belum memenuhi target ${getTeamTierById(params.tierId).name} pada periode ${getWibMonthWindow(targetPeriodKey, targetNowMs).label}.`
    );
  }

  if (!ledger.teamBonusConfirmations) {
    ledger.teamBonusConfirmations = {};
  }
  const id = makeTeamBonusConfirmationId(leaderCode, params.tierId, targetPeriodKey);
  const existing = ledger.teamBonusConfirmations[id];
  const cleanNote = typeof params.note === "string" ? params.note.trim().slice(0, 200) : "";

  const confirmation: AffiliateTeamBonusConfirmationRecord = existing || {
    id,
    periodKey: targetPeriodKey,
    leaderPartnerCode: leaderCode,
    leaderUid: leaderPartner?.partnerUid || "",
    leaderEmail: leaderPartner?.partnerEmail || "",
    leaderName: leaderPartner?.partnerName || leaderCode,
    tierId: params.tierId,
    tierName: tierItem.tier.name,
    bonusAmountIdr: tierItem.tier.bonusAmountIdr,
    confirmedAtMs: targetNowMs,
    confirmedBy: (params.confirmedBy || "Admin").trim().slice(0, 80) || "Admin",
    ...(cleanNote ? { note: cleanNote } : {}),
  };

  ledger.teamBonusConfirmations[id] = confirmation;
  syncMonthlyPerformanceArchiveInLedger(ledger, targetNowMs);
  const storageMode = await writeAffiliateLedger(params.env, ledger);

  const updatedSummary = buildTeamLeaderSummaryForPartner(ledger, {
    partnerCode: leaderCode,
    uid: leaderPartner?.partnerUid,
    email: leaderPartner?.partnerEmail,
    includePrivateEmails: true,
    periodKey: targetPeriodKey,
    nowMs: targetNowMs,
  });

  return {
    confirmation,
    teamLeader: updatedSummary,
    periodKey: targetPeriodKey,
    storageMode,
  };
}

export async function markMonthlyPayrollPaidByAdmin(params: {
  env: AffiliateEnv;
  periodKey: string;
  partnerCode: string;
  paid: boolean;
  paidBy?: string;
  note?: string;
  nowMs?: number;
}): Promise<{
  mark: AffiliateMonthlyPayrollMarkRecord;
  record: AffiliateMonthlyPayrollPartnerItem | null;
  storageMode: "supabase" | "memory";
}> {
  if (!isValidMonthKey(params.periodKey)) {
    throw new Error("Format periode bulan penggajian tidak valid (YYYY-MM).");
  }
  const periodKey = params.periodKey.trim();
  const partnerCode = sanitizePartnerCode(params.partnerCode);
  if (!isValidPartnerCode(partnerCode)) {
    throw new Error("Kode mitra tidak valid untuk pencatatan penggajian.");
  }

  const targetNowMs =
    typeof params.nowMs === "number" && Number.isFinite(params.nowMs) && params.nowMs > 0
      ? params.nowMs
      : Date.now();
  const { ledger } = await discoverComprehensiveAffiliateState(params.env);
  if (!ledger.monthlyPayrollMarks) {
    ledger.monthlyPayrollMarks = {};
  }

  const id = makeMonthlyPayrollId(periodKey, partnerCode);
  const cleanNote = typeof params.note === "string" ? params.note.trim().slice(0, 200) : "";
  const paidBy = (params.paidBy || "Admin").trim().slice(0, 80) || "Admin";

  const mark: AffiliateMonthlyPayrollMarkRecord = {
    id,
    periodKey,
    partnerCode,
    paid: Boolean(params.paid),
    paidAtMs: params.paid ? targetNowMs : null,
    paidBy: params.paid ? paidBy : null,
    ...(cleanNote ? { note: cleanNote } : {}),
    updatedAtMs: targetNowMs,
  };

  ledger.monthlyPayrollMarks[id] = mark;
  syncMonthlyPerformanceArchiveInLedger(ledger, targetNowMs);
  const storageMode = await writeAffiliateLedger(params.env, ledger);

  return {
    mark,
    record: ledger.monthlyPayrollRecords?.[id] || null,
    storageMode,
  };
}

export async function getOwnAffiliateClosingsForPartner(params: {
  env: AffiliateEnv;
  uid: string;
  email: string;
  nowMs?: number;
}): Promise<{
  partnerCode: string | null;
  partnerSequence: number | null;
  partnerMemberNumber: string | null;
  partnerLayer: PartnerLayer | null;
  layerLabel: string | null;
  referredByCode: string | null;
  rootLeaderId: string | null;
  rootLeaderCode: string | null;
  rootLeaderName: string | null;
  partnerName: string | null;
  partnerRegisteredAtMs: number | null;
  activePeriod: MonthlyPerformancePeriodInfo;
  closings: OwnPartnerClosingPublicItem[];
  activePeriodClosings: OwnPartnerClosingPublicItem[];
  lifetimeEffectiveCommissionIdr: number;
  payoutSetting: AffiliatePayoutSettingRecord | null;
  withdrawals: AffiliateWithdrawalRecord[];
  teamLeader: TeamLeaderSummaryPayload;
  monthlyHistory: PartnerMonthlyHistoryItem[];
  storageMode: "supabase" | "memory";
}> {
  const cleanUid = (params.uid || "").trim();
  const cleanEmail = normalizeEmail(params.email);
  const targetNowMs =
    typeof params.nowMs === "number" && Number.isFinite(params.nowMs) && params.nowMs > 0
      ? params.nowMs
      : Date.now();
  const activePeriodKey = getWibMonthKey(targetNowMs);
  const activePeriod = getWibMonthWindow(activePeriodKey, targetNowMs);

  const { ledger, storageMode } = await discoverComprehensiveAffiliateState(params.env);

  try {
    const relUpdated = reconcileTeamRelationsInLedger(ledger);
    const seqUpdated = ensurePartnerSequenceAssignments(ledger);
    const dupUpdated = syncTeamDuplicationsInLedger(ledger);
    const archiveUpdated = syncMonthlyPerformanceArchiveInLedger(ledger, targetNowMs);
    if (relUpdated || seqUpdated || dupUpdated || archiveUpdated) {
      await writeAffiliateLedger(params.env, ledger).catch(() => {});
    }
  } catch {
    // non-fatal team sync fallback
  }

  const { matchedPartnerCodes } = findPartnerMatchesForIdentity(ledger, cleanUid, cleanEmail);

  const closings: OwnPartnerClosingPublicItem[] = [];
  for (const item of Object.values(ledger.closings)) {
    const matchesOwner =
      (cleanUid && item.partnerUid && item.partnerUid === cleanUid) ||
      (cleanEmail && item.partnerEmail && item.partnerEmail === cleanEmail) ||
      matchedPartnerCodes.has(item.partnerCode);

    if (!matchesOwner) continue;
    matchedPartnerCodes.add(item.partnerCode);

    closings.push({
      id: item.id,
      buyerUid: item.buyerUid || item.id,
      buyerLabel: item.buyerLabel,
      partnerCode: item.partnerCode,
      partnerUid: cleanUid || item.partnerUid,
      partnerLayer: item.partnerLayer,
      planId: item.planId,
      planLabel: item.planLabel,
      planPriceIdr: item.planPriceIdr,
      commissionRate: item.commissionRate,
      commissionIdr: item.commissionIdr,
      ppValue: item.ppValue ?? STANDARD_PP_VALUE,
      ...(item.promoCode ? { promoCode: item.promoCode } : {}),
      isPromoBlast2027: Boolean(item.isPromoBlast2027),
      commissionEligible: item.commissionEligible !== false,
      uplineCommissionEligible: item.uplineCommissionEligible !== false,
      ppDuplicateToUpline: Boolean(item.ppDuplicateToUpline),
      status: "approved",
      orderRef: item.orderRef,
      approvedAtMs: item.approvedAtMs,
    });
  }

  closings.sort((a, b) => b.approvedAtMs - a.approvedAtMs);
  const activePeriodClosings = closings.filter((c) =>
    isTimestampInWibMonth(c.approvedAtMs, activePeriodKey)
  );

  const firstCode = Array.from(matchedPartnerCodes)[0] || null;
  const matchedPartner =
    (firstCode ? ledger.partners[firstCode] : undefined) ||
    Object.values(ledger.partners).find(
      (p) =>
        (cleanUid && p.partnerUid === cleanUid) ||
        (cleanEmail && p.partnerEmail === cleanEmail)
    ) ||
    null;

  const payoutSetting =
    (cleanUid ? ledger.payoutSettings[cleanUid] : undefined) ||
    Object.values(ledger.payoutSettings).find(
      (item) => cleanEmail && item.partnerEmail === cleanEmail
    ) ||
    null;

  const withdrawals = Object.values(ledger.withdrawals)
    .filter(
      (item) =>
        (cleanUid && item.partnerUid === cleanUid) ||
        (cleanEmail && item.partnerEmail === cleanEmail) ||
        matchedPartnerCodes.has(item.partnerCode)
    )
    .map((item) => ({
      ...item,
      partnerMemberNumber: item.partnerMemberNumber || matchedPartner?.partnerMemberNumber || undefined,
      partnerLayer: item.partnerLayer || matchedPartner?.partnerLayer || undefined,
    }))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  const resolvedPartnerCode = firstCode || matchedPartner?.partnerCode || null;
  const teamLeader = buildTeamLeaderSummaryForPartner(ledger, {
    partnerCode: resolvedPartnerCode,
    uid: cleanUid,
    email: cleanEmail,
    includePrivateEmails: false,
    periodKey: activePeriodKey,
    nowMs: targetNowMs,
  });

  const lifetimeEffectiveCommissionIdr = computeLifetimeEffectiveCommissionForPartner(
    ledger,
    {
      partnerCodes: matchedPartnerCodes,
      uid: cleanUid,
      email: cleanEmail,
    }
  );

  const monthlyHistory: PartnerMonthlyHistoryItem[] = [];
  if (resolvedPartnerCode) {
    const periods = buildMonthlyPayrollPeriods(ledger, {
      includePrivateEmails: false,
      nowMs: targetNowMs,
    });
    for (const periodSummary of periods) {
      const rec = periodSummary.records.find(
        (r) => r.partnerCode === resolvedPartnerCode
      );
      if (!rec) continue;
      monthlyHistory.push({
        period: periodSummary.period,
        personalClosingCount: rec.personalClosingCount,
        personalVolumeIdr: rec.personalVolumeIdr,
        personalCommissionIdr: rec.personalCommissionIdr,
        partnerLayer: rec.partnerLayer,
        omsetAllTeamIdr: rec.omsetAllTeamIdr,
        leaderGrossFeeIdr: rec.leaderGrossFeeIdr,
        mitraCommissionTotalIdr: rec.mitraCommissionTotalIdr,
        leaderNetFeeIdr: rec.leaderNetFeeIdr,
        pulsaAllowanceIdr: rec.pulsaAllowanceIdr,
        transportAllowanceIdr: rec.transportAllowanceIdr,
        totalAllowanceIdr: rec.totalAllowanceIdr,
        leaderTakeHomePayIdr: rec.leaderTakeHomePayIdr,
        effectiveCommissionIdr: rec.effectiveCommissionIdr,
        personalPp: rec.personalPp,
        duplicatedPp: rec.duplicatedPp,
        totalPp: rec.totalPp,
        directMembersCount: rec.directMembersCount,
        teamClosingsCount: rec.teamClosingsCount,
        teamVolumeIdr: rec.teamVolumeIdr,
        highestReachedTierName: rec.highestReachedTierName,
        teamBonusStatus: rec.teamBonusStatus,
        teamConfirmedBonusIdr: rec.teamConfirmedBonusIdr,
        teamPendingBonusIdr: rec.teamPendingBonusIdr,
        totalPayableIdr: rec.totalPayableIdr,
        payrollStatus: rec.payrollStatus,
        paidAtMs: rec.paidAtMs,
      });
    }
  }

  const resolvedLayer: PartnerLayer | null =
    matchedPartner?.partnerLayer ?? teamLeader.partnerLayer ?? null;

  return {
    partnerCode: resolvedPartnerCode,
    partnerSequence: matchedPartner?.partnerSequence ?? null,
    partnerMemberNumber: matchedPartner?.partnerMemberNumber ?? null,
    partnerLayer: resolvedLayer,
    layerLabel: resolvedLayer ? getPartnerLayerLabel(resolvedLayer) : null,
    referredByCode: matchedPartner?.referredByCode ?? teamLeader.referredByCode ?? null,
    rootLeaderId: matchedPartner?.rootLeaderId ?? teamLeader.rootLeaderId ?? null,
    rootLeaderCode: matchedPartner?.rootLeaderCode ?? teamLeader.rootLeaderCode ?? null,
    rootLeaderName: matchedPartner?.rootLeaderName ?? teamLeader.rootLeaderName ?? null,
    partnerName: matchedPartner?.partnerName ?? null,
    partnerRegisteredAtMs: matchedPartner?.createdAtMs ?? null,
    activePeriod,
    closings,
    activePeriodClosings,
    lifetimeEffectiveCommissionIdr,
    payoutSetting,
    withdrawals,
    teamLeader,
    monthlyHistory,
    storageMode,
  };
}

export async function resolveAffiliatePartnerPublicInfo(params: {
  env: AffiliateEnv;
  partnerCode?: string | null;
  buyerEmail?: string | null;
}): Promise<{
  found: boolean;
  partnerCode: string;
  partnerName: string;
} | null> {
  try {
    const requestedCode = sanitizePartnerCode(params.partnerCode);
    const buyerEmail = normalizeEmail(params.buyerEmail);
    if (!isValidPartnerCode(requestedCode) && !isValidEmail(buyerEmail)) {
      return null;
    }

    const { ledger } = await discoverComprehensiveAffiliateState(params.env);

    let resolvedCode = isValidPartnerCode(requestedCode) ? requestedCode : "";
    if (!resolvedCode && isValidEmail(buyerEmail)) {
      const attr = ledger.attributions[buyerEmail];
      const closing = ledger.closings[buyerEmail];
      const attributedCode = sanitizePartnerCode(attr?.partnerCode || closing?.partnerCode);
      if (isValidPartnerCode(attributedCode)) {
        resolvedCode = attributedCode;
      }
    }

    if (!isValidPartnerCode(resolvedCode)) {
      return null;
    }

    const partner = ledger.partners[resolvedCode];
    if (partner?.partnerName && partner.partnerName.trim()) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: partner.partnerName.trim().slice(0, 100),
      };
    }

    const closingWithPartner = Object.values(ledger.closings).find(
      (item) =>
        item.partnerCode === resolvedCode &&
        typeof item.partnerName === "string" &&
        item.partnerName.trim().length > 0 &&
        item.partnerName.trim().toLowerCase() !== resolvedCode
    );
    if (closingWithPartner?.partnerName) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: closingWithPartner.partnerName.trim().slice(0, 100),
      };
    }

    const withdrawalWithPartner = Object.values(ledger.withdrawals).find(
      (item) =>
        item.partnerCode === resolvedCode &&
        typeof item.partnerName === "string" &&
        item.partnerName.trim().length > 0 &&
        item.partnerName.trim().toLowerCase() !== resolvedCode
    );
    if (withdrawalWithPartner?.partnerName) {
      return {
        found: true,
        partnerCode: resolvedCode,
        partnerName: withdrawalWithPartner.partnerName.trim().slice(0, 100),
      };
    }

    return {
      found: false,
      partnerCode: resolvedCode,
      partnerName: "",
    };
  } catch {
    return null;
  }
}
