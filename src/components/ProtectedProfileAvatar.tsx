import { useEffect, useRef, useState } from "react";
import { Eye, Lock, ShieldAlert, X } from "lucide-react";

function isSafeAvatarDataUrl(raw?: string | null): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  return (
    trimmed.length > 20 &&
    trimmed.length <= 80_000 &&
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  );
}

function getInitials(name: string): string {
  const parts = (name || "M").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isScreenshotShortcut(e: KeyboardEvent): boolean {
  const key = (e.key || "").toLowerCase();
  if (key === "printscreen" || e.code === "PrintScreen") return true;
  // macOS Cmd+Shift+3 / 4 / 5 / 6
  if (e.metaKey && e.shiftKey && ["3", "4", "5", "6"].includes(key)) return true;
  // Windows / browser capture / print / save / devtools
  if ((e.ctrlKey || e.metaKey) && ["p", "s"].includes(key)) return true;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ["s", "i", "j", "c"].includes(key)) return true;
  if (e.key === "F12") return true;
  return false;
}

export interface ProtectedProfileAvatarProps {
  photoDataUrl?: string | null;
  displayName: string;
  sizePx?: number;
  roundedClassName?: string;
  fallbackClassName?: string;
  textSizeClassName?: string;
  isOnline?: boolean;
  showOnlineDot?: boolean;
  onlineDotClassName?: string;
  onClick?: () => void;
  title?: string;
  className?: string;
}

/**
 * Renders a user's profile photo onto a protected <canvas> (never a raw <img>)
 * with context-menu, drag, long-press save, print, and focus-loss privacy shielding.
 */
export function ProtectedProfileAvatar({
  photoDataUrl,
  displayName,
  sizePx = 40,
  roundedClassName = "rounded-xl",
  fallbackClassName = "bg-sky-500 text-white",
  textSizeClassName = "text-xs",
  isOnline = false,
  showOnlineDot = false,
  onlineDotClassName = "w-2.5 h-2.5 -bottom-0.5 -right-0.5 border-2 border-white",
  onClick,
  title,
  className = "",
}: ProtectedProfileAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [privacyShielded, setPrivacyShielded] = useState(false);
  const hasValidPhoto = isSafeAvatarDataUrl(photoDataUrl);

  useEffect(() => {
    if (!hasValidPhoto) return;

    const triggerTemporaryShield = () => {
      setPrivacyShielded(true);
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible") {
        setPrivacyShielded(true);
      } else {
        setPrivacyShielded(false);
      }
    };
    const onFocus = () => setPrivacyShielded(false);
    const onBlur = () => setPrivacyShielded(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        setPrivacyShielded(true);
        window.setTimeout(() => setPrivacyShielded(false), 3000);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.key || "").toLowerCase() === "printscreen" || e.code === "PrintScreen") {
        setPrivacyShielded(true);
        window.setTimeout(() => setPrivacyShielded(false), 3000);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("beforeprint", triggerTemporaryShield);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("beforeprint", triggerTemporaryShield);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [hasValidPhoto]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = sizePx * dpr;
    canvas.height = sizePx * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!hasValidPhoto || privacyShielded) {
      ctx.clearRect(0, 0, sizePx, sizePx);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, sizePx, sizePx);
      ctx.drawImage(img, 0, 0, sizePx, sizePx);
    };
    img.src = photoDataUrl;
    return () => {
      cancelled = true;
    };
  }, [hasValidPhoto, photoDataUrl, privacyShielded, sizePx]);

  const sharedBoxStyle = { width: `${sizePx}px`, height: `${sizePx}px` };

  const innerContent = (
    <div
      style={sharedBoxStyle}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`superlingo-no-capture relative inline-flex items-center justify-center shrink-0 select-none ${roundedClassName} ${
        hasValidPhoto ? "bg-slate-200" : fallbackClassName
      } ${className}`}
    >
      {hasValidPhoto ? (
        <div
          className={`w-full h-full overflow-hidden relative ${roundedClassName}`}
          onTouchStart={(e) => {
            if (e.touches.length >= 3) {
              setPrivacyShielded(true);
              window.setTimeout(() => setPrivacyShielded(false), 3000);
            }
          }}
        >
          <canvas
            ref={canvasRef}
            aria-label={`Foto profil ${displayName}`}
            className="w-full h-full block pointer-events-none select-none"
          />
          {/* Protective transparent shield over canvas to block long-press image extraction */}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-transparent"
            onContextMenu={(e) => e.preventDefault()}
          />
          {privacyShielded && (
            <span className="absolute inset-0 bg-slate-900/95 flex items-center justify-center text-white">
              <Lock className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      ) : (
        <span
          className={`font-display font-extrabold leading-none select-none ${textSizeClassName}`}
        >
          {getInitials(displayName)}
        </span>
      )}

      {showOnlineDot && isOnline && (
        <span
          aria-label="Online"
          className={`absolute rounded-full bg-emerald-500 ${onlineDotClassName}`}
        />
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onContextMenu={(e) => e.preventDefault()}
        title={title || `Lihat foto profil ${displayName} (Hanya lihat)`}
        className="superlingo-no-capture relative inline-flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-2xl"
      >
        {innerContent}
      </button>
    );
  }

  return innerContent;
}

export interface ProtectedAvatarViewerModalProps {
  isOpen: boolean;
  photoDataUrl?: string | null;
  displayName: string;
  viewerLabel?: string;
  isOnline?: boolean;
  subtitle?: string;
  onClose: () => void;
}

/**
 * Full-screen/modal View-Only profile photo viewer with active anti-screenshot protections:
 * - Canvas-only rendering with embedded viewer watermark (no downloadable <img>)
 * - Blocks right-click, drag, long-press callout, print/save/screenshot shortcuts
 * - Blanks canvas immediately on window blur, tab switch, print, or 3-finger screenshot gesture
 */
export function ProtectedAvatarViewerModal({
  isOpen,
  photoDataUrl,
  displayName,
  viewerLabel,
  isOnline = false,
  subtitle,
  onClose,
}: ProtectedAvatarViewerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shieldReason, setShieldReason] = useState<string | null>(null);
  const hasValidPhoto = isSafeAvatarDataUrl(photoDataUrl);

  useEffect(() => {
    if (!isOpen) {
      setShieldReason(null);
      return;
    }

    let timeoutId: number | null = null;
    const activateShield = (reason: string, autoClearMs?: number) => {
      setShieldReason(reason);
      if (timeoutId) window.clearTimeout(timeoutId);
      if (autoClearMs) {
        timeoutId = window.setTimeout(() => {
          setShieldReason(null);
        }, autoClearMs);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") {
        activateShield("Foto disembunyikan saat layar tidak aktif.");
      } else {
        setShieldReason(null);
      }
    };
    const handleBlur = () => {
      activateShield("Perlindungan privasi aktif saat jendela kehilangan fokus.");
    };
    const handleFocus = () => {
      setShieldReason(null);
    };
    const handleBeforePrint = () => {
      activateShield("Mencetak atau menyimpan foto profil dinonaktifkan.", 3500);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        try {
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(
              "Superlingo Privacy: Foto profil dilindungi dan tidak dapat di-screenshot."
            );
          }
        } catch {
          // ignore clipboard permission denial
        }
        activateShield(
          "Tangkapan layar & penyalinan dinonaktifkan demi privasi member.",
          4000
        );
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if ((e.key || "").toLowerCase() === "printscreen" || e.code === "PrintScreen") {
        try {
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(
              "Superlingo Privacy: Foto profil dilindungi dan tidak dapat di-screenshot."
            );
          }
        } catch {
          // ignore
        }
        activateShield(
          "Tangkapan layar dinonaktifkan demi privasi member.",
          4000
        );
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("pagehide", handleBlur);
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pagehide", handleBlur);
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 280;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!hasValidPhoto || shieldReason) {
      ctx.clearRect(0, 0, size, size);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);

      // Subtle anti-screenshot deterrent watermark baked directly into canvas pixels
      const watermarkText = `VIEW ONLY · ${(viewerLabel || "SUPERLINGO").slice(0, 22).toUpperCase()}`;
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
      ctx.lineWidth = 2;
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.translate(size / 2, size / 2);
      ctx.rotate(-Math.PI / 6);
      for (let y = -120; y <= 120; y += 54) {
        ctx.strokeText(watermarkText, -130, y);
        ctx.fillText(watermarkText, -130, y);
      }
      ctx.restore();
    };
    img.src = photoDataUrl;

    return () => {
      cancelled = true;
    };
  }, [hasValidPhoto, isOpen, photoDataUrl, shieldReason, viewerLabel]);

  if (!isOpen) return null;

  return (
    <div
      className="superlingo-no-capture fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          if (e.touches.length >= 2) {
            setShieldReason("Gestur multi-sentuh / tangkapan layar diblokir demi privasi.");
            window.setTimeout(() => setShieldReason(null), 3500);
          }
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 truncate">
                {displayName}
              </h2>
              {isOnline && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Online</span>
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tampilan foto profil"
            className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Privacy Notice Banner */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-emerald-900">
          <Eye className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Hanya Bisa Dilihat · Perlindungan Anti-Screenshot Aktif</span>
        </div>

        {/* Protected Canvas Stage */}
        <div
          className="relative mx-auto w-[280px] h-[280px] rounded-3xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          {hasValidPhoto ? (
            <>
              <canvas
                ref={canvasRef}
                aria-label={`Tampilan terlindungi foto profil ${displayName}`}
                className="w-full h-full block pointer-events-none select-none"
              />
              {/* Invisible guard layer prevents mobile long-press save or drag */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-transparent"
                onContextMenu={(e) => e.preventDefault()}
              />
            </>
          ) : (
            <div className="w-full h-full bg-sky-500 text-white flex flex-col items-center justify-center gap-2">
              <span className="font-display font-extrabold text-5xl">
                {getInitials(displayName)}
              </span>
              <span className="text-xs font-semibold text-sky-100">
                Belum mengunggah foto profil
              </span>
            </div>
          )}

          {shieldReason && (
            <div className="absolute inset-0 bg-slate-950/95 text-white p-5 flex flex-col items-center justify-center text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <p className="text-xs font-extrabold leading-relaxed">
                {shieldReason}
              </p>
              <button
                type="button"
                onClick={() => setShieldReason(null)}
                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
              >
                Lanjutkan Lihat
              </button>
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-500 text-center leading-relaxed">
          Foto profil member dilindungi watermark, tidak dapat diunduh, dicetak, maupun di-screenshot demi keamanan privasi.
        </p>
      </div>
    </div>
  );
}
