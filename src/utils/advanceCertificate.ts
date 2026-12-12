import { ADVANCED_JOURNEY_UNITS } from "../data/languages";
import type { LanguageItem } from "../types";

export interface AdvanceCertificateRecord {
  certificateNumber: string;
  recipientName: string;
  languageCode: string;
  languageName: string;
  languageNativeName: string;
  languageFlag: string;
  levelLabel: string;
  completedAtIso: string;
  completedAtFormatted: string;
  isTestMode?: boolean;
}

export interface AdvanceProgressSummary {
  totalNodes: number;
  completedNodesCount: number;
  totalSections: number;
  completedSectionsCount: number;
  progressPercent: number;
  isComplete: boolean;
}

const ADVANCE_CERTIFICATES_STORAGE_KEY = "superlingo_adv_certificates_v1";
const ADVANCE_CERT_SEQUENCE_STORAGE_KEY = "superlingo_adv_cert_seq_v1";
const CERTIFICATE_TEMPLATE_ASSET_URL = "/assets/aistudio/1797071361925_bad1a894.jpg";

export function formatCertificateDateId(dateInput: Date | string | number = new Date()): string {
  try {
    const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(dt.getTime())) {
      return new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    return dt.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "2026";
  }
}

export function evaluateAdvanceCompletion(
  completedNodeIds: string[] | undefined | null,
  passedAdvancedSectionNumbers?: number[] | undefined | null
): AdvanceProgressSummary {
  try {
    const completedSet = new Set(Array.isArray(completedNodeIds) ? completedNodeIds : []);
    const passedSectionSet = new Set(
      Array.isArray(passedAdvancedSectionNumbers) ? passedAdvancedSectionNumbers : []
    );
    const units = ADVANCED_JOURNEY_UNITS;
    let totalNodes = 0;
    let completedNodesCount = 0;
    let completedSectionsCount = 0;

    for (let uIdx = 0; uIdx < units.length; uIdx++) {
      const unit = units[uIdx];
      const sectionNumber = uIdx + 1;
      // "speak" nodes open AI Tutor conversation and never mark nodeId in completedNodes
      const completableNodes = (unit.nodes || []).filter((n) => n.kind !== "speak");
      totalNodes += completableNodes.length;

      let unitDone = 0;
      for (const node of completableNodes) {
        if (completedSet.has(node.id)) {
          completedNodesCount += 1;
          unitDone += 1;
        }
      }

      const unitCompleted =
        (completableNodes.length > 0 && unitDone >= completableNodes.length) ||
        passedSectionSet.has(sectionNumber);
      if (unitCompleted) {
        completedSectionsCount += 1;
      }
    }

    const totalSections = units.length;
    const progressPercent =
      totalNodes > 0 ? Math.min(100, Math.round((completedNodesCount / totalNodes) * 100)) : 0;
    const isComplete =
      totalSections > 0 &&
      completedSectionsCount >= totalSections &&
      (completedNodesCount >= totalNodes || passedSectionSet.size >= totalSections);

    return {
      totalNodes,
      completedNodesCount,
      totalSections,
      completedSectionsCount,
      progressPercent,
      isComplete,
    };
  } catch {
    return {
      totalNodes: 7,
      completedNodesCount: 0,
      totalSections: 3,
      completedSectionsCount: 0,
      progressPercent: 0,
      isComplete: false,
    };
  }
}

function readCertificateMap(): Record<string, AdvanceCertificateRecord> {
  try {
    if (typeof window === "undefined" || !window.localStorage) return {};
    const raw = window.localStorage.getItem(ADVANCE_CERTIFICATES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, AdvanceCertificateRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCertificateMap(map: Record<string, AdvanceCertificateRecord>): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(ADVANCE_CERTIFICATES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function allocateNextAdvanceCertificateNumber(): string {
  const year = new Date().getFullYear();
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return `SLG-ADV-${year}-0001`;
    }
    const raw = window.localStorage.getItem(ADVANCE_CERT_SEQUENCE_STORAGE_KEY);
    let lastSeq = 0;
    let storedYear = year;
    if (raw) {
      const parsed = JSON.parse(raw) as { year?: number; lastSeq?: number };
      if (typeof parsed?.year === "number") storedYear = parsed.year;
      if (typeof parsed?.lastSeq === "number" && Number.isFinite(parsed.lastSeq)) {
        lastSeq = parsed.lastSeq;
      }
    }
    const nextSeq = storedYear === year ? Math.max(1, lastSeq + 1) : 1;
    window.localStorage.setItem(
      ADVANCE_CERT_SEQUENCE_STORAGE_KEY,
      JSON.stringify({ year, lastSeq: nextSeq })
    );
    return `SLG-ADV-${year}-${String(nextSeq).padStart(4, "0")}`;
  } catch {
    const fallbackSuffix = String(Math.floor(1 + (Date.now() % 8999))).padStart(4, "0");
    return `SLG-ADV-${year}-${fallbackSuffix}`;
  }
}

function sanitizeRecipientName(name?: string | null): string {
  const clean = (name || "").replace(/\s+/g, " ").trim();
  if (!clean) return "Peserta Superlingo";
  return clean.slice(0, 56);
}

function buildRecordKey(ownerKey: string, languageCode: string): string {
  const safeOwner = (ownerKey || "guest").trim().toLowerCase() || "guest";
  const safeLang = (languageCode || "en").trim().toLowerCase() || "en";
  return `${safeOwner}::${safeLang}`;
}

export function getSavedAdvanceCertificate(
  ownerKey: string,
  languageCode: string
): AdvanceCertificateRecord | null {
  try {
    const map = readCertificateMap();
    const directKey = buildRecordKey(ownerKey, languageCode);
    if (map[directKey]) return map[directKey];

    // Also allow claiming a guest-earned certificate when user signs in on the same device
    if (ownerKey !== "guest") {
      const guestKey = buildRecordKey("guest", languageCode);
      if (map[guestKey]) return map[guestKey];
    }
    return null;
  } catch {
    return null;
  }
}

export function getSavedAdvanceCertificatesForOwner(
  ownerKey: string
): AdvanceCertificateRecord[] {
  try {
    const map = readCertificateMap();
    const safeOwner = (ownerKey || "guest").trim().toLowerCase() || "guest";
    const ownerPrefix = `${safeOwner}::`;
    const list: AdvanceCertificateRecord[] = [];
    const seenLangs = new Set<string>();

    for (const [key, rec] of Object.entries(map)) {
      if (!rec || !rec.certificateNumber) continue;
      if (key.startsWith(ownerPrefix)) {
        seenLangs.add(rec.languageCode);
        list.push(rec);
      }
    }

    if (safeOwner !== "guest") {
      for (const [key, rec] of Object.entries(map)) {
        if (!rec || !rec.certificateNumber) continue;
        if (key.startsWith("guest::") && !seenLangs.has(rec.languageCode)) {
          list.push(rec);
        }
      }
    }

    return list.sort((a, b) =>
      String(b.completedAtIso || "").localeCompare(String(a.completedAtIso || ""))
    );
  } catch {
    return [];
  }
}

export function ensureAdvanceCertificate(params: {
  ownerKey: string;
  recipientName?: string | null;
  language: LanguageItem;
  completedNodeIds: string[];
  passedAdvancedSectionNumbers?: number[];
}): AdvanceCertificateRecord | null {
  try {
    const existing = getSavedAdvanceCertificate(params.ownerKey, params.language.code);
    const cleanName = sanitizeRecipientName(params.recipientName);

    if (existing) {
      // Keep original certificateNumber & completion date stable; refresh generic name if user set their real name
      if (
        existing.recipientName === "Peserta Superlingo" &&
        cleanName !== "Peserta Superlingo"
      ) {
        const updated: AdvanceCertificateRecord = {
          ...existing,
          recipientName: cleanName,
        };
        const map = readCertificateMap();
        map[buildRecordKey(params.ownerKey, params.language.code)] = updated;
        writeCertificateMap(map);
        return updated;
      }
      return existing;
    }

    const progress = evaluateAdvanceCompletion(
      params.completedNodeIds,
      params.passedAdvancedSectionNumbers
    );
    if (!progress.isComplete) {
      return null;
    }

    const now = new Date();
    const record: AdvanceCertificateRecord = {
      certificateNumber: allocateNextAdvanceCertificateNumber(),
      recipientName: cleanName,
      languageCode: params.language.code,
      languageName: params.language.name,
      languageNativeName: params.language.nativeName,
      languageFlag: params.language.flag,
      levelLabel: "Advance",
      completedAtIso: now.toISOString(),
      completedAtFormatted: formatCertificateDateId(now),
      isTestMode: false,
    };

    const map = readCertificateMap();
    map[buildRecordKey(params.ownerKey, params.language.code)] = record;
    writeCertificateMap(map);
    return record;
  } catch {
    return null;
  }
}

/**
 * Purely in-memory certificate preview builder for Admin Mode Test.
 * NEVER touches production localStorage records or production sequence counters.
 */
export function createTestCertificatePreview(params: {
  recipientName: string;
  language: LanguageItem;
  testSequence?: number;
}): AdvanceCertificateRecord {
  try {
    const year = new Date().getFullYear();
    const seqNum = Math.max(1, Math.round(params.testSequence ?? 1));
    const padded = String(seqNum).padStart(4, "0");
    const now = new Date();

    return {
      certificateNumber: `SLG-TEST-${year}-${padded}`,
      recipientName: sanitizeRecipientName(params.recipientName),
      languageCode: params.language.code,
      languageName: params.language.name,
      languageNativeName: params.language.nativeName,
      languageFlag: params.language.flag,
      levelLabel: "Advance",
      completedAtIso: now.toISOString(),
      completedAtFormatted: formatCertificateDateId(now),
      isTestMode: true,
    };
  } catch {
    return {
      certificateNumber: `SLG-TEST-${new Date().getFullYear()}-0001`,
      recipientName: "Peserta Uji Coba",
      languageCode: "en",
      languageName: "English",
      languageNativeName: "English",
      languageFlag: "🇺🇸",
      levelLabel: "Advance",
      completedAtIso: new Date().toISOString(),
      completedAtFormatted: formatCertificateDateId(),
      isTestMode: true,
    };
  }
}

const renderedPngCache = new Map<string, string>();

function loadTemplateImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load certificate template"));
    img.src = src;
  });
}

function drawFallbackVectorCertificate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  record: AdvanceCertificateRecord
): void {
  // Cream parchment backdrop
  ctx.fillStyle = "#fbf7ec";
  ctx.fillRect(0, 0, w, h);

  // Navy & Gold Outer Frame
  ctx.strokeStyle = "#103254";
  ctx.lineWidth = 28;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = "#c89d47";
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);
  ctx.strokeRect(62, 62, w - 124, h - 124);

  ctx.textAlign = "center";
  ctx.fillStyle = "#0e3152";
  ctx.font = '800 54px "Outfit", sans-serif';
  ctx.fillText("Superlingo", w / 2, 185);
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#475569";
  ctx.fillText("AI Language Tutor", w / 2, 222);

  ctx.fillStyle = "#0f2d4c";
  ctx.font = '700 62px Georgia, "Times New Roman", serif';
  ctx.fillText("CERTIFICATE OF COMPLETION", w / 2, 370);

  drawDynamicCertificateOverlayText(ctx, w, h, record);
}

function drawDynamicCertificateOverlayText(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  record: AdvanceCertificateRecord
): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // 1. Recipient Name (auto-fit width cleanly)
  const displayName = sanitizeRecipientName(record.recipientName).toUpperCase();
  const maxNameWidth = w * 0.56;
  let nameFontPx = Math.round(w * 0.044);
  ctx.font = `800 ${nameFontPx}px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif`;
  while (nameFontPx > 28 && ctx.measureText(displayName).width > maxNameWidth) {
    nameFontPx -= 2;
    ctx.font = `800 ${nameFontPx}px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  ctx.fillStyle = "#0f2d4c";
  ctx.fillText(displayName, w * 0.5, h * 0.632);

  // Subtle gold hairline under name
  ctx.strokeStyle = "rgba(196, 154, 70, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.31, h * 0.674);
  ctx.lineTo(w * 0.69, h * 0.674);
  ctx.stroke();

  // 2. Completion Statement & Language + Level
  ctx.fillStyle = "#1e293b";
  ctx.font = `italic 500 ${Math.round(w * 0.0195)}px Georgia, "Times New Roman", serif`;
  ctx.fillText(
    "This certifies the successful completion of all",
    w * 0.5,
    h * 0.715
  );
  ctx.fillText(
    `${record.levelLabel} level sections in ${record.languageName} (${record.languageNativeName}).`,
    w * 0.5,
    h * 0.752
  );

  // 3. Date of completion
  ctx.fillStyle = "#475569";
  ctx.font = `600 ${Math.round(w * 0.0145)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(
    `Completed on ${record.completedAtFormatted}`,
    w * 0.5,
    h * 0.798
  );

  // 4. Certificate Number (and subtle TEST badge label if Mode Test)
  ctx.fillStyle = record.isTestMode ? "#9a3412" : "#0f172a";
  ctx.font = `700 ${Math.round(w * 0.0165)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(
    `Certificate No: ${record.certificateNumber}`,
    w * 0.5,
    h * 0.876
  );

  if (record.isTestMode) {
    ctx.fillStyle = "#b45309";
    ctx.font = `800 ${Math.round(w * 0.0115)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText("PREVIEW MODE TEST ADMIN", w * 0.5, h * 0.904);
  }

  ctx.restore();
}

export async function renderCertificatePngDataUrl(
  record: AdvanceCertificateRecord
): Promise<string> {
  const cacheKey = `${record.certificateNumber}|${record.recipientName}|${record.languageCode}|${record.completedAtFormatted}|${Boolean(record.isTestMode)}`;
  const cached = renderedPngCache.get(cacheKey);
  if (cached) return cached;

  const width = 1600;
  const height = 1200;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  try {
    try {
      await document.fonts?.ready;
    } catch {
      // ignore font readiness failures
    }

    const img = await loadTemplateImage(CERTIFICATE_TEMPLATE_ASSET_URL);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    // Sample a clean 1px horizontal parchment slice right above the name zone (y = 57.6%)
    // so the dynamic text area matches exact template parchment shading with zero hard box!
    const patchX = Math.round(width * 0.255);
    const patchW = Math.round(width * 0.49);
    const patchY = Math.round(height * 0.584);
    const patchH = Math.round(height * 0.335);
    const sampleY = Math.round(height * 0.576);
    ctx.drawImage(canvas, patchX, sampleY, patchW, 2, patchX, patchY, patchW, patchH);

    drawDynamicCertificateOverlayText(ctx, width, height, record);
  } catch {
    drawFallbackVectorCertificate(ctx, width, height, record);
  }

  const dataUrl = canvas.toDataURL("image/png");
  if (renderedPngCache.size > 20) {
    renderedPngCache.clear();
  }
  renderedPngCache.set(cacheKey, dataUrl);
  return dataUrl;
}
