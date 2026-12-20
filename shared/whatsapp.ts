export const WA_INTERNAL_EMAIL_DOMAIN = "wa.superlingo.my.id";
export const WHATSAPP_628_REGEX = /^628\d{7,12}$/;
export const WA_INTERNAL_EMAIL_REGEX = /^(628\d{7,12})@wa\.superlingo\.my\.id$/i;

export type WhatsAppValidationReason =
  | "empty"
  | "starts_with_08"
  | "has_invalid_chars"
  | "wrong_prefix"
  | "invalid_length";

export interface WhatsAppValidationResult {
  valid: boolean;
  normalized: string;
  reason?: WhatsAppValidationReason;
  suggested628?: string;
  message?: string;
}

export const WHATSAPP_08_WARNING_MESSAGE =
  "Mohon maaf, format nomor WhatsApp belum sesuai. Demi kelancaran komunikasi dengan tim dan Team Leader, silakan gunakan awalan 628 (contoh: 6289673686625), bukan 08.";

export function isValidWhatsApp628(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  return WHATSAPP_628_REGEX.test(raw.trim());
}

export function normalizeWhatsAppDigits(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\D/g, "");
}

export function trySuggestWhatsApp628(raw: string): string | undefined {
  const digits = normalizeWhatsAppDigits(raw);
  if (!digits) return undefined;
  if (WHATSAPP_628_REGEX.test(digits)) {
    return digits;
  }
  if (digits.startsWith("08")) {
    const converted = `62${digits.slice(1)}`;
    if (WHATSAPP_628_REGEX.test(converted)) {
      return converted;
    }
  }
  if (digits.startsWith("8")) {
    const converted = `62${digits}`;
    if (WHATSAPP_628_REGEX.test(converted)) {
      return converted;
    }
  }
  return undefined;
}

export function validateWhatsApp628Input(raw: string): WhatsAppValidationResult {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: "",
      reason: "empty",
      message:
        "Mohon isi nomor WhatsApp aktif Anda dengan awalan 628 (contoh: 6289673686625).",
    };
  }

  const digitsOnly = /^\d+$/.test(trimmed);
  const digits = normalizeWhatsAppDigits(trimmed);
  const suggested628 = trySuggestWhatsApp628(trimmed);

  if (trimmed.startsWith("08") || (digits.startsWith("08") && !digitsOnly)) {
    return {
      valid: false,
      normalized: "",
      reason: "starts_with_08",
      suggested628,
      message: WHATSAPP_08_WARNING_MESSAGE,
    };
  }

  if (!digitsOnly) {
    return {
      valid: false,
      normalized: "",
      reason: "has_invalid_chars",
      suggested628,
      message:
        "Mohon maaf, nomor WhatsApp hanya boleh berisi angka tanpa spasi atau tanda '+'/'-'. Demi kelancaran komunikasi dengan tim dan Team Leader, gunakan awalan 628 (contoh: 6289673686625).",
    };
  }

  if (!digits.startsWith("628")) {
    return {
      valid: false,
      normalized: "",
      reason: "wrong_prefix",
      suggested628,
      message:
        "Mohon maaf, format nomor WhatsApp belum sesuai. Demi kelancaran komunikasi dengan tim dan Team Leader, wajib menggunakan awalan 628 (contoh: 6289673686625), bukan 08.",
    };
  }

  if (digits.length < 10 || digits.length > 15) {
    return {
      valid: false,
      normalized: "",
      reason: "invalid_length",
      message:
        "Mohon maaf, panjang nomor WhatsApp harus antara 10 sampai 15 digit angka dengan awalan 628 (contoh: 6289673686625).",
    };
  }

  return {
    valid: true,
    normalized: digits,
  };
}

export function whatsappToInternalEmail(whatsapp: string): string {
  const clean = (whatsapp || "").trim();
  if (!isValidWhatsApp628(clean)) {
    throw new Error("Nomor WhatsApp tidak valid untuk dipetakan ke ID login internal.");
  }
  return `${clean}@${WA_INTERNAL_EMAIL_DOMAIN}`;
}

export function extractWhatsAppFromInternalEmail(email: string | null | undefined): string {
  if (typeof email !== "string") return "";
  const match = WA_INTERNAL_EMAIL_REGEX.exec(email.trim());
  return match && match[1] ? match[1] : "";
}

export function isWhatsAppInternalEmail(email: string | null | undefined): boolean {
  return Boolean(extractWhatsAppFromInternalEmail(email));
}

export function resolveLoginIdentifier(raw: string):
  | { ok: true; email: string; whatsapp: string; isWhatsAppLogin: boolean }
  | { ok: false; validation: WhatsAppValidationResult } {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      validation: {
        valid: false,
        normalized: "",
        reason: "empty",
        message: "Masukkan nomor WhatsApp (awalan 628) atau email akun Anda.",
      },
    };
  }

  if (trimmed.includes("@")) {
    const emailLower = trimmed.toLowerCase();
    return {
      ok: true,
      email: emailLower,
      whatsapp: extractWhatsAppFromInternalEmail(emailLower),
      isWhatsAppLogin: isWhatsAppInternalEmail(emailLower),
    };
  }

  const check = validateWhatsApp628Input(trimmed);
  if (!check.valid) {
    return { ok: false, validation: check };
  }

  return {
    ok: true,
    email: whatsappToInternalEmail(check.normalized),
    whatsapp: check.normalized,
    isWhatsAppLogin: true,
  };
}

export function buildTeamLeaderWaGreeting(
  memberName: string | null | undefined,
  leaderName: string | null | undefined
): string {
  const cleanMember = (memberName || "").trim() || "Mitra";
  const cleanLeader = (leaderName || "").trim() || "Team Leader";
  return `Hi ${cleanMember} perkenalkan saya ${cleanLeader} superlingo yang akan membantu jika ada kendala`;
}

export function buildWhatsAppChatUrl(
  whatsapp: string | null | undefined,
  text?: string
): string | null {
  const clean = (whatsapp || "").trim();
  if (!isValidWhatsApp628(clean)) return null;
  if (typeof text === "string" && text.trim()) {
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/${clean}`;
}

export function resolveAdminQuickActivationInput(raw: string):
  | { ok: true; kind: "whatsapp"; whatsapp: string; fallbackEmail: string }
  | { ok: true; kind: "email"; email: string }
  | { ok: false; validation: WhatsAppValidationResult } {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      validation: {
        valid: false,
        normalized: "",
        reason: "empty",
        message: "Tempel nomor WhatsApp pembeli (awalan 628) atau email akun lama.",
      },
    };
  }

  if (trimmed.includes("@")) {
    const emailLower = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
      return {
        ok: false,
        validation: {
          valid: false,
          normalized: "",
          reason: "has_invalid_chars",
          message: "Format email lama tidak valid. Pastikan alamat email benar atau gunakan nomor WA awalan 628.",
        },
      };
    }
    const aliasWa = extractWhatsAppFromInternalEmail(emailLower);
    if (aliasWa) {
      return {
        ok: true,
        kind: "whatsapp",
        whatsapp: aliasWa,
        fallbackEmail: emailLower,
      };
    }
    return { ok: true, kind: "email", email: emailLower };
  }

  // Auto-strip spaces and hyphens for admin paste convenience before validating 628 format
  const compact = trimmed.replace(/[\s-]+/g, "");
  const check = validateWhatsApp628Input(compact);
  if (!check.valid) {
    return { ok: false, validation: check };
  }

  return {
    ok: true,
    kind: "whatsapp",
    whatsapp: check.normalized,
    fallbackEmail: whatsappToInternalEmail(check.normalized),
  };
}

export function buildMayarAdminWaConfirmationMessage(params: {
  name?: string | null;
  whatsapp?: string | null;
  packageLabel?: string | null;
  mayarEmail?: string | null;
  partnerName?: string | null;
}): string {
  const cleanName = (params.name || "").trim().replace(/\s+/g, " ") || "-";
  const cleanWa = (params.whatsapp || "").trim() || "-";
  const cleanPackage = (params.packageLabel || "").trim() || "1 Bulan";
  const cleanMayarEmail = (params.mayarEmail || "").trim().toLowerCase();
  const cleanPartner = (params.partnerName || "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 100);

  const lines = [
    "Halo Admin Superlingo, saya sudah melakukan pembayaran via Mayar. Mohon aktivasi akun Premium saya:",
    `- Nama: ${cleanName}`,
    `- No. WA Akun: ${cleanWa}`,
    `- Paket / Durasi: ${cleanPackage}`,
    `- Email di Mayar (opsional): ${cleanMayarEmail || "-"}`,
  ];
  if (cleanPartner) {
    lines.push(`- Sales / Mitra: ${cleanPartner}`);
  }
  lines.push("(Saya lampirkan bukti pembayaran)");
  return lines.join("\n");
}

