export const AFFILIATE_STORAGE_KEY = "superlingo_affiliate_ref_v1";
export const AFFILIATE_COMMISSION_RATE = 20 as const;
export const AFFILIATE_SHARE_ORIGIN = "https://www.superlingo.my.id";
const AFFILIATE_REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredReferralPayload {
  code: string;
  partnerName?: string;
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

function readCapturedReferralPayload(): StoredReferralPayload | null {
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
    const cleanPartnerName =
      typeof parsed.partnerName === "string" ? parsed.partnerName.trim().slice(0, 100) : "";
    return {
      code: clean,
      ...(cleanPartnerName ? { partnerName: cleanPartnerName } : {}),
      capturedAt:
        typeof parsed.capturedAt === "number" ? parsed.capturedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function readCapturedReferral(): string | null {
  return readCapturedReferralPayload()?.code || null;
}

export function readCapturedReferralInfo(): {
  code: string;
  partnerName?: string;
} | null {
  const payload = readCapturedReferralPayload();
  if (!payload) return null;
  return {
    code: payload.code,
    ...(payload.partnerName ? { partnerName: payload.partnerName } : {}),
  };
}

export function saveCapturedReferral(
  code: string,
  partnerName?: string | null
): string | null {
  if (typeof window === "undefined") return null;
  try {
    const clean = sanitizePartnerCodeCandidate(code);
    if (!isValidPartnerCodeSlug(clean) || isSystemOrderReference(clean)) {
      return null;
    }
    const existing = readCapturedReferralPayload();
    const incomingName =
      typeof partnerName === "string" ? partnerName.trim().slice(0, 100) : "";
    const preservedName =
      incomingName ||
      (existing && existing.code === clean ? existing.partnerName || "" : "");

    const payload: StoredReferralPayload = {
      code: clean,
      ...(preservedName ? { partnerName: preservedName } : {}),
      capturedAt: Date.now(),
    };
    window.localStorage.setItem(AFFILIATE_STORAGE_KEY, JSON.stringify(payload));
    return clean;
  } catch {
    return null;
  }
}

export function saveCapturedReferralName(code: string, partnerName: string): void {
  try {
    const cleanName = partnerName.trim().slice(0, 100);
    if (!cleanName) return;
    saveCapturedReferral(code, cleanName);
  } catch {
    // ignore storage errors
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

export function formatPartnerFallbackName(rawCodeOrName?: string | null): string {
  try {
    const trimmed = (rawCodeOrName || "").trim();
    if (!trimmed) return "";

    if (/[\sA-Z]/.test(trimmed) && !/^[^a-zA-Z0-9]+$/.test(trimmed)) {
      return trimmed.replace(/\s+/g, " ").slice(0, 100);
    }

    const spaced = trimmed
      .replace(/[-_+.]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!spaced) return "";

    return spaced
      .split(" ")
      .map((word) => {
        if (!word) return "";
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ")
      .slice(0, 100);
  } catch {
    return (rawCodeOrName || "").trim().slice(0, 100);
  }
}

export function buildPaymentConfirmationMessage(params: {
  email?: string | null;
  partnerName?: string | null;
}): string {
  try {
    const cleanEmail = (params.email || "").trim().toLowerCase();
    const displayEmail = cleanEmail || "[EMAIL_USER]";
    const cleanPartner = (params.partnerName || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 100);
    const partnerSegment = cleanPartner ? ` (Sales/Mitra: ${cleanPartner})` : "";
    return `Halo Admin, saya sudah melakukan pembayaran di Mayar menggunakan email: ${displayEmail}${partnerSegment}. Mohon bantu aktivasi paket premium saya.`;
  } catch {
    const fallbackEmail = (params.email || "").trim().toLowerCase() || "[EMAIL_USER]";
    return `Halo Admin, saya sudah melakukan pembayaran di Mayar menggunakan email: ${fallbackEmail}. Mohon bantu aktivasi paket premium saya.`;
  }
}
