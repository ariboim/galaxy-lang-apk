import { useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  Award,
  Download,
  Eye,
  Loader2,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { LANGUAGES } from "../data/languages";
import {
  createTestCertificatePreview,
  type AdvanceCertificateRecord,
} from "../utils/advanceCertificate";
import {
  AdvanceCertificateSheet,
  downloadCertificatePng,
  triggerCertificatePrint,
} from "./AdvanceCertificateSheet";

export function AdminCertificateTestSection() {
  const [participantName, setParticipantName] = useState("");
  const [selectedLangCode, setSelectedLangCode] = useState<string>(
    LANGUAGES[0]?.code || "en"
  );
  const [testSequence, setTestSequence] = useState(1);
  const [previewRecord, setPreviewRecord] =
    useState<AdvanceCertificateRecord | null>(null);
  const [printRecord, setPrintRecord] =
    useState<AdvanceCertificateRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const selectedLanguage = useMemo(
    () => LANGUAGES.find((l) => l.code === selectedLangCode) || LANGUAGES[0],
    [selectedLangCode]
  );

  const handleGeneratePreview = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const cleanName = participantName.replace(/\s+/g, " ").trim();
      if (!cleanName) {
        setFormError("Silakan masukkan nama peserta terlebih dahulu.");
        return;
      }
      const nextPreview = createTestCertificatePreview({
        recipientName: cleanName,
        language: selectedLanguage,
        testSequence,
      });
      setPreviewRecord(nextPreview);
      setTestSequence((seq) => seq + 1);
    } catch {
      setFormError(
        "Terjadi kendala saat menyiapkan pratinjau E-Certificate. Silakan coba lagi."
      );
    }
  };

  const handleResetPreview = () => {
    try {
      setPreviewRecord(null);
      setParticipantName("");
      setFormError(null);
    } catch {
      setPreviewRecord(null);
    }
  };

  const handleDownloadTestPng = async () => {
    if (!previewRecord) return;
    setDownloading(true);
    setFormError(null);
    try {
      await downloadCertificatePng(previewRecord);
    } catch {
      setFormError(
        "Gagal mengunduh gambar uji coba. Anda tetap dapat memakai tombol Cetak / Simpan PDF (Test)."
      );
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintTest = () => {
    if (!previewRecord) return;
    setFormError(null);
    triggerCertificatePrint(setPrintRecord, previewRecord);
  };

  return (
    <>
      <section
        aria-label="Mode Test E-Certificate Khusus Admin"
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Simulasi Lokal Admin · Tidak Tersimpan ke Database</span>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
              Mode Test E-Certificate
            </h2>
            <p className="text-xs text-slate-500">
              Uji tampilan, tata letak nama, pilihan bahasa, serta hasil cetak/download PDF E-Certificate Advance dengan nomor test terpisah (SLG-TEST-YYYY-XXXX).
            </p>
          </div>
        </div>

        <form
          onSubmit={handleGeneratePreview}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5 space-y-1">
            <label
              htmlFor="admin-cert-test-name"
              className="block text-[11px] font-bold text-slate-600"
            >
              Masukkan Nama
            </label>
            <input
              id="admin-cert-test-name"
              type="text"
              value={participantName}
              onChange={(e) => {
                setParticipantName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Contoh: Dina Mariana"
              maxLength={56}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label
              htmlFor="admin-cert-test-lang"
              className="block text-[11px] font-bold text-slate-600"
            >
              Pilihan Bahasa
            </label>
            <select
              id="admin-cert-test-lang"
              value={selectedLangCode}
              onChange={(e) => setSelectedLangCode(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-xs sm:text-sm font-bold text-slate-800"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>Generate Preview E-Certificate</span>
            </button>
          </div>
        </form>

        {formError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
            {formError}
          </p>
        )}

        {previewRecord && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 font-bold text-slate-700">
                <Award className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Pratinjau Mode Test</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="tabular-nums text-amber-800">
                  {previewRecord.certificateNumber}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  {previewRecord.languageFlag} {previewRecord.languageName}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {previewRecord.completedAtFormatted}
              </span>
            </div>

            <div className="max-w-2xl mx-auto">
              <AdvanceCertificateSheet record={previewRecord} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleResetPreview}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset / Tutup Preview</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadTestPng()}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-60 text-sky-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {downloading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{downloading ? "Menyiapkan..." : "Unduh PNG (Test)"}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintTest}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>Cetak / Simpan PDF (Test)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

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
