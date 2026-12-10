export const AFFILIATE_STORAGE_KEY = "superlingo_affiliate_ref_v1";
export const AFFILIATE_COMMISSION_RATE = 20 as const;
export const AFFILIATE_SHARE_ORIGIN = "https://www.superlingo.my.id";
const AFFILIATE_REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredReferralPayload {
  code: string;
  capturedAt: number;
}

function isSystemOrderReference(raw: string): boolean {
  const upper = raw.trim().toUpperCase();
  return (
    upper.startsWith("SLG-") ||
    upper.startsWith("ADM-") ||
    upper.startsWith("MAYAR") ||
    upper.startsWith("INV-")
  );
}

export function sanitizePartnerCodeCandidate(raw: string): string {
  try {
    const normalized = raw
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 32);
    return normalized;
  } catch {
    return "";
  }
}

export function isValidPartnerCodeSlug(code: string): boolean {
  return /^[a-z0-9]{2,40}$/.test(code);
}

export function buildPartnerCodeBase(
  fullName?: string | null,
  email?: string | null,
  uid?: string | null
): string {
  const fromName = sanitizePartnerCodeCandidate(fullName || "");
  if (fromName.length >= 2 && !isSystemOrderReference(fromName)) {
    return fromName.slice(0, 32);
  }

  const emailLocal = (email || "").split("@")[0] || "";
  const fromEmail = sanitizePartnerCodeCandidate(emailLocal);
  if (fromEmail.length >= 2 && !isSystemOrderReference(fromEmail)) {
    return fromEmail.slice(0, 32);
  }

  const uidSuffix = sanitizePartnerCodeCandidate(uid || "").slice(0, 6) || "01";
  return `mitra${uidSuffix}`.slice(0, 32);
}

export function extractReferralCodeFromUrlString(
  search = typeof window !== "undefined" ? window.location.search : "",
  hash = typeof window !== "undefined" ? window.location.hash : ""
): string | null {
  try {
    const candidates: string[] = [];
    if (search && typeof search === "string") {
      candidates.push(search.startsWith("?") ? search.slice(1) : search);
    }
    if (hash && typeof hash === "string" && hash.includes("?")) {
      candidates.push(hash.slice(hash.indexOf("?") + 1));
    }

    for (const rawQuery of candidates) {
      if (!rawQuery) continue;
      const segments = rawQuery.split("&");
      for (const segment of segments) {
        if (!segment) continue;
        let decodedSegment = segment;
        try {
          decodedSegment = decodeURIComponent(segment);
        } catch {
          decodedSegment = segment;
        }

        const colonOrEqMatch = decodedSegment.match(/^(?:href|ref)\s*[:=]\s*(.+)$/i);
        if (!colonOrEqMatch) continue;

        const rawVal = (colonOrEqMatch[1] || "").split(/[/?#]/)[0].trim();
        if (!rawVal || isSystemOrderReference(rawVal)) {
          continue;
        }

        const sanitized = sanitizePartnerCodeCandidate(rawVal);
        if (isValidPartnerCodeSlug(sanitized) && !isSystemOrderReference(sanitized)) {
          return sanitized;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function readCapturedReferral(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AFFILIATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReferralPayload>;
    if (!parsed || typeof parsed.code !== "string") return null;
    const clean = sanitizePartnerCodeCandidate(parsed.code);
    if (!isValidPartnerCodeSlug(clean)) return null;
    if (
      typeof parsed.capturedAt === "number" &&
      Date.now() - parsed.capturedAt > AFFILIATE_REFERRAL_TTL_MS
    ) {
      window.localStorage.removeItem(AFFILIATE_STORAGE_KEY);
      return null;
    }
    return clean;
  } catch {
    return null;
  }
}

export function saveCapturedReferral(code: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const clean = sanitizePartnerCodeCandidate(code);
    if (!isValidPartnerCodeSlug(clean) || isSystemOrderReference(clean)) {
      return null;
    }
    const payload: StoredReferralPayload = {
      code: clean,
      capturedAt: Date.now(),
    };
    window.localStorage.setItem(AFFILIATE_STORAGE_KEY, JSON.stringify(payload));
    return clean;
  } catch {
    return null;
  }
}

export function captureReferralFromUrl(): string | null {
  try {
    const fromUrl = extractReferralCodeFromUrlString();
    if (fromUrl) {
      return saveCapturedReferral(fromUrl) || fromUrl;
    }
    return readCapturedReferral();
  } catch {
    return null;
  }
}

export function clearCapturedReferral(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AFFILIATE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function buildAffiliateShareUrl(partnerCode: string): string {
  const clean = sanitizePartnerCodeCandidate(partnerCode);
  return `${AFFILIATE_SHARE_ORIGIN}?href:${clean || "mitra"}`;
}

export function formatBuyerMaskedLabel(
  fullName?: string | null,
  email?: string | null
): string {
  try {
    const cleanName = (fullName || "").trim().replace(/\s+/g, " ");
    const firstWord = cleanName ? cleanName.split(" ")[0].slice(0, 24) : "";

    const cleanEmail = (email || "").trim().toLowerCase();
    let maskedEmail = "";
    if (cleanEmail.includes("@")) {
      const [local, domain] = cleanEmail.split("@");
      const firstChar = (local || "u").slice(0, 1);
      maskedEmail = `${firstChar}***@${domain}`;
    }

    if (firstWord && maskedEmail) {
      return `${firstWord} (${maskedEmail})`.slice(0, 80);
    }
    if (firstWord.length >= 2) {
      return firstWord.slice(0, 80);
    }
    if (maskedEmail.length >= 2) {
      return maskedEmail.slice(0, 80);
    }
  } catch {
    // ignore formatting errors
  }
  return "Pembelajar Superlingo";
}

export function formatIdrCurrency(amount: number): string {
  try {
    const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
    return `Rp ${new Intl.NumberFormat("id-ID").format(safe)}`;
  } catch {
    return `Rp ${Math.max(0, Math.round(amount || 0))}`;
  }
}
