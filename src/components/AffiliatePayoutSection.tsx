import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import {
  requestAffiliateWithdrawal,
  saveAffiliatePayoutSetting,
} from "../services/affiliateService";
import type {
  AffiliateCommissionSummary,
  AffiliatePayoutSettingDoc,
  AffiliatePayoutType,
  AffiliateWithdrawalDoc,
} from "../types/affiliate";
import { formatIdrCurrency } from "../utils/affiliateReferral";

interface AffiliatePayoutSectionProps {
  uid: string;
  partnerCode: string;
  partnerName?: string | null;
  summary: AffiliateCommissionSummary;
  payoutSetting: AffiliatePayoutSettingDoc | null;
  withdrawals: AffiliateWithdrawalDoc[];
  onSavedPayoutSetting: (next: AffiliatePayoutSettingDoc) => void;
  onCreatedWithdrawal: (next: AffiliateWithdrawalDoc) => void;
}

const BANK_PRESETS = ["BCA", "BRI", "BNI", "Mandiri", "BSI", "CIMB Niaga", "SeaBank"] as const;
const EWALLET_PRESETS = ["DANA", "OVO", "GoPay", "ShopeePay", "LinkAja"] as const;
const MIN_WITHDRAWAL_IDR = 10_000;

function formatWithdrawalDateId(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return "Baru saja";
  try {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Baru tercatat";
  }
}

function getWithdrawalStatusMeta(status: AffiliateWithdrawalDoc["status"]): {
  label: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
} {
  if (status === "completed") {
    return {
      label: "Paid · Selesai Dicairkan",
      textClass: "text-emerald-700",
      borderClass: "border-emerald-200",
      bgClass: "bg-emerald-50/70",
    };
  }
  if (status === "processing") {
    return {
      label: "Proses · Sedang Diproses Admin",
      textClass: "text-sky-700",
      borderClass: "border-sky-200",
      bgClass: "bg-sky-50/70",
    };
  }
  if (status === "rejected") {
    return {
      label: "Ditolak · Saldo Dikembalikan",
      textClass: "text-rose-700",
      borderClass: "border-rose-200",
      bgClass: "bg-rose-50/70",
    };
  }
  return {
    label: "Pending · Menunggu Konfirmasi Admin",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    bgClass: "bg-amber-50/70",
  };
}

export function AffiliatePayoutSection({
  uid,
  partnerCode,
  partnerName,
  summary: rawSummary,
  payoutSetting,
  withdrawals: rawWithdrawals,
  onSavedPayoutSetting,
  onCreatedWithdrawal,
}: AffiliatePayoutSectionProps) {
  const summary: AffiliateCommissionSummary = rawSummary ?? {
    totalClosings: 0,
    approvedClosings: 0,
    pendingClosings: 0,
    totalApprovedCommissionIdr: 0,
    totalPendingCommissionIdr: 0,
    totalVolumeIdr: 0,
    totalWithdrawnOrPendingIdr: 0,
    availableCommissionIdr: 0,
  };
  const withdrawals = Array.isArray(rawWithdrawals) ? rawWithdrawals : [];

  const [isEditingAccount, setIsEditingAccount] = useState(!payoutSetting);
  const [payoutType, setPayoutType] = useState<AffiliatePayoutType>(
    payoutSetting?.payoutType === "ewallet" ? "ewallet" : "bank"
  );
  const [providerName, setProviderName] = useState(payoutSetting?.providerName ?? "BCA");
  const [accountNumber, setAccountNumber] = useState(payoutSetting?.accountNumber ?? "");
  const [accountHolderName, setAccountHolderName] = useState(
    payoutSetting?.accountHolderName ?? partnerName ?? ""
  );
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountNotice, setAccountNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [withdrawAmountRaw, setWithdrawAmountRaw] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [submittingWithdrawal, setSubmittingWithdrawal] = useState(false);
  const [withdrawalNotice, setWithdrawalNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (payoutSetting) {
      setPayoutType(payoutSetting.payoutType);
      setProviderName(payoutSetting.providerName);
      setAccountNumber(payoutSetting.accountNumber);
      setAccountHolderName(payoutSetting.accountHolderName);
      setIsEditingAccount(false);
    } else {
      setIsEditingAccount(true);
    }
  }, [payoutSetting]);

  const handleMethodSwitch = (nextType: AffiliatePayoutType) => {
    setPayoutType(nextType);
    setAccountNotice(null);
    if (nextType === "bank") {
      if (!BANK_PRESETS.includes(providerName as (typeof BANK_PRESETS)[number])) {
        setProviderName("BCA");
      }
    } else if (!EWALLET_PRESETS.includes(providerName as (typeof EWALLET_PRESETS)[number])) {
      setProviderName("DANA");
    }
  };

  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    setAccountNotice(null);
    setSavingAccount(true);
    try {
      const saved = await saveAffiliatePayoutSetting({
        uid,
        partnerCode,
        payoutType,
        providerName,
        accountNumber,
        accountHolderName,
      });
      onSavedPayoutSetting(saved);
      setIsEditingAccount(false);
      setAccountNotice({
        kind: "success",
        text: "Data rekening / E-Wallet tujuan pencairan berhasil disimpan secara privat untuk akun Anda.",
      });
    } catch (err) {
      setAccountNotice({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan data rekening / E-Wallet.",
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleFillMaxBalance = () => {
    if (summary.availableCommissionIdr > 0) {
      setWithdrawAmountRaw(String(summary.availableCommissionIdr));
      setWithdrawalNotice(null);
    }
  };

  const handleRequestWithdrawal = async (e: FormEvent) => {
    e.preventDefault();
    if (!payoutSetting) {
      setWithdrawalNotice({
        kind: "error",
        text: "Silakan lengkapi dan simpan data rekening / E-Wallet terlebih dahulu.",
      });
      return;
    }

    const numericAmount = Number(withdrawAmountRaw.replace(/[^\d]/g, ""));
    if (!Number.isFinite(numericAmount) || numericAmount < MIN_WITHDRAWAL_IDR) {
      setWithdrawalNotice({
        kind: "error",
        text: `Minimal pengajuan penarikan komisi adalah ${formatIdrCurrency(MIN_WITHDRAWAL_IDR)}.`,
      });
      return;
    }

    if (numericAmount > summary.availableCommissionIdr) {
      setWithdrawalNotice({
        kind: "error",
        text: `Nominal melebihi saldo komisi siap tarik (${formatIdrCurrency(summary.availableCommissionIdr)}).`,
      });
      return;
    }

    setWithdrawalNotice(null);
    setSubmittingWithdrawal(true);
    try {
      const created = await requestAffiliateWithdrawal({
        uid,
        partnerCode,
        partnerName,
        payoutSetting,
        amountIdr: numericAmount,
        availableCommissionIdr: summary.availableCommissionIdr,
        note: withdrawNote,
      });
      onCreatedWithdrawal(created);
      setWithdrawAmountRaw("");
      setWithdrawNote("");
      setWithdrawalNotice({
        kind: "success",
        text: `Pengajuan penarikan ${formatIdrCurrency(created.amountIdr)} ke ${created.providerName} (${created.accountNumber}) berhasil dicatat dan menunggu konfirmasi Admin.`,
      });
    } catch (err) {
      setWithdrawalNotice({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengirim pengajuan penarikan komisi.",
      });
    } finally {
      setSubmittingWithdrawal(false);
    }
  };

  const activePresets = payoutType === "bank" ? BANK_PRESETS : EWALLET_PRESETS;

  return (
    <div className="space-y-5">
      {/* Balance Overview */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Saldo &amp; Penarikan Komisi Mitra
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Atur tujuan pencairan pribadi dan ajukan penarikan saldo komisi yang sudah disetujui.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Tersimpan privat per akun mitra</span>
          </div>
        </div>

        {/* Admin Withdrawal Working Hours Info Card */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-800">
          <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-extrabold text-slate-900">
              Jam Kerja Admin Konfirmasi Penarikan Komisi: Senin s.d. Jumat, 09.00 s.d. 21.00 WIB
            </p>
            <p className="text-slate-600">
              Pengajuan pada hari Sabtu / Minggu / tanggal merah akan diproses di hari kerja berikutnya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Saldo Siap Tarik</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(summary.availableCommissionIdr)}
            </p>
            <p className="text-xs text-emerald-700">
              Minimal pencairan {formatIdrCurrency(MIN_WITHDRAWAL_IDR)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Banknote className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Total Komisi Disetujui</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(summary.totalApprovedCommissionIdr)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Dari {summary.approvedClosings} closing sah
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Diajukan / Dicairkan</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatIdrCurrency(summary.totalWithdrawnOrPendingIdr)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {withdrawals.filter((w) => w.status !== "rejected").length} pengajuan aktif/selesai
            </p>
          </div>
        </div>
      </section>

      {/* Bank / E-Wallet Settings */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Data Rekening / E-Wallet Pencairan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hanya Anda dan Admin yang dapat melihat tujuan transfer saat pencairan diproses.
            </p>
          </div>

          {payoutSetting && !isEditingAccount && (
            <button
              type="button"
              onClick={() => {
                setIsEditingAccount(true);
                setAccountNotice(null);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Data Rekening</span>
            </button>
          )}
        </div>

        {accountNotice && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-start gap-2 ${
              accountNotice.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {accountNotice.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{accountNotice.text}</span>
          </div>
        )}

        {payoutSetting && !isEditingAccount ? (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Metode Pencairan
              </p>
              <p className="text-sm font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                {payoutSetting.payoutType === "ewallet" ? (
                  <Smartphone className="w-4 h-4 text-sky-600 shrink-0" />
                ) : (
                  <Building2 className="w-4 h-4 text-sky-600 shrink-0" />
                )}
                <span>
                  {payoutSetting.payoutType === "ewallet" ? "E-Wallet" : "Transfer Bank"} ·{" "}
                  {payoutSetting.providerName}
                </span>
              </p>
            </div>

            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {payoutSetting.payoutType === "ewallet" ? "Nomor HP E-Wallet" : "Nomor Rekening"}
              </p>
              <p className="text-sm font-extrabold font-mono text-slate-900 tabular-nums break-all">
                {payoutSetting.accountNumber}
              </p>
            </div>

            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Atas Nama Pemilik Akun
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {payoutSetting.accountHolderName}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveAccount} className="space-y-4">
            {/* Method Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                Pilih Metode Tujuan Pencairan
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleMethodSwitch("bank")}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    payoutType === "bank"
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Transfer Bank</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMethodSwitch("ewallet")}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    payoutType === "ewallet"
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>E-Wallet (DANA / OVO / GoPay)</span>
                </button>
              </div>
            </div>

            {/* Provider Presets + Custom */}
            <div className="space-y-2">
              <label
                htmlFor="affiliate-provider-name"
                className="block text-xs font-bold text-slate-700"
              >
                {payoutType === "bank" ? "Nama Bank" : "Nama E-Wallet"}
              </label>
              <div className="flex flex-wrap gap-2">
                {activePresets.map((preset) => {
                  const active = providerName.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setProviderName(preset)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                        active
                          ? "border-sky-500 bg-sky-500 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <input
                id="affiliate-provider-name"
                type="text"
                maxLength={40}
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder={
                  payoutType === "bank"
                    ? "Atau ketik nama bank lain (contoh: Bank Jago / Permata)"
                    : "Atau ketik nama E-Wallet"
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="affiliate-account-number"
                  className="block text-xs font-bold text-slate-700"
                >
                  {payoutType === "bank" ? "Nomor Rekening" : "Nomor HP E-Wallet"}
                </label>
                <input
                  id="affiliate-account-number"
                  type="text"
                  maxLength={40}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder={
                    payoutType === "bank" ? "Contoh: 1234567890" : "Contoh: 081234567890"
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm font-mono text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="affiliate-account-holder"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nama Pemilik Rekening / Akun
                </label>
                <input
                  id="affiliate-account-holder"
                  type="text"
                  maxLength={100}
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Sesuai nama di buku rekening / E-Wallet"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {payoutSetting && (
                <button
                  type="button"
                  onClick={() => {
                    setPayoutType(payoutSetting.payoutType);
                    setProviderName(payoutSetting.providerName);
                    setAccountNumber(payoutSetting.accountNumber);
                    setAccountHolderName(payoutSetting.accountHolderName);
                    setIsEditingAccount(false);
                    setAccountNotice(null);
                  }}
                  disabled={savingAccount}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={savingAccount}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingAccount ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{savingAccount ? "Menyimpan..." : "Simpan Tujuan Pencairan"}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Commission Withdrawal Request */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Ajukan Penarikan Komisi (Withdraw)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengajuan akan diverifikasi dan ditransfer secara manual oleh Admin Superlingo ke rekening/E-Wallet yang tersimpan.
          </p>
        </div>

        {withdrawalNotice && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-start gap-2 ${
              withdrawalNotice.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {withdrawalNotice.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{withdrawalNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleRequestWithdrawal} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="affiliate-withdraw-amount"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nominal Penarikan (Rp)
                </label>
                {summary.availableCommissionIdr >= MIN_WITHDRAWAL_IDR && (
                  <button
                    type="button"
                    onClick={handleFillMaxBalance}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    Tarik Semua ({formatIdrCurrency(summary.availableCommissionIdr)})
                  </button>
                )}
              </div>
              <input
                id="affiliate-withdraw-amount"
                type="number"
                min={MIN_WITHDRAWAL_IDR}
                max={Math.max(MIN_WITHDRAWAL_IDR, summary.availableCommissionIdr)}
                step={1000}
                value={withdrawAmountRaw}
                onChange={(e) => setWithdrawAmountRaw(e.target.value)}
                disabled={!payoutSetting || submittingWithdrawal}
                placeholder="Minimal 10000"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm font-bold text-slate-900 tabular-nums disabled:opacity-60"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="affiliate-withdraw-note"
                className="block text-xs font-bold text-slate-700"
              >
                Catatan untuk Admin (Opsional)
              </label>
              <input
                id="affiliate-withdraw-note"
                type="text"
                maxLength={200}
                value={withdrawNote}
                onChange={(e) => setWithdrawNote(e.target.value)}
                disabled={!payoutSetting || submittingWithdrawal}
                placeholder="Contoh: Mohon info jika sudah ditransfer"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-sky-500 focus:outline-none text-sm text-slate-900 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">
              {!payoutSetting ? (
                <span className="font-semibold text-amber-700">
                  Simpan data rekening / E-Wallet di atas terlebih dahulu untuk mengaktifkan penarikan.
                </span>
              ) : summary.availableCommissionIdr < MIN_WITHDRAWAL_IDR ? (
                <span>
                  Saldo komisi siap tarik Anda saat ini belum mencapai minimal{" "}
                  {formatIdrCurrency(MIN_WITHDRAWAL_IDR)}.
                </span>
              ) : (
                <span>
                  Dana akan ditransfer ke{" "}
                  <strong className="text-slate-800">
                    {payoutSetting.providerName} · {payoutSetting.accountNumber}
                  </strong>{" "}
                  a.n. {payoutSetting.accountHolderName}.
                </span>
              )}
            </p>

            <button
              type="submit"
              disabled={
                submittingWithdrawal ||
                !payoutSetting ||
                summary.availableCommissionIdr < MIN_WITHDRAWAL_IDR
              }
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              {submittingWithdrawal ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Banknote className="w-4 h-4" />
              )}
              <span>
                {submittingWithdrawal ? "Mengirim Pengajuan..." : "Ajukan Penarikan Komisi"}
              </span>
            </button>
          </div>
        </form>

        {/* Withdrawal History */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-900">
              Riwayat Pengajuan Penarikan Komisi
            </h4>
            <span className="text-xs text-slate-500 tabular-nums">
              {withdrawals.length} catatan
            </span>
          </div>

          {withdrawals.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                Belum ada pengajuan penarikan komisi
              </p>
              <p className="text-xs text-slate-500">
                Saat saldo komisi Anda disetujui minimal {formatIdrCurrency(MIN_WITHDRAWAL_IDR)}, Anda dapat langsung mengajukan pencairan di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {withdrawals.map((wd) => {
                const statusMeta = getWithdrawalStatusMeta(wd.status);
                return (
                  <div
                    key={wd.id}
                    className={`rounded-2xl border ${statusMeta.borderClass} ${statusMeta.bgClass} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {formatIdrCurrency(wd.amountIdr)}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="text-xs font-bold text-slate-800">
                          {wd.providerName} ({wd.accountNumber})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        a.n. {wd.accountHolderName} · {formatWithdrawalDateId(wd.createdAtMs)}
                      </p>
                      {wd.note && (
                        <p className="text-xs text-slate-500">Catatan: {wd.note}</p>
                      )}
                      {wd.adminNote && (
                        <p className="text-xs font-semibold text-slate-700">
                          Info Admin: {wd.adminNote}
                        </p>
                      )}
                    </div>

                    <div className="sm:text-right shrink-0">
                      <span className={`text-xs font-extrabold ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
