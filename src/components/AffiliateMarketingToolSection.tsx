import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  MessageSquareShare,
  Sparkles,
  X,
} from "lucide-react";
import waStatusLearnImg from "../assets/images/promo_wa_status_learn_1796886352654.jpg";
import waStatusCareerImg from "../assets/images/promo_wa_status_career_1796886353872.jpg";
import feedSquareAppImg from "../assets/images/promo_feed_square_app_1796886353694.jpg";
import postPortraitClubImg from "../assets/images/promo_post_portrait_club_1796886355375.jpg";

interface AffiliateMarketingToolSectionProps {
  partnerCode: string;
  shareUrl: string;
}

type CopyChannelFilter = "all" | "wa_status" | "broadcast" | "social";

interface PromoCopyTemplate {
  id: string;
  channel: Exclude<CopyChannelFilter, "all">;
  channelLabel: string;
  title: string;
  buildText: (shareUrl: string) => string;
}

interface PromoBannerAsset {
  id: string;
  title: string;
  formatLabel: string;
  aspectClass: string;
  imageUrl: string;
  canvasWidth: number;
  canvasHeight: number;
  badgeText: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  filePrefix: string;
}

const COPY_TEMPLATES: PromoCopyTemplate[] = [
  {
    id: "wa-status-daily",
    channel: "wa_status",
    channelLabel: "Status WhatsApp",
    title: "Status WA Singkat (Bikin Penasaran)",
    buildText: (url) =>
      `Pengen lancar bahasa Inggris, Jepang, Korea, Arab, atau 40+ bahasa asing lainnya tanpa kursus mahal? 🌍✨\n\nAku lagi pakai Superlingo — ada AI Tutor 24 jam yang langsung koreksi kalimat + Video Lessons interaktif!\n\nCoba Free Trial-nya dulu lewat link ini 👇\n${url}`,
  },
  {
    id: "wa-status-career",
    channel: "wa_status",
    channelLabel: "Status WhatsApp",
    title: "Status WA Target Kerja / Kuliah Luar Negeri",
    buildText: (url) =>
      `Skill bahasa asing sekarang jadi pembeda utama buat dapet kerja remote & beasiswa 🚀\n\nDi Superlingo, kamu bisa latihan ngomong langsung bareng AI Tutor + belajar ratusan video lesson per level.\n\nCobain sekarang mumpung ada akses Trial:\n${url}`,
  },
  {
    id: "broadcast-wa-telegram",
    channel: "broadcast",
    channelLabel: "Broadcast WA / Telegram",
    title: "Pesan Broadcast Grup / Japri Kenalan",
    buildText: (url) =>
      `Halo! Lagi cari aplikasi belajar bahasa asing yang praktis dan nggak bikin bosan? 😊\n\nKenalin, *Superlingo* — platform belajar 44 bahasa asing dengan:\n✅ AI Tutor Chat & Voice 24/7\n✅ Video Lessons (Beginner sampai Advanced)\n✅ Superlingo Club untuk latihan bareng member\n✅ Pelafalan audio native yang natural\n\nBisa dicoba gratis dulu lewat link resmi ini ya:\n${url}\n\nKalau cocok, paket Premium-nya juga jauh lebih hemat dari biaya les bulanan!`,
  },
  {
    id: "social-ig-tiktok-fb",
    channel: "social",
    channelLabel: "Caption IG / TikTok / FB",
    title: "Caption Media Sosial Edukatif",
    buildText: (url) =>
      `Belajar bahasa baru 15 menit sehari sekarang jauh lebih mudah! 💡\n\nNggak perlu bingung mulai dari mana. Di Superlingo, kamu bisa pilih lebih dari 40 bahasa (Inggris, Jepang, Korea, Mandarin, Arab, Jerman, dll), lengkap dengan:\n• Panduan huruf & pelafalan natural\n• Video Lessons bertahap\n• Simulasi ngobrol bareng AI Tutor yang sabar koreksi kesalahanmu\n\nYuk langsung coba Free Trial-nya lewat link di bio atau klik:\n${url}\n\n#BelajarBahasa #Superlingo #BahasaInggris #BahasaJepang #BahasaKorea #TipsBelajar`,
  },
];

const PROMO_BANNERS: PromoBannerAsset[] = [
  {
    id: "banner-wa-status-learn",
    title: "Banner Belajar 44 Bahasa",
    formatLabel: "Status WA / IG Story · 9:16",
    aspectClass: "aspect-[9/16]",
    imageUrl: waStatusLearnImg,
    canvasWidth: 1080,
    canvasHeight: 1920,
    badgeText: "SUPERLINGO · 44 BAHASA",
    headline: "Belajar Bahasa Jadi Seru & Interaktif",
    subheadline: "AI Tutor 24/7 + Video Lessons + Audio Pelafalan Native",
    ctaLabel: "Coba Free Trial Sekarang",
    filePrefix: "superlingo-status-wa-belajar",
  },
  {
    id: "banner-wa-status-career",
    title: "Banner Karier & Global Skill",
    formatLabel: "Status WA / Reels · 9:16",
    aspectClass: "aspect-[9/16]",
    imageUrl: waStatusCareerImg,
    canvasWidth: 1080,
    canvasHeight: 1920,
    badgeText: "UPGRADE SKILL BAHASA",
    headline: "Siap Kerja & Kuliah ke Luar Negeri",
    subheadline: "Latihan percakapan real-time kapan saja lewat HP",
    ctaLabel: "Mulai Gratis Hari Ini",
    filePrefix: "superlingo-status-wa-karier",
  },
  {
    id: "banner-feed-square",
    title: "Banner Fitur Aplikasi Superlingo",
    formatLabel: "Feed IG / Broadcast WA · 1:1",
    aspectClass: "aspect-square",
    imageUrl: feedSquareAppImg,
    canvasWidth: 1080,
    canvasHeight: 1080,
    badgeText: "AI TUTOR + VIDEO LESSONS",
    headline: "1 Aplikasi untuk 44 Bahasa Dunia",
    subheadline: "Dari Beginner hingga Advanced, praktis & ringan",
    ctaLabel: "Daftar & Coba Gratis",
    filePrefix: "superlingo-feed-fitur",
  },
  {
    id: "banner-post-club",
    title: "Banner Komunitas Superlingo Club",
    formatLabel: "Post Medsos / Broadcast · 4:5",
    aspectClass: "aspect-[4/5]",
    imageUrl: postPortraitClubImg,
    canvasWidth: 1080,
    canvasHeight: 1350,
    badgeText: "SUPERLINGO CLUB",
    headline: "Latihan Bahasa Bareng Komunitas Aktif",
    subheadline: "Koreksi kalimat otomatis + grup & private practice",
    ctaLabel: "Gabung Superlingo Sekarang",
    filePrefix: "superlingo-post-club",
  },
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

async function generateBannerPngBlob(params: {
  banner: PromoBannerAsset;
  includePartnerLink: boolean;
  shareUrl: string;
}): Promise<Blob> {
  const { banner, includePartnerLink, shareUrl } = params;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Gagal memuat gambar banner."));
    el.src = banner.imageUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = banner.canvasWidth;
  canvas.height = banner.canvasHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas tidak didukung pada browser ini.");
  }

  const w = banner.canvasWidth;
  const h = banner.canvasHeight;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = w / h;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  // Subtle top scrim & stronger bottom editorial gradient for crisp legible copy
  const topGrad = ctx.createLinearGradient(0, 0, 0, Math.round(h * 0.25));
  topGrad.addColorStop(0, "rgba(15, 23, 42, 0.55)");
  topGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, Math.round(h * 0.25));

  const bottomGradStart = Math.round(h * 0.42);
  const bottomGrad = ctx.createLinearGradient(0, bottomGradStart, 0, h);
  bottomGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
  bottomGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.78)");
  bottomGrad.addColorStop(1, "rgba(15, 23, 42, 0.94)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, bottomGradStart, w, h - bottomGradStart);

  const padX = 64;
  const maxTextWidth = w - padX * 2;
  const isVertical = h > w * 1.4;
  const headlineFontSize = isVertical ? 60 : 50;
  const subFontSize = isVertical ? 34 : 28;

  // Top badge
  ctx.font = "800 26px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  const badgeText = banner.badgeText;
  const badgeW = Math.min(maxTextWidth, ctx.measureText(badgeText).width + 44);
  ctx.fillStyle = "rgba(14, 165, 233, 0.92)";
  drawRoundedRectPath(ctx, padX, 54, badgeW, 56, 28);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, padX + 22, 82);

  // Bottom stack measured upward
  let cursorY = h - 64;

  if (includePartnerLink && shareUrl) {
    const displayLink = shareUrl.replace(/^https?:\/\//i, "");
    ctx.font = "700 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    const linkLines = wrapCanvasLines(ctx, displayLink, maxTextWidth - 40);
    const boxH = 32 + linkLines.length * 32;
    cursorY -= boxH;
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    drawRoundedRectPath(ctx, padX, cursorY, maxTextWidth, boxH, 20);
    ctx.fill();
    ctx.fillStyle = "#0284C7";
    ctx.textBaseline = "top";
    linkLines.forEach((line, idx) => {
      ctx.fillText(line, padX + 20, cursorY + 16 + idx * 32);
    });
    cursorY -= 24;
  }

  // CTA Pill
  ctx.font = "800 28px 'Plus Jakarta Sans', Inter, system-ui, sans-serif";
  const ctaW = Math.min(maxTextWidth, ctx.measureText(banner.ctaLabel).width + 56);
  cursorY -= 66;
  ctx.fillStyle = "#10B981";
  drawRoundedRectPath(ctx, padX, cursorY, ctaW, 66, 20);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(banner.ctaLabel, padX + 28, cursorY + 33);
  cursorY -= 26;

  // Subheadline
  ctx.font = `600 ${subFontSize}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
  const subLines = wrapCanvasLines(ctx, banner.subheadline, maxTextWidth);
  const subLineHeight = Math.round(subFontSize * 1.32);
  cursorY -= subLines.length * subLineHeight;
  ctx.fillStyle = "rgba(226, 232, 240, 0.95)";
  ctx.textBaseline = "top";
  subLines.forEach((line, idx) => {
    ctx.fillText(line, padX, cursorY + idx * subLineHeight);
  });
  cursorY -= 20;

  // Headline
  ctx.font = `800 ${headlineFontSize}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
  const headlineLines = wrapCanvasLines(ctx, banner.headline, maxTextWidth);
  const headLineHeight = Math.round(headlineFontSize * 1.15);
  cursorY -= headlineLines.length * headLineHeight;
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "top";
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, padX, cursorY + idx * headLineHeight);
  });

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal mengekspor banner PNG."));
      },
      "image/png",
      0.95
    );
  });
}

export function AffiliateMarketingToolSection({
  partnerCode,
  shareUrl,
}: AffiliateMarketingToolSectionProps) {
  const [channelFilter, setChannelFilter] = useState<CopyChannelFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [includeLinkOnBanner, setIncludeLinkOnBanner] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [previewBanner, setPreviewBanner] = useState<PromoBannerAsset | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const filteredTemplates = useMemo(
    () =>
      channelFilter === "all"
        ? COPY_TEMPLATES
        : COPY_TEMPLATES.filter((t) => t.channel === channelFilter),
    [channelFilter]
  );

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopiedId(id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 2200);
      } catch {
        // ignore clipboard unavailability
      }
    }
  };

  const triggerDownloadUrl = (href: string, filename: string) => {
    const link = document.createElement("a");
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadBanner = async (banner: PromoBannerAsset) => {
    setDownloadError(null);
    setDownloadingId(banner.id);
    const safeCode = partnerCode || "mitra";
    const filename = `${banner.filePrefix}-${safeCode}.png`;

    try {
      const blob = await generateBannerPngBlob({
        banner,
        includePartnerLink: includeLinkOnBanner,
        shareUrl,
      });
      const blobUrl = URL.createObjectURL(blob);
      triggerDownloadUrl(blobUrl, filename);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      setDownloadedId(banner.id);
      window.setTimeout(() => {
        setDownloadedId((prev) => (prev === banner.id ? null : prev));
      }, 2400);
    } catch {
      // Safe fallback to direct image download on constrained browsers
      try {
        triggerDownloadUrl(banner.imageUrl, `${banner.filePrefix}-${safeCode}.jpg`);
        setDownloadedId(banner.id);
        window.setTimeout(() => {
          setDownloadedId((prev) => (prev === banner.id ? null : prev));
        }, 2400);
      } catch {
        setDownloadError("Gagal mengunduh banner. Silakan tekan & tahan gambar untuk menyimpan.");
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Copywriting Siap Pakai */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700">
              <MessageSquareShare className="w-4 h-4 shrink-0" />
              <span>Copywriting Promosi Siap Pakai</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Template Teks Status WA, Broadcast &amp; Medsos
            </h2>
            <p className="text-xs text-slate-500">
              Semua teks sudah otomatis menyertakan link afiliasi aktif Anda (
              <span className="font-mono font-semibold text-sky-700">{shareUrl}</span>).
            </p>
          </div>
        </div>

        {/* Channel Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl self-start w-fit">
          {(
            [
              { id: "all", label: "Semua Template" },
              { id: "wa_status", label: "Status WA" },
              { id: "broadcast", label: "Broadcast WA/TG" },
              { id: "social", label: "Caption Medsos" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChannelFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                channelFilter === tab.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredTemplates.map((tpl) => {
            const fullText = tpl.buildText(shareUrl);
            const isCopied = copiedId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-700">
                        {tpl.channelLabel}
                      </p>
                      <h3 className="text-sm font-extrabold text-slate-900">{tpl.title}</h3>
                    </div>
                  </div>
                  <pre className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {fullText}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyText(tpl.id, fullText)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    isCopied
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Teks Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>Salin Teks</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Banner Promosi Siap Unduh */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>Banner Promosi Resmi Superlingo</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Koleksi Banner Status WA, Broadcast &amp; Post Medsos
            </h2>
            <p className="text-xs text-slate-500">
              Unduh gambar beresolusi tinggi dengan teks promosi rapi siap upload ke Status WhatsApp, Instagram, Facebook, atau grup broadcast.
            </p>
          </div>

          <label className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={includeLinkOnBanner}
              onChange={(e) => setIncludeLinkOnBanner(e.target.checked)}
              className="w-4 h-4 rounded accent-sky-600 cursor-pointer"
            />
            <span>Tempel link afiliasi saya di banner</span>
          </label>
        </div>

        {downloadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {downloadError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PROMO_BANNERS.map((banner) => {
            const isDownloading = downloadingId === banner.id;
            const isDownloaded = downloadedId === banner.id;
            return (
              <article
                key={banner.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-slate-900 group">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20"
                    />
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span className="px-2 py-1 rounded-md bg-sky-500/95 text-[10px] font-extrabold text-white tracking-wide">
                        {banner.badgeText}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewBanner(banner)}
                        aria-label={`Perbesar ${banner.title}`}
                        className="w-8 h-8 rounded-lg bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 space-y-1.5 text-white">
                      <p className="text-xs font-extrabold leading-snug line-clamp-2">
                        {banner.headline}
                      </p>
                      <p className="text-[10px] text-slate-200 line-clamp-2">
                        {banner.subheadline}
                      </p>
                      {includeLinkOnBanner && (
                        <div className="rounded-md bg-white/95 px-2 py-1 text-[9px] font-mono font-bold text-sky-700 truncate">
                          {shareUrl.replace(/^https?:\/\//i, "")}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-sky-700">{banner.formatLabel}</p>
                    <h3 className="text-sm font-extrabold text-slate-900">{banner.title}</h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadBanner(banner)}
                  disabled={isDownloading}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 ${
                    isDownloaded
                      ? "bg-emerald-600 text-white"
                      : "bg-sky-500 hover:bg-sky-600 text-white"
                  }`}
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Menyiapkan PNG...</span>
                    </>
                  ) : isDownloaded ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Banner Terunduh</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Unduh / Simpan Banner</span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 px-4 py-3 text-xs text-sky-900 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="font-extrabold">Tips Closing Cepat:</strong> Upload banner{" "}
            <span className="font-semibold">Status WA 9:16</span> bersamaan dengan salah satu teks Status WA di atas, lalu tempel link{" "}
            <span className="font-mono font-bold">{shareUrl}</span> sebagai keterangan atau balasan chat calon pendaftar.
          </p>
        </div>
      </section>

      {/* Fullscreen Preview Modal */}
      {previewBanner && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-banner-title"
          onClick={() => setPreviewBanner(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-sky-700">{previewBanner.formatLabel}</p>
                <h3
                  id="preview-banner-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  {previewBanner.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBanner(null)}
                aria-label="Tutup pratinjau banner"
                className="w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`relative w-full ${previewBanner.aspectClass} max-h-[58vh] mx-auto rounded-2xl overflow-hidden bg-slate-900`}
            >
              <img
                src={previewBanner.imageUrl}
                alt={previewBanner.title}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20"
              />
              <div className="absolute top-3.5 left-3.5">
                <span className="px-2.5 py-1 rounded-full bg-sky-500 text-[11px] font-extrabold text-white">
                  {previewBanner.badgeText}
                </span>
              </div>
              <div className="absolute bottom-3.5 left-3.5 right-3.5 space-y-2 text-white">
                <p className="text-base sm:text-lg font-extrabold leading-tight">
                  {previewBanner.headline}
                </p>
                <p className="text-xs text-slate-200">{previewBanner.subheadline}</p>
                <span className="inline-block px-3 py-1.5 rounded-lg bg-emerald-500 text-xs font-extrabold text-white">
                  {previewBanner.ctaLabel}
                </span>
                {includeLinkOnBanner && (
                  <div className="rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-mono font-bold text-sky-700 break-all">
                    {shareUrl.replace(/^https?:\/\//i, "")}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleDownloadBanner(previewBanner)}
              disabled={downloadingId === previewBanner.id}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {downloadingId === previewBanner.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {downloadingId === previewBanner.id
                  ? "Menyiapkan Gambar..."
                  : "Unduh Banner PNG"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
