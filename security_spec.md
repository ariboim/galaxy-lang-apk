# Galaxy Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A `/users/{userId}` document containing `fullName` and `email` can ONLY be read (`get`), created, or updated by the authenticated owner (`request.auth != null && request.auth.uid == userId`). Blanket `list` on `/users` is strictly forbidden.
2. **Master Gate Sync**: Every `/users/{userId}/languageProgress/{languageCode}` document requires its parent `/users/{userId}` document to exist and belong to `request.auth.uid`.
3. **Immutable Identity & Audit Timestamps**: `uid`, `email`, `userId`, and `createdAt` can never be reassigned after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Type, Enum & Size Boundaries**: All strings enforce `.size()` bounds, enums (`subscriptionTier`, `languageLevel`) enforce exact allowlists, numeric metrics (`progressPercentage`, `lastScore`, `xp`, `streak`, `totalPracticeMinutes`) enforce non-negative upper-bounded ranges, `photoDataUrl` strictly allows only empty string or validated raster base64 data URLs (`jpeg`/`png`/`webp`, `<= 80000` bytes), and `completedNodeIds` is bounded to `<= 50` entries.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/users/user_abc`.
2. Authenticated user `user_xyz` reading PII document `/users/user_abc`.
3. Unverified email user (`email_verified: false`) attempting to create `/users/user_abc`.
4. Identity spoofing on create: `user_xyz` attempting to create `/users/user_xyz` with `uid: "user_abc"`.
5. Shadow field injection on create: adding `isAdmin: true` or `role: "superadmin"` to `/users/user_xyz`.
6. Oversized ID poisoning: writing `/users/user_xyz/languageProgress/` with a 500-character ID or invalid characters (`../admin`).
7. Invalid enum tier injection: setting `subscriptionTier: "LifetimeFreeAdmin"`.
8. Score/XP overflow poisoning: setting `lastScore: 99999` or `progressPercentage: -50`.
9. Client timestamp forgery: setting `updatedAt` to a manual past/future client timestamp instead of `request.time`.
10. Immutable field tampering on update: attempting to change `email` or `createdAt` during an update.
11. Cross-user list query scraping: `user_xyz` querying `list` on `/users/user_abc/languageProgress`.
12. Unbounded array DoS: submitting `completedNodeIds` with 51+ entries or non-string element `[123]`.
13. Unsafe SVG/XSS or oversized payload in `photoDataUrl` on `/users/user_xyz`.
14. Affiliate code collision / hijack: attempting to overwrite `/affiliateCodes/deni` or register `/affiliates/user_xyz` without atomic `/affiliateCodes` batch creation.
15. Affiliate list scraping: attempting `list` on `/affiliateCodes` or `/affiliates`, or querying `/affiliateReferrals` without `partnerUid == request.auth.uid`.
16. Self-referral & commission inflation: creating `/affiliateReferrals/user_xyz` with `partnerUid == user_xyz`, `commissionRate: 90`, or `status: "approved"` while `/users/user_xyz` has `paymentStatus != "paid"`.
17. Terminal state tampering: modifying an already `approved` `/affiliateReferrals` record or injecting raw buyer PII fields.
18. Cross-user payout PII read: `user_xyz` attempting to `get` `/affiliatePayouts/user_abc` or `list` `/affiliatePayouts`.
19. Client withdrawal self-approval: `user_xyz` attempting to create `/affiliateWithdrawals/wd_1` with `status: "completed"` or update any withdrawal document to `completed`.

