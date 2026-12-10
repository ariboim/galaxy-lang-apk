import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Sparkles, X } from "lucide-react";
import {
  buildAffiliateShareUrl,
  buildPartnerCodeBase,
} from "../utils/affiliateReferral";

interface AffiliateBannerModalProps {
  isOpen: boolean;
  fullName?: string | null;
  email?: string | null;
  uid?: string | null;
  onClose: () => void;
  onActivate: () => Promise<void>;
}

export function AffiliateBannerModal({
  isOpen,
  fullName,
  email,
  uid,
  onClose,
  onActivate,
}: AffiliateBannerModalProps) {
  const [activating, setActivating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const previewCode = useMemo(
    () => buildPartnerCodeBase(fullName, email, uid),
    [email, fullName, uid]
  );
  const previewShareUrl = useMemo(
    () => buildAffiliateShareUrl(previewCode),
    [previewCode]
  );

  if (!isOpen) return null;

  const handleConfirmActivate = async () => {
    if (activating) return;
    setErrorMessage(null);
    setActivating(true);
    try {
      await onActivate();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan status mitra. Silakan coba lagi."
      );
    } finally {
      setActivating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keuntungan Menjadi Mitra Superlingo"
    >
      <div className="w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="relative bg-slate-900">
          <img
            src="/assets/aistudio/1796868799759_9ef245c2.jpg"
            alt="Keuntungan Jadi Mitra Superlingo — Selain belajar bahasa, raih penghasilan hingga jutaan rupiah perbulan"
            className="w-full h-auto block object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            disabled={activating}
            aria-label="Tutup banner keuntungan mitra"
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] rounded-full bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs cursor-pointer disabled:opacity-60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-sky-700">
              Program Mitra Afiliasi Superlingo
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
              Belajar Bahasa Sekaligus Raih Penghasilan Hingga Jutaan Rupiah per Bulan
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Dapatkan <span className="font-extrabold text-emerald-700">komisi 20%</span> dari setiap closing paket premium yang berasal dari link afiliasimu. Cukup bagikan link replika pribadimu ke teman, komunitas, atau media sosial.
            </p>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Komisi <span className="font-bold text-slate-900">20% otomatis dihitung</span> dari setiap transaksi paket premium yang terverifikasi.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Link afiliasi otomatis dibuat dari nama pendaftaran akun Anda:{" "}
                <span className="font-mono text-xs font-bold text-sky-700 break-all">
                  {previewShareUrl}
                </span>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Pantau closing &amp; estimasi komisi langsung dari Dashboard Mitra pribadi Anda.
              </span>
            </li>
          </ul>

          {errorMessage && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleConfirmActivate}
              disabled={activating}
              className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-sm font-extrabold tracking-wide border-b-4 border-orange-700 active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
            >
              {activating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Mengaktifkan Akun Mitra...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>AKTIFKAN</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={activating}
              className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer disabled:opacity-60"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
