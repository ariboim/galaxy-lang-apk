import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  MailPlus,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  Users,
} from "lucide-react";
import type { FamilyPackStatusPayload, GalaxyPass } from "../types";
import {
  fetchFamilyPackStatus,
  inviteFamilyMemberViaApi,
  removeFamilyMemberViaApi,
} from "../services/userAccountService";

interface FamilyPackDashboardSectionProps {
  isAuthenticated: boolean;
  userEmail?: string | null;
  activePass?: GalaxyPass | null;
  hasActivePass?: boolean;
  onStatusResolved?: (status: FamilyPackStatusPayload | null) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatShortDateMsId(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "-";
  return new Date(ms).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function FamilyPackDashboardSection({
  isAuthenticated,
  userEmail,
  activePass,
  hasActivePass,
  onStatusResolved,
}: FamilyPackDashboardSectionProps) {
  const [status, setStatus] = useState<FamilyPackStatusPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);
  const [confirmRemoveEmail, setConfirmRemoveEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    if (!isAuthenticated) {
      setStatus(null);
      onStatusResolved?.(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchFamilyPackStatus();
      if (res.ok && res.status) {
        setStatus(res.status);
        onStatusResolved?.(res.status);
      } else {
        setStatus(null);
        onStatusResolved?.(null);
      }
    } catch {
      setStatus(null);
      onStatusResolved?.(null);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, onStatusResolved]);

  useEffect(() => {
    const mightBeFamily =
      Boolean(hasActivePass) ||
      Boolean(activePass?.familyRole) ||
      activePass?.planId === "family_30_days" ||
      (activePass?.planLabel || "").toLowerCase().includes("family");

    if (!isAuthenticated || !mightBeFamily) {
      setStatus(null);
      onStatusResolved?.(null);
      return;
    }
    void loadStatus();
  }, [
    isAuthenticated,
    hasActivePass,
    activePass?.familyRole,
    activePass?.planId,
    activePass?.planLabel,
    activePass?.expiresAt,
    loadStatus,
    onStatusResolved,
  ]);

  if (!isAuthenticated || (loading && !status)) {
    return null;
  }

  if (!status || status.role === "none") {
    return null;
  }

  if (status.role === "family_member") {
    return (
      <section
        aria-label="Status Family Pack Anggota"
        className="rounded-3xl border border-emerald-200 bg-white p-5 sm:p-6 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Family Pack Aktif
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                  <Crown className="w-3 h-3" />
                  <span>Family Member</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Akun Anda tergabung sebagai anggota Premium dari Family Master{" "}
                <span className="font-bold text-slate-800 break-all">
                  {status.masterEmail || "-"}
                </span>
                .
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="text-xs font-bold text-emerald-700 tabular-nums">
              Sisa {status.remainingDays} hari
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Aktif s/d {formatShortDateMsId(status.expiresAtMs)}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const slotPercent = Math.min(
    100,
    Math.max(0, Math.round((status.usedSlots / Math.max(1, status.maxSlots)) * 100))
  );
  const canInviteMore = status.usedSlots < status.maxSlots;

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const clean = inviteEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(clean)) {
      setNotice({
        type: "error",
        text: "Masukkan alamat email anggota yang valid (contoh: teman@gmail.com).",
      });
      return;
    }
    const normalizedSelf = (status.masterEmail || userEmail || "").trim().toLowerCase();
    if (normalizedSelf && clean === normalizedSelf) {
      setNotice({
        type: "error",
        text: "Email Anda sendiri sudah aktif sebagai Family Master.",
      });
      return;
    }
    if (!canInviteMore) {
      setNotice({
        type: "error",
        text: "Seluruh 6 slot Family Pack sudah penuh.",
      });
      return;
    }

    setInviting(true);
    try {
      const res = await inviteFamilyMemberViaApi(clean);
      if (!res.ok || !res.status) {
        setNotice({
          type: "error",
          text: res.error || "Gagal mengundang anggota Family Pack.",
        });
        return;
      }
      setStatus(res.status);
      onStatusResolved?.(res.status);
      setInviteEmail("");
      setNotice({
        type: "success",
        text:
          res.message ||
          `Email ${clean} berhasil ditambahkan ke Family Pack.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi gangguan saat mengundang anggota.",
      });
    } finally {
      setInviting(false);
    }
  };

  const handleConfirmRemove = async (memberEmail: string) => {
    setNotice(null);
    setRemovingEmail(memberEmail);
    try {
      const res = await removeFamilyMemberViaApi(memberEmail);
      if (!res.ok || !res.status) {
        setNotice({
          type: "error",
          text: res.error || "Gagal mengeluarkan anggota dari Family Pack.",
        });
        return;
      }
      setStatus(res.status);
      onStatusResolved?.(res.status);
      setConfirmRemoveEmail(null);
      setNotice({
        type: "success",
        text:
          res.message ||
          `Anggota ${memberEmail} telah dikeluarkan dan slot kembali tersedia.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengeluarkan anggota.",
      });
    } finally {
      setRemovingEmail(null);
    }
  };

  return (
    <section
      aria-label="Kelola Family Pack"
      className="rounded-3xl border border-emerald-200 bg-white p-5 sm:p-7 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                Kelola Family Pack
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-extrabold">
                <Crown className="w-3 h-3 text-amber-300" />
                <span>Family Master</span>
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Undang hingga 5 anggota via email untuk langsung mendapatkan akses{" "}
              <span className="font-bold text-slate-800">PREMIUM</span> otomatis tanpa konfirmasi admin.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1 shrink-0">
          <div className="text-left sm:text-right">
            <p className="text-xs font-extrabold text-emerald-700 tabular-nums">
              Sisa {status.remainingDays} hari aktif
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Berlaku s/d {formatShortDateMsId(status.expiresAtMs)}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadStatus()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-600 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Slot Usage & Replacement Quota */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-slate-900 tabular-nums">
            Slot Terpakai: {status.usedSlots} / {status.maxSlots} Akun
          </span>
          <span className="font-semibold text-slate-600 tabular-nums">
            Kuota ganti anggota: {status.replacementsRemaining} / {status.maxReplacementsPerCycle} tersisa bulan ini
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${slotPercent}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-500">
          1 akun Master + maksimal {status.maxMemberSlots} anggota. Masa aktif anggota mengikuti tanggal berakhir paket Master.
        </p>
      </div>

      {/* Notice */}
      {notice && (
        <div
          role="status"
          className={`rounded-2xl border p-3.5 text-xs font-medium flex items-start gap-2.5 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{notice.text}</span>
        </div>
      )}

      {/* Invite Email Form */}
      {canInviteMore ? (
        <form onSubmit={handleInviteSubmit} className="space-y-2">
          <label
            htmlFor="family-invite-email"
            className="block text-xs font-bold text-slate-700"
          >
            Undang Anggota Baru via Email
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="family-invite-email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              disabled={inviting}
              placeholder="contoh: anggota@gmail.com"
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={inviting}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              {inviting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MailPlus className="w-4 h-4" />
              )}
              <span>
                {inviting ? "Memproses..." : "Undang & Aktifkan Premium"}
              </span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Jika email sudah terdaftar di Superlingo, status PREMIUM aktif seketika. Jika belum, status otomatis aktif begitu anggota mendaftar atau login dengan email tersebut.
          </p>
        </form>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          Seluruh 6 slot akun Family Pack sudah terpakai. Keluarkan salah satu anggota terlebih dahulu jika ingin mengundang email baru.
        </div>
      )}

      {/* Roster List */}
      <div className="space-y-2.5">
        <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
          Daftar Akun di Family Pack ({status.usedSlots}/{status.maxSlots})
        </p>

        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          {/* Master Slot */}
          <div className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-emerald-50/40">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 break-all">
                  {status.masterEmail || userEmail || "-"}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Family Master · Pengelola Paket
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 self-start sm:self-center px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shrink-0">
              <Crown className="w-3 h-3 text-amber-300" />
              <span>Aktif</span>
            </span>
          </div>

          {/* Member Slots */}
          {status.members.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              Belum ada anggota yang diundang. Masukkan email anggota di atas untuk mengisi sisa {status.maxMemberSlots} slot.
            </div>
          ) : (
            status.members.map((member) => {
              const isRemoving = removingEmail === member.email;
              const isConfirming = confirmRemoveEmail === member.email;
              const replacementExhausted = status.replacementsRemaining <= 0;

              return (
                <div
                  key={member.email}
                  className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 break-all">
                        {member.email}
                      </p>
                      {member.status === "active" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Aktif Premium</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>Menunggu Pendaftaran</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Diundang {formatShortDateMsId(member.invitedAtMs)}
                      {member.status === "pending"
                        ? " · Otomatis aktif saat anggota daftar/login dengan email ini"
                        : ` · Berlaku s/d ${formatShortDateMsId(status.expiresAtMs)}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => void handleConfirmRemove(member.email)}
                          className="min-h-[34px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isRemoving && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>Ya, Keluarkan</span>
                        </button>
                        <button
                          type="button"
                          disabled={isRemoving}
                          onClick={() => setConfirmRemoveEmail(null)}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(removingEmail) || replacementExhausted}
                        onClick={() => setConfirmRemoveEmail(member.email)}
                        title={
                          replacementExhausted
                            ? "Batas 2x ganti anggota per siklus bulanan sudah tercapai"
                            : `Keluarkan ${member.email} dari Family Pack`
                        }
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 disabled:cursor-not-allowed text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>Keluarkan Anggota</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {status.replacementsRemaining <= 0 && status.members.length > 0 && (
          <p className="text-[11px] font-medium text-amber-700">
            Kuota keluarkan/ganti anggota bulan ini (2/2) sudah habis. Kuota akan di-reset otomatis saat paket Family Pack diperpanjang.
          </p>
        )}
      </div>
    </section>
  );
}
