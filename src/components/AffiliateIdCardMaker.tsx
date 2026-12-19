import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  Check,
  CreditCard,
  Download,
  ImagePlus,
  Loader2,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { fetchOwnProfilePhotoFromBackend } from "../services/userAccountService";
import {
  buildCode39Bars,
  compressAndFitIdCardPhoto,
  generateVerificationQrDataUrl,
  loadTemplateHeaderLogos,
  renderIdCardPngDataUrl,
  type IdCardOrientation,
  type IdCardPhotoFocal,
} from "../utils/idCardGraphics";

interface AffiliateIdCardMakerProps {
  uid: string;
  partnerCode: string;
  partnerName?: string | null;
  email?: string | null;
  partnerSequence?: number | null;
  partnerMemberNumber?: string | null;
  partnerLayer?: 1 | 2 | 3 | null;
  referredByCode?: string | null;
  rootLeaderCode?: string | null;
  partnerRegisteredAtMs?: number | null;
  profilePhotoDataUrl?: string | null;
}

const ID_CARD_PHOTO_STORAGE_PREFIX = "superlingo_idcard_photo_v1_";
const ID_CARD_FOCAL_STORAGE_PREFIX = "superlingo_idcard_focal_v1_";

function toIsoDateInputValue(dateMs: number): string {
  const d = new Date(dateMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateInputToDdMmYyyy(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return "31/12/2027";
  const [y, m, d] = parts;
  if (!y || !m || !d) return "31/12/2027";
  return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
}

function computeDefaultValidUntilIso(registeredAtMs?: number | null): string {
  const baseMs =
    typeof registeredAtMs === "number" && Number.isFinite(registeredAtMs) && registeredAtMs > 0
      ? registeredAtMs
      : Date.now();
  const dt = new Date(baseMs);
  dt.setFullYear(dt.getFullYear() + 1);
  return toIsoDateInputValue(dt.getTime());
}

interface IdCardPreviewSheetProps {
  fullName: string;
  memberNumber: string;
  validUntilLabel: string;
  qrDataUrl: string;
  barcodeValue: string;
  photoDataUrl: string;
  photoFocal: IdCardPhotoFocal;
  orientation: IdCardOrientation;
  indoDigitalLogoUrl: string | null;
  superlingoLogoUrl: string | null;
  isPrintMode?: boolean;
}

function IdCardVisualSheet({
  fullName,
  memberNumber,
  validUntilLabel,
  qrDataUrl,
  barcodeValue,
  photoDataUrl,
  photoFocal,
  orientation,
  indoDigitalLogoUrl,
  superlingoLogoUrl,
  isPrintMode = false,
}: IdCardPreviewSheetProps) {
  const isLandscape = orientation === "landscape";
  const code39 = useMemo(() => buildCode39Bars(barcodeValue), [barcodeValue]);
  const objectPosClass =
    photoFocal === "top"
      ? "object-top"
      : photoFocal === "bottom"
        ? "object-bottom"
        : "object-center";

  const sizeStyle = isPrintMode
    ? isLandscape
      ? { width: "85.6mm", height: "54mm" }
      : { width: "54mm", height: "86mm" }
    : undefined;

  return (
    <div
      style={sizeStyle}
      className={`relative overflow-hidden bg-white border border-slate-300 select-none flex flex-col justify-between ${
        isPrintMode
          ? "rounded-[2.5mm]"
          : isLandscape
            ? "w-full max-w-[540px] aspect-[85.6/54] rounded-2xl shadow-lg"
            : "w-full max-w-[356px] aspect-[54/86] rounded-2xl shadow-lg"
      }`}
    >
      {/* Top White Header Band: Indo Digital | Superlingo */}
      <div
        className={`bg-white shrink-0 grid grid-cols-[1fr_auto_1fr] items-center px-[4%] ${
          isLandscape ? "h-[17%]" : "h-[13.5%]"
        }`}
      >
        <div className="flex items-center justify-center h-full py-[6%] pr-[4%] overflow-hidden">
          {indoDigitalLogoUrl ? (
            <img
              src={indoDigitalLogoUrl}
              alt="Indo Digital"
              className="max-h-full max-w-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="text-center leading-tight">
              <p className="font-display font-black text-[#0f3a68] text-[clamp(10px,2.7cqw,16px)] tracking-tight">
                INDO DIGITAL
              </p>
              <p className="font-semibold text-slate-600 text-[clamp(6px,1.2cqw,8px)] tracking-wide">
                INOVASI DIGITAL INDONESIA
              </p>
            </div>
          )}
        </div>

        <div className="w-px h-[62%] bg-slate-300" aria-hidden="true" />

        <div className="flex items-center justify-center h-full py-[6%] pl-[4%] overflow-hidden">
          {superlingoLogoUrl ? (
            <img
              src={superlingoLogoUrl}
              alt="Superlingo AI Language Tutor"
              className="max-h-full max-w-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="flex items-center gap-1.5">
              <img
                src="/superlingo-logo.png"
                alt="Superlingo"
                className="w-6 h-6 object-contain"
                draggable={false}
              />
              <div className="leading-tight text-left">
                <p className="font-display font-extrabold text-[#0b2d4d] text-[12px]">
                  Superlingo
                </p>
                <p className="text-[8px] font-semibold text-sky-700">
                  AI Language Tutor
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Orange & Cyan Accent Bar */}
      <div className="h-[3px] shrink-0 flex">
        <div className="w-[70%] bg-[#f97316]" />
        <div className="w-[30%] bg-[#0ea5e9]" />
      </div>

      {/* Card Body */}
      {!isLandscape ? (
        /* ================= PORTRAIT 54mm x 86mm ================= */
        <div className="relative flex-1 flex flex-col justify-between bg-white overflow-hidden">
          {/* Dark Navy Constellation Top Banner */}
          <div
            className="relative h-[45%] shrink-0 px-[6%] pt-[4.5%] flex flex-col items-center text-center overflow-hidden"
            style={{
              background:
                "linear-gradient(150deg, #0a2a4a 0%, #113d66 56%, #0b2e52 100%)",
            }}
          >
            {/* Subtle constellation SVG lines */}
            <svg
              viewBox="0 0 400 260"
              className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <g stroke="#7dd3fc" strokeWidth="1.2" fill="none">
                <line x1="20" y1="60" x2="64" y2="105" />
                <line x1="64" y1="105" x2="34" y2="160" />
                <line x1="64" y1="105" x2="96" y2="130" />
                <line x1="20" y1="60" x2="98" y2="75" />
                <line x1="312" y1="68" x2="352" y2="105" />
                <line x1="352" y1="105" x2="380" y2="72" />
                <line x1="352" y1="105" x2="334" y2="154" />
                <line x1="334" y1="154" x2="372" y2="170" />
              </g>
              <g fill="#bae6fd">
                <circle cx="20" cy="60" r="2.5" />
                <circle cx="64" cy="105" r="2.5" />
                <circle cx="34" cy="160" r="2.5" />
                <circle cx="96" cy="130" r="2.5" />
                <circle cx="98" cy="75" r="2.5" />
                <circle cx="312" cy="68" r="2.5" />
                <circle cx="352" cy="105" r="2.5" />
                <circle cx="380" cy="72" r="2.5" />
                <circle cx="334" cy="154" r="2.5" />
                <circle cx="372" cy="170" r="2.5" />
              </g>
            </svg>

            {/* Tech Wave Separator */}
            <svg
              viewBox="0 0 1000 300"
              className="absolute bottom-0 left-0 right-0 w-full h-[54%] pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="0,215 220,215 340,95 650,95 770,15 1000,15 1000,300 0,300"
                fill="#0284c7"
              />
              <polygon
                points="160,256 230,256 350,132 640,132 760,46 1000,46 1000,300 0,300"
                fill="#f97316"
              />
              <polygon
                points="0,264 240,264 360,140 640,140 760,54 1000,54 1000,300 0,300"
                fill="#ffffff"
              />
            </svg>

            <h2
              className={`relative z-10 font-display font-black text-white tracking-tight leading-none ${
                isPrintMode ? "text-[13.5pt]" : "text-[21px] sm:text-[23px]"
              }`}
            >
              SUPERLINGO CREW
            </h2>
            <p
              className={`relative z-10 font-display font-bold text-[#bae6fd] tracking-[0.14em] mt-0.5 leading-none ${
                isPrintMode ? "text-[7.5pt]" : "text-[11px] sm:text-[12px]"
              }`}
            >
              MITRA RESMI
            </p>
          </div>

          {/* Centered Overlapping Photo Frame */}
          <div
            className="absolute left-1/2 -translate-x-1/2 z-20"
            style={{ top: "17%", width: "41%", height: "35.5%" }}
          >
            <div className="w-full h-full rounded-[14px] border-[1.8px] border-[#0ea5e9] bg-white p-[5%] shadow-md">
              <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#e6eef6] flex items-center justify-center">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt={fullName}
                    className={`w-full h-full object-cover ${objectPosClass}`}
                    draggable={false}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center px-1 text-center">
                    <User className="w-[46%] h-[46%] text-[#9eb1c4]" strokeWidth={1.6} />
                    <span
                      className={`mt-1 font-bold text-slate-900 tracking-tight ${
                        isPrintMode ? "text-[5pt]" : "text-[8px] sm:text-[9px]"
                      }`}
                    >
                      [ PASFOTO / PHOTO ]
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Lower White Data Section */}
          <div className="relative z-10 flex-1 flex flex-col justify-between pt-[10%] px-[9%] pb-[2.5%]">
            <div className="space-y-[4.5%]">
              {/* NAMA */}
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-display font-black text-slate-900 shrink-0 ${
                      isPrintMode ? "text-[7.5pt]" : "text-[11px] sm:text-[12px]"
                    }`}
                  >
                    NAMA:
                  </span>
                  <div className="flex-1 min-w-0 border-b-[1.5px] border-slate-900 pb-[1px]">
                    <p
                      className={`font-extrabold text-[#0b2d4d] truncate leading-tight ${
                        isPrintMode ? "text-[7.5pt]" : "text-[11px] sm:text-[12.5px]"
                      }`}
                      title={fullName}
                    >
                      {fullName || "Mitra Superlingo"}
                    </p>
                  </div>
                </div>
                <p
                  className={`text-center text-slate-700 font-semibold mt-[1.5px] pl-10 ${
                    isPrintMode ? "text-[4.8pt]" : "text-[7.5px] sm:text-[8.5px]"
                  }`}
                >
                  (Sesuai Pendaftaran Mitra / Full Name)
                </p>
              </div>

              {/* NIK / NO. MITRA */}
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-display font-black text-slate-900 shrink-0 ${
                    isPrintMode ? "text-[7.2pt]" : "text-[10.5px] sm:text-[11.5px]"
                  }`}
                >
                  NIK / NO. MITRA:
                </span>
                <div className="flex-1 min-w-0 border-b-[1.5px] border-slate-900 pb-[1px]">
                  <p
                    className={`font-bold text-slate-900 tabular-nums truncate leading-tight ${
                      isPrintMode ? "text-[5.8pt]" : "text-[8.5px] sm:text-[9.5px]"
                    }`}
                    title={memberNumber}
                  >
                    {memberNumber}
                  </p>
                </div>
              </div>

              {/* Badge: MITRA RESMI • SUPERLINGO CREW / INDODIGITAL x SUPERLINGO */}
              <div className="mx-auto w-[92%] rounded-xl border-[1.5px] border-[#1e3a5f] bg-[#f0f7ff] px-2 py-[3.2%] text-center">
                <p
                  className={`font-display font-black text-slate-900 leading-tight ${
                    isPrintMode ? "text-[6.8pt]" : "text-[10px] sm:text-[11px]"
                  }`}
                >
                  MITRA RESMI • SUPERLINGO CREW
                </p>
                <p
                  className={`font-bold text-[#1e3a5f] leading-tight mt-[1.5px] ${
                    isPrintMode ? "text-[5.2pt]" : "text-[8px] sm:text-[9px]"
                  }`}
                >
                  INDODIGITAL x SUPERLINGO
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Bar: Valid Until + Footer + Overlay QR & Barcode */}
          <div className="relative shrink-0">
            <div
              className={`bg-[#dff1ff] text-center font-bold text-slate-900 tabular-nums py-[1.4%] px-[22%] ${
                isPrintMode ? "text-[4.6pt]" : "text-[7px] sm:text-[8px]"
              }`}
            >
              BERLAKU HINGGA / VALID UNTIL: {validUntilLabel}
            </div>
            <div
              className={`relative bg-[#0b2d4d] text-center font-display font-extrabold text-white tracking-wider py-[2.4%] px-[22%] ${
                isPrintMode ? "text-[4.8pt]" : "text-[7.5px] sm:text-[8.5px]"
              }`}
            >
              DASHBOARD MITRA - ID CARD MAKER
            </div>

            {/* Bottom-Left QR Verification Box */}
            <div
              className="absolute left-[3.5%] bottom-[16%] z-20 rounded-lg border-[1.5px] border-[#1e3a5f] bg-white p-[1.2%] flex flex-col items-center justify-between shadow-sm"
              style={{ width: "18.5%", aspectRatio: "1 / 1" }}
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code Verifikasi Mitra"
                  className="w-[82%] h-[78%] object-contain"
                  draggable={false}
                />
              ) : (
                <div className="w-[82%] h-[78%] bg-slate-100" />
              )}
              <span
                className={`font-extrabold text-slate-900 leading-none tracking-tight ${
                  isPrintMode ? "text-[3.5pt]" : "text-[5.5px] sm:text-[6.2px]"
                }`}
              >
                QR VERIFIKASI
              </span>
            </div>

            {/* Bottom-Right Barcode ID Box */}
            <div
              className="absolute right-[3.5%] bottom-[16%] z-20 rounded-lg border-[1.5px] border-[#1e3a5f] bg-white px-[2%] py-[1.2%] flex flex-col items-center justify-between shadow-sm"
              style={{ width: "22.5%", height: "135%" }}
            >
              <svg
                viewBox={`0 0 ${code39.totalWidth} 36`}
                preserveAspectRatio="none"
                className="w-full h-[68%]"
                aria-label={`Barcode ${code39.sanitizedValue}`}
              >
                {code39.bars.map((bar, idx) => (
                  <rect
                    key={idx}
                    x={bar.x}
                    y={0}
                    width={bar.w}
                    height={36}
                    fill="#0f172a"
                  />
                ))}
              </svg>
              <span
                className={`font-bold text-slate-900 leading-none truncate max-w-full ${
                  isPrintMode ? "text-[3.5pt]" : "text-[5.5px] sm:text-[6.2px]"
                }`}
              >
                [ {code39.sanitizedValue} ]
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* ================= LANDSCAPE 85.6mm x 54mm ================= */
        <div className="relative flex-1 flex flex-col justify-between bg-white overflow-hidden">
          <div className="flex-1 grid grid-cols-[34%_66%] min-h-0">
            {/* Left Navy Column */}
            <div
              className="relative flex flex-col items-center justify-between p-[6%] text-center overflow-hidden"
              style={{
                background:
                  "linear-gradient(155deg, #0a2a4a 0%, #113d66 60%, #0b2e52 100%)",
              }}
            >
              <div>
                <h2
                  className={`font-display font-black text-white leading-none ${
                    isPrintMode ? "text-[9.5pt]" : "text-[14px] sm:text-[16px]"
                  }`}
                >
                  SUPERLINGO CREW
                </h2>
                <p
                  className={`font-display font-bold text-[#bae6fd] tracking-[0.14em] mt-0.5 ${
                    isPrintMode ? "text-[5.5pt]" : "text-[8px] sm:text-[9px]"
                  }`}
                >
                  MITRA RESMI
                </p>
              </div>

              <div className="w-[74%] aspect-[4/5] rounded-xl border-[1.8px] border-[#0ea5e9] bg-white p-[4%] shadow-md">
                <div className="w-full h-full rounded-lg overflow-hidden bg-[#e6eef6] flex items-center justify-center">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt={fullName}
                      className={`w-full h-full object-cover ${objectPosClass}`}
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center px-1">
                      <User className="w-[46%] h-[46%] text-[#9eb1c4]" strokeWidth={1.6} />
                      <span
                        className={`mt-1 font-bold text-slate-900 ${
                          isPrintMode ? "text-[4pt]" : "text-[6.5px] sm:text-[7.5px]"
                        }`}
                      >
                        [ PASFOTO ]
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right White Details Column */}
            <div className="px-[5%] py-[4%] flex flex-col justify-between min-w-0">
              <div className="space-y-[4%]">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-display font-black text-slate-900 shrink-0 ${
                        isPrintMode ? "text-[6.8pt]" : "text-[10px] sm:text-[11px]"
                      }`}
                    >
                      NAMA:
                    </span>
                    <div className="flex-1 min-w-0 border-b-[1.5px] border-slate-900 pb-[1px]">
                      <p
                        className={`font-extrabold text-[#0b2d4d] truncate leading-tight ${
                          isPrintMode ? "text-[7pt]" : "text-[11px] sm:text-[12px]"
                        }`}
                      >
                        {fullName || "Mitra Superlingo"}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-center text-slate-600 font-semibold mt-[1px] pl-8 ${
                      isPrintMode ? "text-[4.5pt]" : "text-[7px] sm:text-[8px]"
                    }`}
                  >
                    (Sesuai Pendaftaran Mitra / Full Name)
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-display font-black text-slate-900 shrink-0 ${
                      isPrintMode ? "text-[6.5pt]" : "text-[9.5px] sm:text-[10.5px]"
                    }`}
                  >
                    NIK / NO. MITRA:
                  </span>
                  <div className="flex-1 min-w-0 border-b-[1.5px] border-slate-900 pb-[1px]">
                    <p
                      className={`font-bold text-slate-900 tabular-nums truncate leading-tight ${
                        isPrintMode ? "text-[5.5pt]" : "text-[8.5px] sm:text-[9.5px]"
                      }`}
                    >
                      {memberNumber}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border-[1.5px] border-[#1e3a5f] bg-[#f0f7ff] px-2 py-[2.5%] text-center">
                  <p
                    className={`font-display font-black text-slate-900 leading-tight ${
                      isPrintMode ? "text-[6.2pt]" : "text-[9.5px] sm:text-[10.5px]"
                    }`}
                  >
                    MITRA RESMI • SUPERLINGO CREW
                  </p>
                  <p
                    className={`font-bold text-[#1e3a5f] leading-tight mt-[1px] ${
                      isPrintMode ? "text-[5pt]" : "text-[7.5px] sm:text-[8.5px]"
                    }`}
                  >
                    INDODIGITAL x SUPERLINGO
                  </p>
                </div>
              </div>

              {/* QR + Barcode Row */}
              <div className="flex items-end justify-between gap-2 pt-1">
                <div className="rounded-md border-[1.3px] border-[#1e3a5f] bg-white p-1 flex flex-col items-center shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Verifikasi"
                      className={isPrintMode ? "w-[11mm] h-[11mm]" : "w-11 h-11 sm:w-12 sm:h-12"}
                      draggable={false}
                    />
                  ) : (
                    <div className={isPrintMode ? "w-[11mm] h-[11mm]" : "w-11 h-11 bg-slate-100"} />
                  )}
                  <span
                    className={`font-extrabold text-slate-900 leading-none mt-0.5 ${
                      isPrintMode ? "text-[3.5pt]" : "text-[6px]"
                    }`}
                  >
                    QR VERIFIKASI
                  </span>
                </div>

                <div className="rounded-md border-[1.3px] border-[#1e3a5f] bg-white px-2 py-1 flex flex-col items-center flex-1 max-w-[54%]">
                  <svg
                    viewBox={`0 0 ${code39.totalWidth} 32`}
                    preserveAspectRatio="none"
                    className={isPrintMode ? "w-full h-[8mm]" : "w-full h-8 sm:h-9"}
                    aria-label={`Barcode ${code39.sanitizedValue}`}
                  >
                    {code39.bars.map((bar, idx) => (
                      <rect
                        key={idx}
                        x={bar.x}
                        y={0}
                        width={bar.w}
                        height={32}
                        fill="#0f172a"
                      />
                    ))}
                  </svg>
                  <span
                    className={`font-bold text-slate-900 leading-none mt-0.5 truncate max-w-full ${
                      isPrintMode ? "text-[3.8pt]" : "text-[6.5px]"
                    }`}
                  >
                    [ {code39.sanitizedValue} ]
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <div
              className={`bg-[#dff1ff] text-center font-bold text-slate-900 tabular-nums py-[1%] ${
                isPrintMode ? "text-[4.6pt]" : "text-[7px] sm:text-[8px]"
              }`}
            >
              BERLAKU HINGGA / VALID UNTIL: {validUntilLabel}
            </div>
            <div
              className={`bg-[#0b2d4d] text-center font-display font-extrabold text-white tracking-wider py-[1.4%] ${
                isPrintMode ? "text-[4.8pt]" : "text-[7.5px] sm:text-[8.5px]"
              }`}
            >
              DASHBOARD MITRA - ID CARD MAKER
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AffiliateIdCardMaker({
  uid,
  partnerCode,
  partnerName,
  email,
  partnerSequence,
  partnerMemberNumber,
  partnerLayer,
  referredByCode,
  rootLeaderCode,
  partnerRegisteredAtMs,
  profilePhotoDataUrl,
}: AffiliateIdCardMakerProps) {
  const defaultAccountName = useMemo(() => {
    const cleanName = (partnerName || "").trim();
    if (cleanName && cleanName.toLowerCase() !== partnerCode.toLowerCase()) {
      return cleanName;
    }
    const emailPrefix = (email || "").split("@")[0]?.trim() || "";
    return cleanName || emailPrefix || "Mitra Superlingo";
  }, [email, partnerCode, partnerName]);

  const [displayNameInput, setDisplayNameInput] = useState(defaultAccountName);
  const [validUntilIso, setValidUntilIso] = useState(() =>
    computeDefaultValidUntilIso(partnerRegisteredAtMs)
  );
  const [orientation, setOrientation] = useState<IdCardOrientation>("portrait");
  const [photoDataUrl, setPhotoDataUrl] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(`${ID_CARD_PHOTO_STORAGE_PREFIX}${uid}`);
      if (saved && saved.startsWith("data:image/")) return saved;
    } catch {
      // ignore storage errors
    }
    return profilePhotoDataUrl || "";
  });
  const [photoFocal, setPhotoFocal] = useState<IdCardPhotoFocal>(() => {
    try {
      const saved = window.localStorage.getItem(`${ID_CARD_FOCAL_STORAGE_PREFIX}${uid}`);
      if (saved === "top" || saved === "bottom" || saved === "center") return saved;
    } catch {
      // ignore
    }
    return "top";
  });

  const [indoDigitalLogoUrl, setIndoDigitalLogoUrl] = useState<string | null>(null);
  const [superlingoLogoUrl, setSuperlingoLogoUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [printPortalActive, setPrintPortalActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync default account name when account loads (without wiping user's manual edit)
  useEffect(() => {
    setDisplayNameInput((prev) =>
      !prev || prev === "Mitra Superlingo" ? defaultAccountName : prev
    );
  }, [defaultAccountName]);

  // Load saved profile photo from backend if partner has no photo yet
  useEffect(() => {
    if (photoDataUrl) return;
    if (profilePhotoDataUrl) {
      setPhotoDataUrl(profilePhotoDataUrl);
      return;
    }
    let active = true;
    void fetchOwnProfilePhotoFromBackend().then((url) => {
      if (active && url) {
        setPhotoDataUrl(url);
      }
    });
    return () => {
      active = false;
    };
  }, [photoDataUrl, profilePhotoDataUrl]);

  // Extract official Indo Digital & Superlingo header logos from template asset
  useEffect(() => {
    let active = true;
    void loadTemplateHeaderLogos().then((logos) => {
      if (!active) return;
      setIndoDigitalLogoUrl(logos.indoDigitalUrl);
      setSuperlingoLogoUrl(logos.superlingoUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const isLayer3Mitra = partnerLayer === 3;

  const resolvedMemberNumber = useMemo(() => {
    if (isLayer3Mitra) {
      return referredByCode
        ? `Mitra · Ref: ${referredByCode.toUpperCase()}`
        : `Mitra · ${(partnerCode || "SUPERLINGO").toUpperCase()}`;
    }
    if (partnerMemberNumber && partnerMemberNumber.trim()) {
      return partnerMemberNumber.trim();
    }
    const fallbackSeq =
      typeof partnerSequence === "number" && partnerSequence >= 1
        ? partnerSequence
        : 1;
    if (partnerLayer === 2) {
      return `SPR001-${String(fallbackSeq).padStart(2, "0")}`;
    }
    return `SPR${String(fallbackSeq).padStart(3, "0")}`;
  }, [isLayer3Mitra, partnerCode, partnerLayer, partnerMemberNumber, partnerSequence, referredByCode]);

  const resolvedSeqNumber = useMemo(() => {
    const sprChildMatch = /^SPR(\d{3,})-(\d{2,})$/i.exec(resolvedMemberNumber);
    if (sprChildMatch) {
      const parsed = Number.parseInt(sprChildMatch[2], 10);
      if (Number.isFinite(parsed) && parsed >= 1) return parsed;
    }
    const sprLeaderMatch = /^SPR(\d{3,})$/i.exec(resolvedMemberNumber);
    if (sprLeaderMatch) {
      const parsed = Number.parseInt(sprLeaderMatch[1], 10);
      if (Number.isFinite(parsed) && parsed >= 1) return parsed;
    }
    if (typeof partnerSequence === "number" && partnerSequence >= 1) {
      return partnerSequence;
    }
    const match = /^(\d{1,4})\//.exec(resolvedMemberNumber);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed >= 1) return parsed;
    }
    return 1;
  }, [partnerSequence, resolvedMemberNumber]);

  const idBadgeLabel = useMemo(() => {
    if (isLayer3Mitra) {
      return "Mitra (Tanpa Layer Komisi Baru)";
    }
    if (/^SPR\d{3,}-\d{2,}$/i.test(resolvedMemberNumber)) {
      return `Mitra Layer 2 · ${resolvedMemberNumber}`;
    }
    if (/^SPR\d{3,}$/i.test(resolvedMemberNumber)) {
      return `Team Leader · ${resolvedMemberNumber}`;
    }
    return `Urutan Mitra #${String(resolvedSeqNumber).padStart(3, "0")}`;
  }, [isLayer3Mitra, resolvedMemberNumber, resolvedSeqNumber]);

  const barcodeValue = useMemo(() => {
    if (/^SPR\d{3,}(-\d{2,})?$/i.test(resolvedMemberNumber)) {
      return resolvedMemberNumber.toUpperCase();
    }
    const seqStr = String(resolvedSeqNumber).padStart(3, "0");
    const safeCode = (partnerCode || "MITRA")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);
    return `SLG-${seqStr}-${safeCode || "CREW"}`;
  }, [partnerCode, resolvedMemberNumber, resolvedSeqNumber]);

  const verificationUrl = useMemo(() => {
    const cleanCode = partnerCode || "mitra";
    return `https://www.superlingo.my.id?href:${cleanCode}&crew=${encodeURIComponent(
      resolvedMemberNumber
    )}`;
  }, [partnerCode, resolvedMemberNumber]);

  const validUntilLabel = useMemo(
    () => formatDateInputToDdMmYyyy(validUntilIso),
    [validUntilIso]
  );

  // Auto-generate real scannable QR code whenever verification URL changes
  useEffect(() => {
    let active = true;
    void generateVerificationQrDataUrl(verificationUrl, 320)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore QR fallback
      });
    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const handlePhotoFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    setErrorMessage(null);
    try {
      const fitted = await compressAndFitIdCardPhoto(file);
      setPhotoDataUrl(fitted);
      try {
        window.localStorage.setItem(`${ID_CARD_PHOTO_STORAGE_PREFIX}${uid}`, fitted);
      } catch {
        // ignore quota errors
      }
      setSavedNotice("Foto ID Card berhasil dipasang & disesuaikan.");
      window.setTimeout(() => setSavedNotice(null), 2600);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal memproses foto ID Card."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleChangePhotoFocal = (nextFocal: IdCardPhotoFocal) => {
    setPhotoFocal(nextFocal);
    try {
      window.localStorage.setItem(`${ID_CARD_FOCAL_STORAGE_PREFIX}${uid}`, nextFocal);
    } catch {
      // ignore
    }
  };

  const handleUseProfilePhoto = async () => {
    setErrorMessage(null);
    let url = profilePhotoDataUrl || "";
    if (!url) {
      url = await fetchOwnProfilePhotoFromBackend();
    }
    if (!url) {
      setErrorMessage(
        "Foto profil akun belum tersedia. Silakan unggah foto dari galeri/komputer."
      );
      return;
    }
    setPhotoDataUrl(url);
    try {
      window.localStorage.removeItem(`${ID_CARD_PHOTO_STORAGE_PREFIX}${uid}`);
    } catch {
      // ignore
    }
    setSavedNotice("Menggunakan foto profil akun Anda.");
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  const handleClearPhoto = () => {
    setPhotoDataUrl("");
    try {
      window.localStorage.removeItem(`${ID_CARD_PHOTO_STORAGE_PREFIX}${uid}`);
    } catch {
      // ignore
    }
  };

  const handleDownloadPngHd = async () => {
    setDownloadingPng(true);
    setErrorMessage(null);
    try {
      const pngDataUrl = await renderIdCardPngDataUrl({
        fullName: displayNameInput.trim() || defaultAccountName,
        memberNumber: resolvedMemberNumber,
        partnerCode,
        validUntilLabel,
        verificationUrl,
        barcodeValue,
        photoDataUrl,
        photoFocal,
        orientation,
      });

      const link = document.createElement("a");
      link.href = pngDataUrl;
      link.download = `ID-Card-Superlingo-Crew-${partnerCode || "mitra"}-${orientation}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSavedNotice("ID Card PNG HD (300+ DPI) berhasil diunduh.");
      window.setTimeout(() => setSavedNotice(null), 2600);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal mengekspor ID Card PNG."
      );
    } finally {
      setDownloadingPng(false);
    }
  };

  const handlePrintIdCard = () => {
    setErrorMessage(null);
    setPrintPortalActive(true);
    document.body.classList.add("superlingo-printing-idcard");
    document.body.setAttribute("data-idcard-orientation", orientation);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove("superlingo-printing-idcard");
      document.body.removeAttribute("data-idcard-orientation");
      setPrintPortalActive(false);
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.setTimeout(() => {
      try {
        window.print();
      } finally {
        window.setTimeout(cleanup, 1200);
      }
    }, 120);
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700">
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>ID Card Maker · Mitra Resmi Superlingo Crew</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Buat &amp; Cetak ID Card Mitra Resmi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            NIK / No. Mitra terbit otomatis berurutan sesuai pendaftaran mitra. Siap unduh PNG HD atau cetak ukuran kartu PVC CR80.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 shrink-0 self-start">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="tabular-nums">{idBadgeLabel}</span>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {errorMessage}
        </div>
      )}

      {savedNotice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls & Form */}
        <div className="lg:col-span-5 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          {/* Nama Mitra */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="idcard-fullname"
                className="text-xs font-extrabold text-slate-700"
              >
                Nama Lengkap di ID Card
              </label>
              {displayNameInput !== defaultAccountName && (
                <button
                  type="button"
                  onClick={() => setDisplayNameInput(defaultAccountName)}
                  className="text-[11px] font-bold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset ke Nama Akun</span>
                </button>
              )}
            </div>
            <input
              id="idcard-fullname"
              type="text"
              maxLength={60}
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              placeholder="Nama sesuai pendaftaran mitra"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* NIK / No. Mitra (Auto sequential, Read-Only) */}
          <div className="space-y-1.5">
            <label
              htmlFor="idcard-member-number"
              className="text-xs font-extrabold text-slate-700"
            >
              NIK / No. Mitra (Otomatis &amp; Unik)
            </label>
            <input
              id="idcard-member-number"
              type="text"
              readOnly
              value={resolvedMemberNumber}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 font-mono text-xs sm:text-sm font-bold text-slate-800 tabular-nums cursor-default"
            />
            <p className="text-[11px] text-slate-500">
              {isLayer3Mitra
                ? `Status Mitra di bawah sponsor ${referredByCode ? `?href:${referredByCode}` : "langsung"}${rootLeaderCode ? ` (audit leader: ${rootLeaderCode})` : ""} tanpa membuat layer komisi baru.`
                : "Format otomatis SPR001 (Team Leader) / SPR001-01 (Mitra Layer 2) tanpa duplikat."}
            </p>
          </div>

          {/* Valid Until Date */}
          <div className="space-y-1.5">
            <label
              htmlFor="idcard-valid-until"
              className="text-xs font-extrabold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              <span>Berlaku Hingga / Valid Until</span>
            </label>
            <input
              id="idcard-valid-until"
              type="date"
              value={validUntilIso}
              onChange={(e) => setValidUntilIso(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Photo Upload & Crop Fit Controls */}
          <div className="space-y-2.5 pt-1 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-700">
                Pasfoto / Foto Mitra
              </span>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={handleClearPhoto}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus Foto</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handlePhotoFileChange(e)}
              className="hidden"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="flex-1 min-w-[150px] min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                <span>{uploadingPhoto ? "Memproses..." : "Upload Foto (JPG/PNG)"}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleUseProfilePhoto()}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-sky-600" />
                <span>Pakai Foto Profil</span>
              </button>
            </div>

            {/* Crop / Focal Alignment inside frame */}
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500">
                Posisi Crop Foto di Bingkai:
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "top", label: "Atas (Wajah)" },
                    { id: "center", label: "Tengah" },
                    { id: "bottom", label: "Bawah" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChangePhotoFocal(item.id)}
                    className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      photoFocal === item.id
                        ? "border-sky-500 bg-sky-50 text-sky-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Standard Print Orientation (CR80 PVC) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-200">
            <span className="text-xs font-extrabold text-slate-700">
              Ukuran &amp; Orientasi Cetak (CR80 / PVC)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrientation("portrait")}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                  orientation === "portrait"
                    ? "border-sky-600 bg-sky-50 text-sky-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <p className="text-xs font-extrabold">Portrait (Vertikal)</p>
                <p className="text-[11px] text-slate-500 tabular-nums">54mm × 86mm</p>
              </button>

              <button
                type="button"
                onClick={() => setOrientation("landscape")}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                  orientation === "landscape"
                    ? "border-sky-600 bg-sky-50 text-sky-900"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <p className="text-xs font-extrabold">Landscape (Horizontal)</p>
                <p className="text-[11px] text-slate-500 tabular-nums">85.6mm × 54mm</p>
              </button>
            </div>
          </div>

          {/* Download & Print Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void handleDownloadPngHd()}
              disabled={downloadingPng}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {downloadingPng ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{downloadingPng ? "Menyiapkan PNG..." : "Download PNG HD"}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintIdCard}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-700" />
              <span>Cetak ID Card / Print</span>
            </button>
          </div>
        </div>

        {/* Right: Live Instant Preview */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-100/70 p-4 sm:p-6 flex flex-col items-center justify-center gap-3">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-bold text-slate-700">
              Preview Real-Time ID Card
            </span>
            <span className="tabular-nums font-semibold">
              {orientation === "portrait"
                ? "Standar PVC 54mm × 86mm (1020×1624 px HD)"
                : "Standar PVC 85.6mm × 54mm (1624×1024 px HD)"}
            </span>
          </div>

          <div className="w-full flex justify-center py-2">
            <IdCardVisualSheet
              fullName={displayNameInput.trim() || defaultAccountName}
              memberNumber={resolvedMemberNumber}
              validUntilLabel={validUntilLabel}
              qrDataUrl={qrDataUrl}
              barcodeValue={barcodeValue}
              photoDataUrl={photoDataUrl}
              photoFocal={photoFocal}
              orientation={orientation}
              indoDigitalLogoUrl={indoDigitalLogoUrl}
              superlingoLogoUrl={superlingoLogoUrl}
            />
          </div>

          <p className="text-[11px] text-slate-500 text-center max-w-md">
            QR Code memuat link verifikasi resmi{" "}
            <span className="font-mono font-semibold text-slate-700">
              ?href:{partnerCode}
            </span>{" "}
            dan barcode ID unik{" "}
            <span className="font-mono font-semibold text-slate-700">
              {barcodeValue}
            </span>
            .
          </p>
        </div>
      </div>

      {/* Dedicated Print Portal (Clean CR80 output with zero surrounding UI) */}
      {printPortalActive &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="superlingo-idcard-print-portal">
            <IdCardVisualSheet
              fullName={displayNameInput.trim() || defaultAccountName}
              memberNumber={resolvedMemberNumber}
              validUntilLabel={validUntilLabel}
              qrDataUrl={qrDataUrl}
              barcodeValue={barcodeValue}
              photoDataUrl={photoDataUrl}
              photoFocal={photoFocal}
              orientation={orientation}
              indoDigitalLogoUrl={indoDigitalLogoUrl}
              superlingoLogoUrl={superlingoLogoUrl}
              isPrintMode
            />
          </div>,
          document.body
        )}
    </section>
  );
}
