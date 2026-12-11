import QRCode from "qrcode";

export type IdCardOrientation = "portrait" | "landscape";
export type IdCardPhotoFocal = "top" | "center" | "bottom";

export interface IdCardRenderData {
  fullName: string;
  memberNumber: string;
  partnerCode: string;
  validUntilLabel: string;
  verificationUrl: string;
  barcodeValue: string;
  photoDataUrl: string;
  photoFocal: IdCardPhotoFocal;
  orientation: IdCardOrientation;
}

const TEMPLATE_ASSET_URL = "/assets/aistudio/idcard_d373988b";
const ALLOWED_PHOTO_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

let cachedHeaderLogosPromise: Promise<{
  indoDigitalUrl: string | null;
  superlingoUrl: string | null;
}> | null = null;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

export function loadTemplateHeaderLogos(): Promise<{
  indoDigitalUrl: string | null;
  superlingoUrl: string | null;
}> {
  if (cachedHeaderLogosPromise) {
    return cachedHeaderLogosPromise;
  }

  cachedHeaderLogosPromise = (async () => {
    try {
      const img = await loadImageElement(TEMPLATE_ASSET_URL);
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      if (!natW || !natH) {
        return { indoDigitalUrl: null, superlingoUrl: null };
      }

      const cropRegion = (
        rx: number,
        ry: number,
        rw: number,
        rh: number
      ): string | null => {
        const sx = Math.round(rx * natW);
        const sy = Math.round(ry * natH);
        const sw = Math.max(1, Math.round(rw * natW));
        const sh = Math.max(1, Math.round(rh * natH));
        const canvas = document.createElement("canvas");
        canvas.width = sw * 2;
        canvas.height = sh * 2;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/png");
      };

      // Coordinates calibrated for /public/assets/aistudio/idcard_d373988b (832x1248)
      const indoDigitalUrl = cropRegion(0.036, 0.026, 0.435, 0.108);
      const superlingoUrl = cropRegion(0.528, 0.026, 0.440, 0.108);
      return { indoDigitalUrl, superlingoUrl };
    } catch {
      return { indoDigitalUrl: null, superlingoUrl: null };
    }
  })();

  return cachedHeaderLogosPromise;
}

export async function compressAndFitIdCardPhoto(file: File): Promise<string> {
  if (!file) {
    throw new Error("Pilih file foto terlebih dahulu.");
  }
  const mime = (file.type || "").toLowerCase();
  if (mime && !ALLOWED_PHOTO_MIME.has(mime)) {
    throw new Error("Format foto harus JPG, PNG, atau WEBP.");
  }
  if (file.size <= 0 || file.size > 12 * 1024 * 1024) {
    throw new Error("Ukuran file foto maksimal 12 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error("Dimensi foto tidak valid.");
    }

    const maxSide = 760;
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const targetW = Math.max(120, Math.round(srcW * scale));
    const targetH = Math.max(120, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung pemrosesan foto.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    for (const quality of [0.9, 0.82, 0.72, 0.6]) {
      const candidate = canvas.toDataURL("image/jpeg", quality);
      if (candidate.length <= 280_000) {
        return candidate;
      }
    }
    return canvas.toDataURL("image/jpeg", 0.52);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function generateVerificationQrDataUrl(
  payload: string,
  sizePx = 300
): Promise<string> {
  const safePayload =
    (payload || "").trim() || "https://www.superlingo.my.id";
  return QRCode.toDataURL(safePayload, {
    width: sizePx,
    margin: 1,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0b2d4d",
      light: "#ffffff",
    },
  });
}

// Standard ISO/IEC 16388 Code 39 patterns (n = narrow, w = wide)
const CODE39_TABLE: Record<string, string> = {
  "0": "nnnwwnwnn",
  "1": "wnnwnnnnw",
  "2": "nnwwnnnnw",
  "3": "wnwwnnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwwnnwnn",
  A: "wnnnnwnnw",
  B: "nnwnnwnnw",
  C: "wnwnnwnnn",
  D: "nnnnwwnnw",
  E: "wnnnwwnnn",
  F: "nnwnwwnnn",
  G: "nnnnnwwnw",
  H: "wnnnnwwnn",
  I: "nnwnnwwnn",
  J: "nnnnwwwnn",
  K: "wnnnnnnww",
  L: "nnwnnnnww",
  M: "wnwnnnnwn",
  N: "nnnnwnnww",
  O: "wnnnwnnwn",
  P: "nnwnwnnwn",
  Q: "nnnnnnwww",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnnwnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  "$": "nwnwnwnnn",
  "/": "nwnwnnnwn",
  "+": "nwnnnwnwn",
  "%": "nnnwnwnwn",
  "*": "nwnnwnwnn",
};

export interface BarcodeBar {
  x: number;
  w: number;
}

export function buildCode39Bars(rawValue: string): {
  bars: BarcodeBar[];
  totalWidth: number;
  sanitizedValue: string;
} {
  const sanitized = (rawValue || "SLG-001")
    .toUpperCase()
    .replace(/[^0-9A-Z\-./+$% ]/g, "")
    .trim()
    .slice(0, 20) || "SLG-001";

  const encoded = `*${sanitized}*`;
  const bars: BarcodeBar[] = [];
  let cursor = 0;
  const wideFactor = 2.6;
  const gapWidth = 1;

  for (let i = 0; i < encoded.length; i += 1) {
    const ch = encoded[i];
    const pattern = CODE39_TABLE[ch] || CODE39_TABLE["-"];
    for (let j = 0; j < pattern.length; j += 1) {
      const unitWidth = pattern[j] === "w" ? wideFactor : 1;
      const isBar = j % 2 === 0;
      if (isBar) {
        bars.push({ x: cursor, w: unitWidth });
      }
      cursor += unitWidth;
    }
    if (i < encoded.length - 1) {
      cursor += gapWidth;
    }
  }

  return {
    bars,
    totalWidth: Math.max(1, cursor),
    sanitizedValue: sanitized,
  };
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focal: IdCardPhotoFocal
) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  if (!sw || !sh) return;

  const targetRatio = dw / dh;
  const srcRatio = sw / sh;
  let cropW = sw;
  let cropH = sh;
  let sx = 0;
  let sy = 0;

  if (srcRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / targetRatio;
    const maxOffset = Math.max(0, sh - cropH);
    if (focal === "top") {
      sy = 0;
    } else if (focal === "bottom") {
      sy = maxOffset;
    } else {
      sy = maxOffset * 0.5;
    }
  }

  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

function drawTechNetworkNodes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  const points = [
    [0.06, 0.22],
    [0.14, 0.38],
    [0.08, 0.56],
    [0.2, 0.48],
    [0.24, 0.28],
    [0.18, 0.72],
    [0.78, 0.24],
    [0.86, 0.38],
    [0.93, 0.28],
    [0.82, 0.56],
    [0.91, 0.62],
    [0.75, 0.46],
  ].map(([px, py]) => [x + px * w, y + py * h]);

  const edges = [
    [0, 1],
    [1, 2],
    [1, 3],
    [0, 4],
    [3, 4],
    [2, 5],
    [3, 5],
    [6, 7],
    [7, 8],
    [6, 11],
    [7, 9],
    [9, 10],
    [9, 11],
    [8, 10],
  ];

  ctx.strokeStyle = "rgba(125, 211, 252, 0.22)";
  ctx.lineWidth = 1.6;
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(points[a][0], points[a][1]);
    ctx.lineTo(points[b][0], points[b][1]);
    ctx.stroke();
  }

  for (const [px, py] of points) {
    ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPassportPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.fillStyle = "#e6eef6";
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const headY = y + h * 0.36;
  const headR = Math.min(w, h) * 0.17;

  ctx.fillStyle = "#9eb1c4";
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  const bodyW = w * 0.62;
  const bodyH = h * 0.26;
  const bodyY = headY + headR + h * 0.05;
  ctx.beginPath();
  ctx.moveTo(cx - bodyW / 2, bodyY + bodyH);
  ctx.quadraticCurveTo(cx - bodyW / 2, bodyY, cx, bodyY);
  ctx.quadraticCurveTo(cx + bodyW / 2, bodyY, cx + bodyW / 2, bodyY + bodyH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = `700 ${Math.round(w * 0.068)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("[ PASFOTO / PHOTO ]", cx, y + h * 0.84);
  ctx.restore();
}

function drawHeaderBrandLogos(
  ctx: CanvasRenderingContext2D,
  headerX: number,
  headerY: number,
  headerW: number,
  headerH: number,
  indoLogoImg: HTMLImageElement | null,
  superlingoLogoImg: HTMLImageElement | null
) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(headerX, headerY, headerW, headerH);

  const midX = headerX + headerW / 2;
  const padX = headerW * 0.04;
  const padY = headerH * 0.14;
  const slotW = headerW / 2 - padX * 1.5;
  const slotH = headerH - padY * 2;

  // Vertical divider
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(midX, headerY + headerH * 0.18);
  ctx.lineTo(midX, headerY + headerH * 0.82);
  ctx.stroke();

  if (indoLogoImg) {
    const ratio = Math.min(
      slotW / (indoLogoImg.naturalWidth || slotW),
      slotH / (indoLogoImg.naturalHeight || slotH)
    );
    const drawW = (indoLogoImg.naturalWidth || slotW) * ratio;
    const drawH = (indoLogoImg.naturalHeight || slotH) * ratio;
    ctx.drawImage(
      indoLogoImg,
      headerX + padX + (slotW - drawW) / 2,
      headerY + (headerH - drawH) / 2,
      drawW,
      drawH
    );
  } else {
    ctx.fillStyle = "#0f3a68";
    ctx.font = `800 ${Math.round(headerH * 0.28)}px "Outfit", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("INDO DIGITAL", headerX + headerW * 0.25, headerY + headerH * 0.44);
    ctx.fillStyle = "#475569";
    ctx.font = `600 ${Math.round(headerH * 0.11)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("INOVASI DIGITAL INDONESIA", headerX + headerW * 0.25, headerY + headerH * 0.68);
  }

  if (superlingoLogoImg) {
    const ratio = Math.min(
      slotW / (superlingoLogoImg.naturalWidth || slotW),
      slotH / (superlingoLogoImg.naturalHeight || slotH)
    );
    const drawW = (superlingoLogoImg.naturalWidth || slotW) * ratio;
    const drawH = (superlingoLogoImg.naturalHeight || slotH) * ratio;
    ctx.drawImage(
      superlingoLogoImg,
      midX + padX * 0.5 + (slotW - drawW) / 2,
      headerY + (headerH - drawH) / 2,
      drawW,
      drawH
    );
  } else {
    ctx.fillStyle = "#0b2d4d";
    ctx.font = `800 ${Math.round(headerH * 0.28)}px "Outfit", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Superlingo", headerX + headerW * 0.75, headerY + headerH * 0.44);
    ctx.fillStyle = "#0369a1";
    ctx.font = `600 ${Math.round(headerH * 0.13)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("AI Language Tutor", headerX + headerW * 0.75, headerY + headerH * 0.68);
  }

  ctx.restore();
}

function drawCode39OnCanvas(
  ctx: CanvasRenderingContext2D,
  rawValue: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const { bars, totalWidth } = buildCode39Bars(rawValue);
  const scaleX = w / totalWidth;
  ctx.save();
  ctx.fillStyle = "#0f172a";
  for (const bar of bars) {
    ctx.fillRect(x + bar.x * scaleX, y, Math.max(1, bar.w * scaleX), h);
  }
  ctx.restore();
}

function fitSingleLineFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontTemplate: (size: number) => string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = fontTemplate(size);
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 1.5;
  }
  return minSize;
}

export async function renderIdCardPngDataUrl(
  data: IdCardRenderData
): Promise<string> {
  const isLandscape = data.orientation === "landscape";
  // >= 300 DPI for CR80 PVC ID Card (54x86mm / 85.6x54mm)
  const W = isLandscape ? 1624 : 1020;
  const H = isLandscape ? 1024 : 1624;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung Canvas PNG export.");
  }

  const [logos, qrDataUrl, photoImg] = await Promise.all([
    loadTemplateHeaderLogos(),
    generateVerificationQrDataUrl(data.verificationUrl, 360),
    data.photoDataUrl ? loadImageElement(data.photoDataUrl).catch(() => null) : Promise.resolve(null),
  ]);

  const [indoImg, superImg, qrImg] = await Promise.all([
    logos.indoDigitalUrl ? loadImageElement(logos.indoDigitalUrl).catch(() => null) : Promise.resolve(null),
    logos.superlingoUrl ? loadImageElement(logos.superlingoUrl).catch(() => null) : Promise.resolve(null),
    loadImageElement(qrDataUrl).catch(() => null),
  ]);

  // Base white card with outer rounded frame
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  roundedRectPath(ctx, 10, 10, W - 20, H - 20, 34);
  ctx.clip();

  if (!isLandscape) {
    // ================= PORTRAIT CR80 (54mm x 86mm) =================
    const headerH = 222;
    drawHeaderBrandLogos(ctx, 0, 0, W, headerH, indoImg, superImg);

    // Orange + Cyan accent bar
    const stripeY = headerH;
    const stripeH = 12;
    ctx.fillStyle = "#f97316";
    ctx.fillRect(0, stripeY, W * 0.72, stripeH);
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(W * 0.7, stripeY, W * 0.3, stripeH);

    // Dark navy geometric network banner
    const bannerTop = stripeY + stripeH;
    const bannerBottom = 860;
    const bannerGrad = ctx.createLinearGradient(0, bannerTop, W, bannerBottom);
    bannerGrad.addColorStop(0, "#0a2a4a");
    bannerGrad.addColorStop(0.55, "#113d66");
    bannerGrad.addColorStop(1, "#0b2e52");
    ctx.fillStyle = bannerGrad;
    ctx.fillRect(0, bannerTop, W, bannerBottom - bannerTop);

    drawTechNetworkNodes(ctx, 0, bannerTop, W, bannerBottom - bannerTop);

    // Sweeping tech stripe cut at bottom of navy banner
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, bannerBottom - 36);
    ctx.lineTo(W * 0.24, bannerBottom - 36);
    ctx.lineTo(W * 0.36, bannerBottom - 165);
    ctx.lineTo(W * 0.64, bannerBottom - 165);
    ctx.lineTo(W * 0.76, bannerBottom - 260);
    ctx.lineTo(W, bannerBottom - 260);
    ctx.lineTo(W, bannerBottom + 6);
    ctx.lineTo(0, bannerBottom + 6);
    ctx.closePath();
    ctx.fill();

    // Cyan & orange accent ribbons right above the white wave
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(0, bannerBottom - 84);
    ctx.lineTo(W * 0.22, bannerBottom - 84);
    ctx.lineTo(W * 0.34, bannerBottom - 210);
    ctx.lineTo(W * 0.65, bannerBottom - 210);
    ctx.lineTo(W * 0.77, bannerBottom - 305);
    ctx.lineTo(W, bannerBottom - 305);
    ctx.lineTo(W, bannerBottom - 260);
    ctx.lineTo(W * 0.76, bannerBottom - 260);
    ctx.lineTo(W * 0.64, bannerBottom - 165);
    ctx.lineTo(W * 0.36, bannerBottom - 165);
    ctx.lineTo(W * 0.24, bannerBottom - 36);
    ctx.lineTo(0, bannerBottom - 36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(W * 0.16, bannerBottom - 44);
    ctx.lineTo(W * 0.23, bannerBottom - 44);
    ctx.lineTo(W * 0.35, bannerBottom - 173);
    ctx.lineTo(W * 0.64, bannerBottom - 173);
    ctx.lineTo(W * 0.76, bannerBottom - 268);
    ctx.lineTo(W, bannerBottom - 268);
    ctx.lineTo(W, bannerBottom - 256);
    ctx.lineTo(W * 0.76, bannerBottom - 256);
    ctx.lineTo(W * 0.64, bannerBottom - 161);
    ctx.lineTo(W * 0.35, bannerBottom - 161);
    ctx.lineTo(W * 0.23, bannerBottom - 32);
    ctx.lineTo(W * 0.16, bannerBottom - 32);
    ctx.closePath();
    ctx.fill();

    // Main title & subtitle
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 72px "Outfit", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SUPERLINGO CREW", W / 2, bannerTop + 74);

    ctx.fillStyle = "#bae6fd";
    ctx.font = `700 40px "Outfit", sans-serif`;
    ctx.fillText("MITRA RESMI", W / 2, bannerTop + 138);

    // Centered Photo Frame
    const outerFrameW = 414;
    const outerFrameH = 496;
    const outerFrameX = (W - outerFrameW) / 2;
    const outerFrameY = 416;

    ctx.save();
    roundedRectPath(ctx, outerFrameX, outerFrameY, outerFrameW, outerFrameH, 34);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#0ea5e9";
    ctx.stroke();
    ctx.restore();

    const innerPad = 18;
    const photoX = outerFrameX + innerPad;
    const photoY = outerFrameY + innerPad;
    const photoW = outerFrameW - innerPad * 2;
    const photoH = outerFrameH - innerPad * 2;

    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.fillStyle = "#e6eef6";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundedRectPath(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.clip();
    if (photoImg) {
      drawCoverImage(ctx, photoImg, photoX, photoY, photoW, photoH, data.photoFocal);
    } else {
      drawPassportPlaceholder(ctx, photoX, photoY, photoW, photoH);
    }
    ctx.restore();

    // NAMA row
    const bodyLeft = 104;
    const bodyRight = W - 104;
    const nameY = 994;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 36px "Outfit", sans-serif`;
    ctx.fillText("NAMA:", bodyLeft, nameY);

    const nameLineStart = bodyLeft + 132;
    const safeName = (data.fullName || "MITRA SUPERLINGO").trim();
    const nameFontSize = fitSingleLineFontSize(
      ctx,
      safeName,
      bodyRight - nameLineStart - 12,
      36,
      23,
      (s) => `800 ${s}px "Plus Jakarta Sans", sans-serif`
    );
    ctx.font = `800 ${nameFontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "#0b2d4d";
    ctx.fillText(safeName, nameLineStart + 6, nameY - 4);

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(nameLineStart, nameY + 10);
    ctx.lineTo(bodyRight, nameY + 10);
    ctx.stroke();

    ctx.fillStyle = "#334155";
    ctx.font = `600 24px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "(Sesuai Pendaftaran Mitra / Full Name)",
      (nameLineStart + bodyRight) / 2,
      nameY + 46
    );

    // NIK / NO. MITRA row
    const nikY = 1138;
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 36px "Outfit", sans-serif`;
    ctx.fillText("NIK / NO. MITRA:", bodyLeft, nikY);

    const nikLineStart = bodyLeft + 324;
    const nikValue = data.memberNumber || "001/ITDI/Superlingo-crew/XII/2026";
    const nikFontSize = fitSingleLineFontSize(
      ctx,
      nikValue,
      bodyRight - nikLineStart - 8,
      28,
      19,
      (s) => `800 ${s}px "Plus Jakarta Sans", sans-serif`
    );
    ctx.font = `800 ${nikFontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "#0f172a";
    ctx.fillText(nikValue, nikLineStart + 4, nikY - 4);

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(nikLineStart, nikY + 10);
    ctx.lineTo(bodyRight, nikY + 10);
    ctx.stroke();

    // Badge box: MITRA RESMI • SUPERLINGO CREW / INDODIGITAL x SUPERLINGO
    const badgeX = 148;
    const badgeW = W - 296;
    const badgeY = 1222;
    const badgeH = 128;

    ctx.save();
    roundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 24);
    ctx.fillStyle = "#f0f7ff";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 33px "Outfit", sans-serif`;
    ctx.fillText("MITRA RESMI • SUPERLINGO CREW", W / 2, badgeY + 46);

    ctx.fillStyle = "#1e3a5f";
    ctx.font = `700 26px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("INDODIGITAL x SUPERLINGO", W / 2, badgeY + 90);
    ctx.restore();

    // Footer zone
    const footerStripH = 74;
    const validBandH = 56;
    const validBandY = H - footerStripH - validBandH;
    const footerStripY = H - footerStripH;

    // Bottom valid until band
    ctx.fillStyle = "#dff1ff";
    ctx.fillRect(0, validBandY, W, validBandH);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 22px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `BERLAKU HINGGA / VALID UNTIL: ${data.validUntilLabel}`,
      W / 2,
      validBandY + validBandH / 2
    );

    // Dark navy footer strip
    ctx.fillStyle = "#0b2d4d";
    ctx.fillRect(0, footerStripY, W, footerStripH);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 22px "Outfit", sans-serif`;
    ctx.fillText(
      "DASHBOARD MITRA - ID CARD MAKER",
      W / 2,
      footerStripY + footerStripH / 2
    );

    // Decorative cyan wing left corner
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.moveTo(0, footerStripY - 120);
    ctx.lineTo(130, footerStripY - 120);
    ctx.lineTo(270, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Bottom-left QR Box
    const qrBoxSize = 186;
    const qrBoxX = 38;
    const qrBoxY = H - qrBoxSize - 32;
    ctx.save();
    roundedRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();
    if (qrImg) {
      ctx.drawImage(qrImg, qrBoxX + 16, qrBoxY + 12, qrBoxSize - 32, qrBoxSize - 44);
    }
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = `800 16px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("QR VERIFIKASI", qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize - 17);
    ctx.restore();

    // Bottom-right Barcode Box
    const bcBoxW = 228;
    const bcBoxH = 148;
    const bcBoxX = W - bcBoxW - 38;
    const bcBoxY = H - bcBoxH - 34;
    ctx.save();
    roundedRectPath(ctx, bcBoxX, bcBoxY, bcBoxW, bcBoxH, 20);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();

    drawCode39OnCanvas(
      ctx,
      data.barcodeValue,
      bcBoxX + 18,
      bcBoxY + 18,
      bcBoxW - 36,
      bcBoxH - 54
    );
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = `700 17px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `[ ${data.barcodeValue} ]`,
      bcBoxX + bcBoxW / 2,
      bcBoxY + bcBoxH - 18
    );
    ctx.restore();
  } else {
    // ================= LANDSCAPE CR80 (85.6mm x 54mm) =================
    const headerH = 176;
    drawHeaderBrandLogos(ctx, 0, 0, W, headerH, indoImg, superImg);

    const stripeY = headerH;
    const stripeH = 10;
    ctx.fillStyle = "#f97316";
    ctx.fillRect(0, stripeY, W * 0.72, stripeH);
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(W * 0.7, stripeY, W * 0.3, stripeH);

    // Left dark navy panel for title + photo
    const leftW = 540;
    const mainTop = stripeY + stripeH;
    const footerStripH = 56;
    const validBandH = 44;
    const mainBottom = H - footerStripH - validBandH;

    const leftGrad = ctx.createLinearGradient(0, mainTop, leftW, mainBottom);
    leftGrad.addColorStop(0, "#0a2a4a");
    leftGrad.addColorStop(1, "#113d66");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, mainTop, leftW, H - mainTop);
    drawTechNetworkNodes(ctx, 0, mainTop, leftW, H - mainTop);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 42px "Outfit", sans-serif`;
    ctx.fillText("SUPERLINGO CREW", leftW / 2, mainTop + 54);
    ctx.fillStyle = "#bae6fd";
    ctx.font = `700 24px "Outfit", sans-serif`;
    ctx.fillText("MITRA RESMI", leftW / 2, mainTop + 96);

    // Photo inside left navy column
    const pOuterW = 310;
    const pOuterH = 382;
    const pOuterX = (leftW - pOuterW) / 2;
    const pOuterY = mainTop + 138;
    ctx.save();
    roundedRectPath(ctx, pOuterX, pOuterY, pOuterW, pOuterH, 28);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#0ea5e9";
    ctx.stroke();
    ctx.restore();

    const pPad = 14;
    const px = pOuterX + pPad;
    const py = pOuterY + pPad;
    const pw = pOuterW - pPad * 2;
    const ph = pOuterH - pPad * 2;
    ctx.save();
    roundedRectPath(ctx, px, py, pw, ph, 20);
    ctx.clip();
    if (photoImg) {
      drawCoverImage(ctx, photoImg, px, py, pw, ph, data.photoFocal);
    } else {
      drawPassportPlaceholder(ctx, px, py, pw, ph);
    }
    ctx.restore();

    // Right white body
    const rx = leftW + 52;
    const rRight = W - 48;

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 30px "Outfit", sans-serif`;
    ctx.fillText("NAMA:", rx, mainTop + 88);

    const nLineStart = rx + 114;
    const safeName = (data.fullName || "MITRA SUPERLINGO").trim();
    const nSize = fitSingleLineFontSize(
      ctx,
      safeName,
      rRight - nLineStart - 8,
      32,
      20,
      (s) => `800 ${s}px "Plus Jakarta Sans", sans-serif`
    );
    ctx.font = `800 ${nSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "#0b2d4d";
    ctx.fillText(safeName, nLineStart + 4, mainTop + 84);

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(nLineStart, mainTop + 96);
    ctx.lineTo(rRight, mainTop + 96);
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = `600 20px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "(Sesuai Pendaftaran Mitra / Full Name)",
      (nLineStart + rRight) / 2,
      mainTop + 126
    );

    // NIK / NO. MITRA
    const rNikY = mainTop + 206;
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 28px "Outfit", sans-serif`;
    ctx.fillText("NIK / NO. MITRA:", rx, rNikY);

    const rNikLineStart = rx + 252;
    const nikValue = data.memberNumber || "001/ITDI/Superlingo-crew/XII/2026";
    const rNikSize = fitSingleLineFontSize(
      ctx,
      nikValue,
      rRight - rNikLineStart - 6,
      24,
      16,
      (s) => `800 ${s}px "Plus Jakarta Sans", sans-serif`
    );
    ctx.font = `800 ${rNikSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = "#0f172a";
    ctx.fillText(nikValue, rNikLineStart + 4, rNikY - 4);

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(rNikLineStart, rNikY + 8);
    ctx.lineTo(rRight, rNikY + 8);
    ctx.stroke();

    // Badge
    const lBadgeW = rRight - rx;
    const lBadgeY = mainTop + 258;
    const lBadgeH = 104;
    ctx.save();
    roundedRectPath(ctx, rx, lBadgeY, lBadgeW, lBadgeH, 20);
    ctx.fillStyle = "#f0f7ff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0f172a";
    ctx.font = `900 28px "Outfit", sans-serif`;
    ctx.fillText("MITRA RESMI • SUPERLINGO CREW", rx + lBadgeW / 2, lBadgeY + 38);
    ctx.fillStyle = "#1e3a5f";
    ctx.font = `700 22px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("INDODIGITAL x SUPERLINGO", rx + lBadgeW / 2, lBadgeY + 74);
    ctx.restore();

    // QR + Barcode row on right
    const codesY = lBadgeY + lBadgeH + 34;
    const qrSz = 166;
    ctx.save();
    roundedRectPath(ctx, rx, codesY, qrSz, qrSz, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();
    if (qrImg) {
      ctx.drawImage(qrImg, rx + 14, codesY + 10, qrSz - 28, qrSz - 38);
    }
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = `800 14px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText("QR VERIFIKASI", rx + qrSz / 2, codesY + qrSz - 14);
    ctx.restore();

    const lBcW = 290;
    const lBcH = 140;
    const lBcX = rRight - lBcW;
    const lBcY = codesY + (qrSz - lBcH) / 2;
    ctx.save();
    roundedRectPath(ctx, lBcX, lBcY, lBcW, lBcH, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1e3a5f";
    ctx.stroke();
    drawCode39OnCanvas(
      ctx,
      data.barcodeValue,
      lBcX + 20,
      lBcY + 18,
      lBcW - 40,
      lBcH - 52
    );
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = `700 16px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(`[ ${data.barcodeValue} ]`, lBcX + lBcW / 2, lBcY + lBcH - 17);
    ctx.restore();

    // Bottom valid until + navy bar
    const validY = H - footerStripH - validBandH;
    ctx.fillStyle = "#dff1ff";
    ctx.fillRect(0, validY, W, validBandH);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 20px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `BERLAKU HINGGA / VALID UNTIL: ${data.validUntilLabel}`,
      W / 2,
      validY + validBandH / 2
    );

    const footerY = H - footerStripH;
    ctx.fillStyle = "#0b2d4d";
    ctx.fillRect(0, footerY, W, footerStripH);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 20px "Outfit", sans-serif`;
    ctx.fillText(
      "DASHBOARD MITRA - ID CARD MAKER",
      W / 2,
      footerY + footerStripH / 2
    );
  }

  ctx.restore();

  // Outer crisp border
  ctx.save();
  roundedRectPath(ctx, 10, 10, W - 20, H - 20, 34);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#cbd5e1";
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL("image/png");
}
