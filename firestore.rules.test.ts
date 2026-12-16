/**
 * Phase 0: Security Rules Invariant Verification Specification
 * Covers the "Dirty Dozen" adversarial payloads against /users/{userId}
 * and /users/{userId}/languageProgress/{languageCode}.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: "get" | "list" | "create" | "update";
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: "PERMISSION_DENIED";
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: "Unauthenticated profile read",
    operation: "get",
    path: "/users/user_abc",
    auth: null,
    expected: "PERMISSION_DENIED",
  },
  {
    id: 2,
    name: "Cross-user PII read",
    operation: "get",
    path: "/users/user_abc",
    auth: { uid: "user_xyz", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 3,
    name: "Unverified email profile create",
    operation: "create",
    path: "/users/user_abc",
    auth: { uid: "user_abc", email_verified: false },
    payload: { uid: "user_abc", fullName: "Ari", email: "ari@example.com" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 4,
    name: "Identity spoofing in uid field",
    operation: "create",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { uid: "user_abc", fullName: "Attacker", email: "a@example.com" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 5,
    name: "Shadow field privilege escalation",
    operation: "create",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { uid: "user_xyz", isAdmin: true, role: "superadmin" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 6,
    name: "Document ID path poisoning",
    operation: "create",
    path: "/users/user_xyz/languageProgress/../admin",
    auth: { uid: "user_xyz", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 7,
    name: "Invalid subscriptionTier enum injection",
    operation: "update",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { subscriptionTier: "LifetimeFreeAdmin" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 8,
    name: "Score and progress bounds overflow",
    operation: "update",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { lastScore: 99999, progressPercentage: -50 },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 9,
    name: "Client timestamp forgery on updatedAt",
    operation: "update",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { fullName: "Valid Name", updatedAt: "2099-01-01T00:00:00Z" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 10,
    name: "Immutable email mutation on update",
    operation: "update",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { email: "hijacked@example.com" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 11,
    name: "Cross-user list query scraping on languageProgress",
    operation: "list",
    path: "/users/user_abc/languageProgress",
    auth: { uid: "user_xyz", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 12,
    name: "Unbounded array DoS in completedNodeIds",
    operation: "create",
    path: "/users/user_xyz/languageProgress/ja",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { completedNodeIds: Array.from({ length: 55 }, (_, i) => `n-${i}`) },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 13,
    name: "Unsafe SVG or javascript URI injection in photoDataUrl",
    operation: "update",
    path: "/users/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { photoDataUrl: "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+" },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 14,
    name: "Blanket list query scraping on affiliateCodes",
    operation: "list",
    path: "/affiliateCodes",
    auth: { uid: "user_xyz", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 15,
    name: "Orphaned affiliate profile creation without atomic affiliateCodes entry",
    operation: "create",
    path: "/affiliates/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: { uid: "user_xyz", partnerCode: "unclaimed", commissionRate: 20, active: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 16,
    name: "Self-referral and forged approved commission status",
    operation: "create",
    path: "/affiliateReferrals/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: {
      buyerUid: "user_xyz",
      partnerUid: "user_xyz",
      partnerCode: "deni",
      planPriceIdr: 150000,
      commissionRate: 20,
      commissionIdr: 30000,
      status: "approved",
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 17,
    name: "Cross-user payout bank/ewallet PII read",
    operation: "get",
    path: "/affiliatePayouts/user_abc",
    auth: { uid: "user_xyz", email_verified: true },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 18,
    name: "Partner self-approving withdrawal status as completed",
    operation: "create",
    path: "/affiliateWithdrawals/wd_forged",
    auth: { uid: "user_xyz", email_verified: true },
    payload: {
      id: "wd_forged",
      partnerUid: "user_xyz",
      partnerCode: "deni",
      payoutType: "ewallet",
      providerName: "DANA",
      accountNumber: "08123456789",
      accountHolderName: "Deni",
      amountIdr: 50000,
      status: "completed",
      createdAtMs: 1730000000000,
    },
    expected: "PERMISSION_DENIED",
  },
  {
    id: 19,
    name: "Family Pack affiliate commission amount tampering",
    operation: "create",
    path: "/affiliateReferrals/user_xyz",
    auth: { uid: "user_xyz", email_verified: true },
    payload: {
      buyerUid: "user_xyz",
      partnerUid: "partner_abc",
      partnerCode: "deni",
      planId: "family_30_days",
      planPriceIdr: 300000,
      commissionRate: 20,
      commissionIdr: 120000,
      status: "pending",
    },
    expected: "PERMISSION_DENIED",
  },
];



