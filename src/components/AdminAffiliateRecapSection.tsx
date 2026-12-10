import { Fragment, useState } from "react";
import {
  BadgePercent,
  ChevronDown,
  ChevronUp,
  Handshake,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import type { AdminAffiliateRecapPayload } from "../../shared/affiliate";
import { formatIdrCurrency } from "../utils/affiliateReferral";

interface AdminAffiliateRecapSectionProps {
  recap: AdminAffiliateRecapPayload | null;
  loading: boolean;
  onRefresh: () => void;
}

function formatClosingDateId(ms: number | null | undefined): string {
  if (!ms || !Number.isFinite(ms)) return "-";
  try {
    return new Date(ms).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "-";
  }
}

export function AdminAffiliateRecapSection({
  recap,
  loading,
  onRefresh,
}: AdminAffiliateRecapSectionProps) {
  const [expandedPartnerCode, setExpandedPartnerCode] = useState<string | null>(null);

  const totals = recap?.totals ?? {
    totalPartners: 0,
    partnersWithClosings: 0,
    totalClosings: 0,
    totalVolumeIdr: 0,
    totalCommissionIdr: 0,
  };

  const partners = recap?.partners ?? [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
            <Handshake className="w-4 h-4 shrink-0" />
            <span>Program Mitra / Afiliasi Superlingo (Komisi 20%)</span>
          </div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            Rekap Closing &amp; Komisi 20% per Mitra
          </h2>
          <p className="text-xs text-slate-500">
            Komisi 20% disetujui otomatis saat Admin mengaktifkan user dari link{" "}
            <code className="font-mono font-semibold">?href:&lt;kode_mitra&gt;</code> (aman dari duplikasi).
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{loading ? "Memuat..." : "Muat Ulang Rekap"}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Users className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Mitra Terdaftar</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {totals.totalPartners}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {totals.partnersWithClosings} mitra punya closing
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <TrendingUp className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Total Closing Sah</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {totals.totalClosings}
          </p>
          <p className="text-[11px] text-slate-500">Paket Premium aktif</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <BadgePercent className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Omzet Closing Mitra</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums">
            {formatIdrCurrency(totals.totalVolumeIdr)}
          </p>
          <p className="text-[11px] text-slate-500">Total nilai paket tervalidasi</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
            <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Total Komisi 20%</span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-800 tabular-nums">
            {formatIdrCurrency(totals.totalCommissionIdr)}
          </p>
          <p className="text-[11px] text-emerald-700">Disetujui otomatis</p>
        </div>
      </div>

      {/* Partner Recap List */}
      {loading && !recap ? (
        <div className="space-y-2.5 animate-pulse">
          <div className="h-12 bg-slate-100 rounded-xl" />
          <div className="h-12 bg-slate-100 rounded-xl" />
        </div>
      ) : partners.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            Belum ada data mitra atau closing afiliasi tercatat
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Saat pengguna mengaktifkan Program Mitra atau mendaftar lewat link{" "}
            <code className="font-mono font-semibold">?href:&lt;kode&gt;</code> lalu Anda klik{" "}
            <span className="font-bold text-slate-700">Aktifkan</span>, rekap closing &amp; komisi 20% akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Mitra</th>
                <th className="py-3 px-4">Link Kode</th>
                <th className="py-3 px-4">Closing Sah</th>
                <th className="py-3 px-4">Nilai Paket</th>
                <th className="py-3 px-4">Komisi 20%</th>
                <th className="py-3 px-4 text-right">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {partners.map((partner) => {
                const isExpanded = expandedPartnerCode === partner.partnerCode;
                return (
                  <Fragment key={partner.partnerCode}>
                    <tr className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{partner.partnerName}</p>
                        {partner.partnerEmail && (
                          <p className="text-xs text-slate-500 break-all">
                            {partner.partnerEmail}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-bold text-sky-700">
                        ?href:{partner.partnerCode}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <p className="font-bold text-slate-900">
                          {partner.closingCount} closing
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {partner.referredUserCount} user referral
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {formatIdrCurrency(partner.totalVolumeIdr)}
                      </td>
                      <td className="py-3 px-4 font-extrabold text-emerald-700 tabular-nums whitespace-nowrap">
                        +{formatIdrCurrency(partner.totalCommissionIdr)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {partner.closings.length > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPartnerCode(
                                isExpanded ? null : partner.partnerCode
                              )
                            }
                            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>{isExpanded ? "Tutup" : `Lihat (${partner.closings.length})`}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Belum closing</span>
                        )}
                      </td>
                    </tr>

                    {isExpanded && partner.closings.length > 0 && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                            {partner.closings.map((c) => (
                              <div
                                key={c.id}
                                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-bold text-slate-900 break-all">
                                      {c.buyerEmail}
                                    </span>
                                    <span className="text-slate-300">·</span>
                                    <span className="font-semibold text-slate-700">
                                      {c.planLabel}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 tabular-nums">
                                    Ref {c.orderRef} · Harga {formatIdrCurrency(c.planPriceIdr)} · Disetujui{" "}
                                    {formatClosingDateId(c.approvedAtMs)}
                                  </p>
                                </div>
                                <div className="sm:text-right shrink-0">
                                  <p className="font-extrabold text-emerald-700 tabular-nums">
                                    +{formatIdrCurrency(c.commissionIdr)} (20%)
                                  </p>
                                  <p className="text-[11px] font-semibold text-emerald-600">
                                    Approved Otomatis
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
