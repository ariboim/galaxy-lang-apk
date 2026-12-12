import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Award, Download, Loader2, Printer, X } from "lucide-react";
import {
  renderCertificatePngDataUrl,
  type AdvanceCertificateRecord,
} from "../utils/advanceCertificate";

interface AdvanceCertificateSheetProps {
  record: AdvanceCertificateRecord;
  isPrintMode?: boolean;
}

export function AdvanceCertificateSheet({
  record,
  isPrintMode = false,
}: AdvanceCertificateSheetProps) {
  const [renderedSrc, setRenderedSrc] = useState<string | null>(null);
  const [templateFailed, setTemplateFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void renderCertificatePngDataUrl(record)
      .then((url) => {
        if (active) setRenderedSrc(url);
      })
      .catch(() => {
        // fallback cleanly to live CSS overlay
      });
    return () => {
      active = false;
    };
  }, [record]);

  if (renderedSrc) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#fbf7ec] border border-slate-200 select-none ${
          isPrintMode ? "max-w-[260mm] rounded-none border-0" : "rounded-2xl shadow-md"
        }`}
      >
        <img
          src={renderedSrc}
          alt={`E-Certificate ${record.recipientName} — ${record.certificateNumber}`}
          className="w-full h-auto block aspect-[4/3] object-contain"
          draggable={false}
        />
      </div>
    );
  }

  // Instantaneous fallback / pre-render CSS template layout
  return (
    <div
      className={`relative w-full aspect-[4/3] overflow-hidden bg-[#fbf7ec] border border-slate-200 select-none ${
        isPrintMode ? "max-w-[260mm]" : "rounded-2xl shadow-md"
      }`}
    >
      {!templateFailed ? (
        <>
          <img
            src="/assets/aistudio/1797071361925_bad1a894.jpg"
            alt={`Template E-Certificate ${record.recipientName}`}
            onError={() => setTemplateFailed(true)}
            className="w-full h-full object-cover block"
            draggable={false}
          />
          <div className="absolute left-[26%] right-[26%] top-[58.5%] bottom-[8.5%] bg-[#fbf7ec] flex flex-col items-center justify-between text-center px-3 py-1.5">
            <div className="w-full pt-1">
              <p className="font-display font-extrabold text-[#0f2d4c] text-[clamp(14px,3.2vw,28px)] leading-tight truncate uppercase">
                {record.recipientName}
              </p>
              <div className="mx-auto mt-1 h-px w-3/5 bg-amber-600/40" />
            </div>

            <div className="space-y-0.5 text-slate-800">
              <p className="font-serif italic text-[clamp(9px,1.5vw,14px)] leading-snug">
                This certifies the successful completion of all{" "}
                <span className="font-semibold">
                  {record.levelLabel} level sections in {record.languageName}
                </span>
                .
              </p>
              <p className="text-[clamp(8px,1.2vw,11px)] font-semibold text-slate-500">
                Completed on {record.completedAtFormatted}
              </p>
            </div>

            <div className="pb-0.5">
              <p
                className={`text-[clamp(9px,1.3vw,13px)] font-bold tabular-nums ${
                  record.isTestMode ? "text-amber-800" : "text-slate-900"
                }`}
              >
                Certificate No: {record.certificateNumber}
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="w-full h-full border-[10px] border-[#103254] p-6 flex flex-col items-center justify-between text-center bg-[#fbf7ec]">
          <div className="space-y-1">
            <p className="font-display font-extrabold text-xl text-[#0f2d4c]">Superlingo</p>
            <p className="text-[11px] font-semibold text-slate-500">AI Language Tutor</p>
          </div>
          <div className="space-y-2">
            <p className="font-serif font-bold text-lg sm:text-2xl text-[#0f2d4c] tracking-wide">
              CERTIFICATE OF COMPLETION
            </p>
            <p className="font-display font-extrabold text-xl sm:text-3xl text-[#0f2d4c] uppercase">
              {record.recipientName}
            </p>
            <p className="text-xs sm:text-sm text-slate-700">
              Completed all {record.levelLabel} sections · {record.languageFlag}{" "}
              {record.languageName}
            </p>
            <p className="text-xs text-slate-500">{record.completedAtFormatted}</p>
          </div>
          <p className="text-xs font-bold text-slate-900 tabular-nums">
            Certificate No: {record.certificateNumber}
          </p>
        </div>
      )}
    </div>
  );
}

export function triggerCertificatePrint(
  onSetPrintRecord: (rec: AdvanceCertificateRecord | null) => void,
  record: AdvanceCertificateRecord
): void {
  try {
    onSetPrintRecord(record);
    if (typeof document === "undefined" || typeof window === "undefined") return;

    document.body.classList.add("superlingo-printing-cert");

    const cleanup = () => {
      try {
        document.body.classList.remove("superlingo-printing-cert");
        onSetPrintRecord(null);
      } catch {
        // ignore cleanup
      }
    };

    window.addEventListener("afterprint", cleanup, { once: true });
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        cleanup();
      }
    }, 180);
    // Safety fallback cleanup in case browser cancels or lacks afterprint
    window.setTimeout(cleanup, 60000);
  } catch {
    onSetPrintRecord(null);
  }
}

export async function downloadCertificatePng(
  record: AdvanceCertificateRecord
): Promise<void> {
  const dataUrl = await renderCertificatePngDataUrl(record);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `${record.certificateNumber}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface AdvanceCertificateModalProps {
  isOpen: boolean;
  record: AdvanceCertificateRecord | null;
  onClose: () => void;
}

export function AdvanceCertificateModal({
  isOpen,
  record,
  onClose,
}: AdvanceCertificateModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [printRecord, setPrintRecord] = useState<AdvanceCertificateRecord | null>(null);

  if (!isOpen || !record) return null;

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadCertificatePng(record);
    } catch {
      setDownloadError("Gagal membuat file gambar sertifikat. Silakan coba Cetak / Simpan PDF.");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    setDownloadError(null);
    triggerCertificatePrint(setPrintRecord, record);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adv-cert-modal-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 shadow-2xl my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-emerald-700">
                <Award className="w-4 h-4 shrink-0" />
                <span>E-Certificate Kelulusan Level Advance</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="tabular-nums text-slate-600">{record.certificateNumber}</span>
              </div>
              <h2
                id="adv-cert-modal-title"
                className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight"
              >
                Selamat, {record.recipientName}!
              </h2>
              <p className="text-xs text-slate-600">
                {record.languageFlag} {record.languageName} ({record.languageNativeName}) · Level{" "}
                {record.levelLabel} · {record.completedAtFormatted}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup E-Certificate"
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <AdvanceCertificateSheet record={record} />

          {downloadError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {downloadError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Tutup
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownload()}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-60 text-sky-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Download className="w-4 h-4 shrink-0" />
                )}
                <span>{downloading ? "Menyiapkan..." : "Unduh PNG"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {printRecord &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="superlingo-cert-print-portal">
            <AdvanceCertificateSheet record={printRecord} isPrintMode />
          </div>,
          document.body
        )}
    </>
  );
}
