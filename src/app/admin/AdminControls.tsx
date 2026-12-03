"use client";

import {
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Pencil,
  Power,
  ShieldCheck,
  Star,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import MediaUploader from "@/components/media/MediaUploader";
import Modal from "@/components/ui/Modal";
import { formatRupiah } from "@/utils/formatRupiah";
import { getOwnerWhatsappUrl } from "@/utils/kostHelpers";

type PendingKost = {
  id: string;
  name: string;
  ownerName: string;
  ownerWhatsapp: string;
  area: string;
  createdAt: string;
};

export type AdminKostRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  type: "PUTRA" | "PUTRI" | "CAMPUR";
  area: "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA";
  address: string;
  ownerName: string;
  ownerWhatsapp: string;
  priceMonthly: number;
  availableRooms: number;
  roomSize: string;
  isAllIn: boolean;
  nearestFaculty: string | null;
  facilities: string[];
  rules: string[];
  photos: string[];
  video360Url: string | null;
  tier: "REGULER" | "VERIFIED";
  publishStatus: "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "ARCHIVED";
  verificationStatus: string;
  isActive: boolean;
  inspectionSanitation: string | null;
  inspectionWifiSpeed: string | null;
  inspectionWaterFlow: string | null;
  inspectionLegality: string | null;
  inspectionNotes: string | null;
};

type RoomRow = {
  id: string;
  name: string;
  availableRooms: number;
  totalRooms: number;
  kost: { name: string; area: string };
};

export type AdminOwnerRow = {
  id: string;
  fullName: string;
  email: string;
  phoneWhatsApp: string | null;
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  rejectionNote: string | null;
  createdAt: string;
  ownedKosts: { id: string; name: string; area: string }[];
};

type ReviewRow = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { fullName: string };
  kost: { name: string };
};

function formatAdminDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

async function sendMutation(payload: Record<string, unknown>) {
  const response = await fetch("/api/admin/manage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json().catch(() => null)) as {
    message?: string;
  } | null;
  if (!response.ok) {
    throw new Error(result?.message || "Perubahan gagal disimpan.");
  }
}

function PublishBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PUBLISHED: "border-emerald-500/35 bg-emerald-50/90 text-emerald-700",
    PENDING_REVIEW: "border-amber-300/80 bg-amber-50/90 text-amber-800",
    DRAFT: "border-slate-200/80 bg-white/80 text-slate-700",
    ARCHIVED: "border-slate-300/80 bg-slate-100/90 text-slate-600",
  };
  const labels: Record<string, string> = {
    PUBLISHED: "Tayang",
    PENDING_REVIEW: "Menunggu Review",
    DRAFT: "Draft",
    ARCHIVED: "Diarsipkan",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] ?? "border-slate-200 bg-white text-slate-700"
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}

function OwnerStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    APPROVED: "border-emerald-500/35 bg-emerald-50/90 text-emerald-700",
    PENDING: "border-amber-300/80 bg-amber-50/90 text-amber-800",
    REJECTED: "border-rose-300/80 bg-rose-50/90 text-rose-700",
  };
  const labels: Record<string, string> = {
    APPROVED: "Terverifikasi",
    PENDING: "Menunggu",
    REJECTED: "Ditolak",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] ?? "border-slate-200 bg-white text-slate-700"
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function OwnerVerificationList({ owners }: { owners: AdminOwnerRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [rejectingOwner, setRejectingOwner] = useState<AdminOwnerRow | null>(null);
  const [rejectionNote, setRejectionNote] = useState("");
  const [error, setError] = useState("");

  async function approveOwner(owner: AdminOwnerRow) {
    setError("");
    setBusyId(owner.id);
    try {
      await sendMutation({
        action: "ownerVerification",
        userId: owner.id,
        status: "APPROVED",
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyetujui akun.");
    } finally {
      setBusyId("");
    }
  }

  async function confirmReject() {
    if (!rejectingOwner) return;
    setError("");
    setBusyId(rejectingOwner.id);
    try {
      await sendMutation({
        action: "ownerVerification",
        userId: rejectingOwner.id,
        status: "REJECTED",
        rejectionNote:
          rejectionNote.trim() ||
          "Data pemilik atau nomor WhatsApp belum valid.",
      });
      setRejectingOwner(null);
      setRejectionNote("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menolak akun.");
    } finally {
      setBusyId("");
    }
  }

  if (!owners.length) {
    return <EmptyMessage message="Belum ada akun pemilik kost terdaftar." />;
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {owners.map((owner) => (
          <article key={owner.id} className="glass-card flex flex-col rounded-3xl p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate font-heading text-base font-bold text-slate-900">
                  {owner.fullName}
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {owner.email}
                </p>
              </div>
              <OwnerStatusBadge status={owner.verificationStatus} />
            </div>

            <div className="mt-3 space-y-1 text-xs text-slate-600">
              <p>
                WhatsApp:{" "}
                <strong className="tabular-nums text-slate-900">
                  {owner.phoneWhatsApp || "Belum diisi"}
                </strong>
              </p>
              <p>Terdaftar: {formatAdminDate(owner.createdAt)}</p>
              <p>
                Listing terhubung:{" "}
                <strong className="text-slate-900">
                  {owner.ownedKosts.length} kost
                </strong>
              </p>
            </div>

            {owner.verificationStatus === "REJECTED" && owner.rejectionNote && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50/85 px-3 py-2 text-xs text-rose-800">
                Alasan: {owner.rejectionNote}
              </p>
            )}

            <div className="mt-auto flex flex-wrap gap-2 pt-4">
              {owner.verificationStatus !== "APPROVED" && (
                <button
                  type="button"
                  disabled={busyId === owner.id}
                  onClick={() => void approveOwner(owner)}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
                >
                  <CheckCircle2 size={14} />
                  Setujui (Approved)
                </button>
              )}
              {owner.verificationStatus !== "REJECTED" && (
                <button
                  type="button"
                  disabled={busyId === owner.id}
                  onClick={() => {
                    setRejectingOwner(owner);
                    setRejectionNote(owner.rejectionNote || "");
                  }}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >
                  <XCircle size={14} />
                  Tolak
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      <Modal
        open={Boolean(rejectingOwner)}
        onClose={() => setRejectingOwner(null)}
        subtitle="Verifikasi Pemilik Kost"
        title={`Tolak Akun ${rejectingOwner?.fullName ?? ""}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Berikan catatan singkat agar pemilik kost tahu bagian mana yang perlu diperbaiki.
          </p>
          <textarea
            rows={3}
            value={rejectionNote}
            onChange={(e) => setRejectionNote(e.target.value)}
            placeholder="Contoh: Nomor WhatsApp tidak aktif / nama pengelola belum jelas."
            className="glass-input w-full rounded-xl p-3 text-sm text-slate-900 outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectingOwner(null)}
              className="glass-pill min-h-10 rounded-xl px-4 text-xs font-semibold text-slate-900"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busyId !== ""}
              onClick={() => void confirmReject()}
              className="min-h-10 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              Konfirmasi Tolak
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function ApprovalQueue({ kosts }: { kosts: PendingKost[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function update(
    kost: PendingKost,
    publishStatus: "PUBLISHED" | "ARCHIVED"
  ) {
    if (
      publishStatus === "ARCHIVED" &&
      !window.confirm(`Arsipkan pengajuan "${kost.name}"?`)
    ) {
      return;
    }
    setError("");
    setBusyId(kost.id);
    try {
      await sendMutation({
        action: "publishStatus",
        kostId: kost.id,
        publishStatus,
      });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!kosts.length) {
    return <EmptyMessage message="Tidak ada listing yang menunggu review." />;
  }

  return (
    <div className="space-y-3.5">
      {error && <ErrorMessage message={error} />}
      {kosts.map((kost) => (
        <article
          key={kost.id}
          className="glass-card rounded-2xl p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-base font-bold text-slate-900">
                  {kost.name}
                </h3>
                <PublishBadge status="PENDING_REVIEW" />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {kost.area} · Pemilik:{" "}
                <span className="font-semibold text-slate-900">
                  {kost.ownerName}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Masuk {formatAdminDate(kost.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={getOwnerWhatsappUrl(kost.ownerWhatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-pill inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-slate-900"
              >
                <MessageCircle size={15} className="text-emerald-700" />
                Chat Pemilik
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                disabled={busyId === kost.id}
                onClick={() => void update(kost, "ARCHIVED")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <X size={15} />
                Tolak / Arsip
              </button>
              <button
                type="button"
                disabled={busyId === kost.id}
                onClick={() => void update(kost, "PUBLISHED")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
              >
                <Check size={15} />
                Setujui &amp; Tayangkan
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function KostManagement({
  kosts,
  initialQuery = "",
}: {
  kosts: AdminKostRow[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<AdminKostRow | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const filtered = kosts.filter((kost) => {
    const matchesText = `${kost.name} ${kost.area} ${kost.ownerName}`
      .toLowerCase()
      .includes(query.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || kost.publishStatus === statusFilter;
    const matchesTier = tierFilter === "ALL" || kost.tier === tierFilter;
    return matchesText && matchesStatus && matchesTier;
  });

  async function togglePublish(kost: AdminKostRow) {
    setError("");
    setBusyId(kost.id);
    const nextStatus =
      kost.publishStatus === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED";
    try {
      await sendMutation({
        action: "publishStatus",
        kostId: kost.id,
        publishStatus: nextStatus,
      });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  async function saveEdit() {
    if (!editing) return;
    setError("");
    setSavingEdit(true);
    try {
      await sendMutation({
        action: "updateKost",
        kostId: editing.id,
        name: editing.name,
        description: editing.description,
        address: editing.address,
        type: editing.type,
        area: editing.area,
        priceMonthly: Number(editing.priceMonthly),
        availableRooms: Number(editing.availableRooms),
        roomSize: editing.roomSize,
        isAllIn: editing.isAllIn,
        ownerName: editing.ownerName,
        ownerWhatsapp: editing.ownerWhatsapp,
        publishStatus: editing.publishStatus,
        photos: editing.photos,
        facilities: editing.facilities,
        rules: editing.rules,
      });
      setEditing(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan kost.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama kost, area, atau pemilik..."
          aria-label="Cari nama kost atau area"
          className="glass-input h-11 flex-1 rounded-xl px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-500"
        />
        <select
          value={tierFilter}
          onChange={(event) => setTierFilter(event.target.value)}
          aria-label="Filter tier kost"
          className="glass-input h-11 rounded-xl px-3.5 text-sm font-medium text-slate-900 outline-none"
        >
          <option value="ALL">Semua Tier</option>
          <option value="VERIFIED">KlikKost Verified</option>
          <option value="REGULER">Listing Reguler</option>
        </select>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter status publikasi"
          className="glass-input h-11 rounded-xl px-3.5 text-sm font-medium text-slate-900 outline-none"
        >
          <option value="ALL">Semua Status</option>
          <option value="PUBLISHED">Tayang (Published)</option>
          <option value="PENDING_REVIEW">Menunggu Review</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Diarsipkan</option>
        </select>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="glass-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200/70 bg-white/60 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Kost</th>
                <th className="px-5 py-3.5">Pemilik</th>
                <th className="px-5 py-3.5">Harga / Kamar</th>
                <th className="px-5 py-3.5">Tier</th>
                <th className="px-5 py-3.5">Publikasi</th>
                <th className="px-5 py-3.5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {filtered.map((kost) => (
                <tr key={kost.id} className="transition hover:bg-white/65">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{kost.name}</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {kost.area} · {kost.type}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <p className="font-medium text-slate-900">{kost.ownerName}</p>
                    <p className="text-xs tabular-nums">{kost.ownerWhatsapp}</p>
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    <p className="font-bold text-slate-900">
                      {formatRupiah(kost.priceMonthly)}
                    </p>
                    <p className="text-xs text-slate-600">
                      Sisa {kost.availableRooms} kamar
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    {kost.tier === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-50/90 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        <ShieldCheck size={12} />
                        Verified
                      </span>
                    ) : (
                      <span className="glass-pill inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        Reguler
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <PublishBadge status={kost.publishStatus} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(kost)}
                        className="glass-pill inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-900"
                      >
                        <Pencil size={13} />
                        Edit &amp; Foto
                      </button>
                      <button
                        type="button"
                        disabled={busyId === kost.id}
                        onClick={() => void togglePublish(kost)}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-50 ${
                          kost.publishStatus === "PUBLISHED"
                            ? "border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100"
                            : "border-emerald-300 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <Power size={13} />
                        {kost.publishStatus === "PUBLISHED"
                          ? "Arsipkan"
                          : "Tayangkan"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-600"
                  >
                    Tidak ada kost yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL EDIT KOST OLEH ADMIN */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        subtitle="Manajemen Listing Admin"
        title={editing ? `Edit ${editing.name}` : "Edit Kost"}
        className="max-w-3xl"
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Nama Kost
                </label>
                <input
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Status Publikasi
                </label>
                <select
                  value={editing.publishStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      publishStatus: e.target
                        .value as AdminKostRow["publishStatus"],
                    })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
                >
                  <option value="PUBLISHED">Tayang (PUBLISHED)</option>
                  <option value="PENDING_REVIEW">Menunggu Review</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Arsip (ARCHIVED)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Area
                </label>
                <select
                  value={editing.area}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      area: e.target.value as AdminKostRow["area"],
                    })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
                >
                  <option value="SEKARAN">Sekaran</option>
                  <option value="BANARAN">Banaran</option>
                  <option value="PATEMON">Patemon</option>
                  <option value="LAINNYA">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Harga Bulanan (Rp)
                </label>
                <input
                  type="number"
                  value={editing.priceMonthly}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      priceMonthly: Number(e.target.value),
                    })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm tabular-nums text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Kamar Tersedia
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.availableRooms}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      availableRooms: Number(e.target.value),
                    })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm tabular-nums text-slate-900 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Alamat
                </label>
                <input
                  value={editing.address}
                  onChange={(e) =>
                    setEditing({ ...editing, address: e.target.value })
                  }
                  className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-900">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="glass-input w-full rounded-xl p-3 text-sm text-slate-900 outline-none"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-900">
                Foto Kost (Supabase Storage)
              </span>
              <MediaUploader
                mode="photos"
                value={editing.photos}
                onChange={(photos) => setEditing({ ...editing, photos })}
                disabled={savingEdit}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200/70 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="glass-pill min-h-10 rounded-xl px-4 text-xs font-semibold text-slate-900"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => void saveEdit()}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
              >
                {savingEdit && <Loader2 size={14} className="animate-spin" />}
                Simpan Perubahan
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function VerifiedInspectionPanel({ kosts }: { kosts: AdminKostRow[] }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(kosts[0]?.id ?? "");
  const selected = kosts.find((k) => k.id === selectedId) ?? kosts[0];

  const [tier, setTier] = useState<"REGULER" | "VERIFIED">(
    selected?.tier ?? "VERIFIED"
  );
  const [sanitation, setSanitation] = useState(
    selected?.inspectionSanitation ??
      "Lolos • Kamar mandi bersih, sirkulasi udara & pencahayaan baik"
  );
  const [wifiSpeed, setWifiSpeed] = useState(
    selected?.inspectionWifiSpeed ?? "35 Mbps (Speedtest langsung di kamar)"
  );
  const [waterFlow, setWaterFlow] = useState(
    selected?.inspectionWaterFlow ?? "Lancar 24 jam, air jernih tidak berbau"
  );
  const [legality, setLegality] = useState(
    selected?.inspectionLegality ??
      `Terverifikasi pengelola resmi (${selected?.ownerName ?? "Pemilik"})`
  );
  const [notes, setNotes] = useState(selected?.inspectionNotes ?? "");
  const [video360Url, setVideo360Url] = useState<string | null>(
    selected?.video360Url ?? null
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function selectKost(nextId: string) {
    setSelectedId(nextId);
    setFeedback(null);
    const next = kosts.find((k) => k.id === nextId);
    if (!next) return;
    setTier(next.tier === "VERIFIED" ? "VERIFIED" : "VERIFIED");
    setSanitation(
      next.inspectionSanitation ??
        "Lolos • Kamar mandi bersih, sirkulasi udara & pencahayaan baik"
    );
    setWifiSpeed(
      next.inspectionWifiSpeed ?? "35 Mbps (Speedtest langsung di kamar)"
    );
    setWaterFlow(
      next.inspectionWaterFlow ?? "Lancar 24 jam, air jernih tidak berbau"
    );
    setLegality(
      next.inspectionLegality ??
        `Terverifikasi pengelola resmi (${next.ownerName})`
    );
    setNotes(next.inspectionNotes ?? "");
    setVideo360Url(next.video360Url ?? null);
  }

  async function saveInspection() {
    if (!selected) return;
    setFeedback(null);
    setSaving(true);
    try {
      await sendMutation({
        action: "verifyInspection",
        kostId: selected.id,
        tier,
        inspectionSanitation: sanitation,
        inspectionWifiSpeed: wifiSpeed,
        inspectionWaterFlow: waterFlow,
        inspectionLegality: legality,
        inspectionNotes: notes,
        video360Url,
      });
      setFeedback({
        type: "success",
        text: `Inspeksi 4 Pilar untuk "${selected.name}" berhasil disimpan (${tier}).`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan inspeksi.",
      });
    } finally {
      setSaving(false);
    }
  }

  if (!kosts.length) {
    return <EmptyMessage message="Belum ada kost untuk diinspeksi." />;
  }

  return (
    <section className="glass-card glass-verified rounded-3xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50/90 px-3 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck size={14} />
            Panel Inspeksi 4 Pilar &amp; Video 360°
          </span>
          <h2 className="mt-2 font-heading text-xl font-bold text-slate-900">
            Verifikasi KlikKost Verified
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pilih kost, isi hasil 4 pilar inspeksi lapangan, unggah video 360° walkthrough ke Supabase Storage, lalu terbitkan status Verified.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50/90 text-emerald-800"
              : "border-rose-300 bg-rose-50/90 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Pilih Kost yang Diinspeksi
            </label>
            <select
              value={selected?.id ?? ""}
              onChange={(e) => selectKost(e.target.value)}
              className="glass-input h-11 w-full rounded-xl px-3.5 text-sm font-semibold text-slate-900 outline-none"
            >
              {kosts.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} ({k.tier}) — {k.area}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Tier Listing
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTier("VERIFIED")}
                className={`min-h-11 rounded-xl border px-3 text-xs font-bold transition-all duration-200 ease-out active:scale-[0.97] ${
                  tier === "VERIFIED"
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-700"
                }`}
              >
                KlikKost Verified
              </button>
              <button
                type="button"
                onClick={() => setTier("REGULER")}
                className={`min-h-11 rounded-xl border px-3 text-xs font-bold transition-all duration-200 ease-out active:scale-[0.97] ${
                  tier === "REGULER"
                    ? "border-slate-900 bg-slate-900 text-white shadow-xs hover:bg-slate-800 hover:text-white focus-visible:text-white active:text-white"
                    : "glass-pill text-slate-700"
                }`}
              >
                Listing Reguler
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Pilar 1 — Sanitasi &amp; Kondisi Fisik *
            </label>
            <input
              type="text"
              value={sanitation}
              onChange={(e) => setSanitation(e.target.value)}
              placeholder="Lulus • Kamar mandi bersih, sirkulasi baik"
              className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Pilar 2a — Speedtest WiFi *
            </label>
            <input
              type="text"
              value={wifiSpeed}
              onChange={(e) => setWifiSpeed(e.target.value)}
              placeholder="45 Mbps (Speedtest langsung di kamar)"
              className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Pilar 2b — Aliran &amp; Kualitas Air *
            </label>
            <input
              type="text"
              value={waterFlow}
              onChange={(e) => setWaterFlow(e.target.value)}
              placeholder="Lancar 24 jam, air jernih tidak berbau"
              className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Pilar 3 — Legalitas Pengelola *
            </label>
            <input
              type="text"
              value={legality}
              onChange={(e) => setLegality(e.target.value)}
              placeholder="Terverifikasi pengelola resmi & KTP/izin domisili"
              className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Catatan Inspeksi Tambahan
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opsional: catatan detail kunjungan lapangan..."
              className="glass-input w-full rounded-xl p-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-900">
              Pilar 4 — Video 360° Walkthrough (Khusus Verified)
            </span>
            <MediaUploader
              mode="video360"
              value={video360Url}
              onChange={setVideo360Url}
              disabled={saving}
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void saveInspection()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-50"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            Simpan Laporan Inspeksi &amp; Status Tier
          </button>
        </div>
      </div>
    </section>
  );
}

export function RoomAvailability({ rooms }: { rooms: RoomRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      rooms.map((room) => [room.id, String(room.availableRooms)])
    )
  );
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function save(room: RoomRow, value = values[room.id]) {
    const availableRooms = Number(value);
    if (
      !Number.isSafeInteger(availableRooms) ||
      availableRooms < 0 ||
      availableRooms > room.totalRooms
    ) {
      setError(
        `Jumlah tersedia untuk ${room.name} harus antara 0 dan ${room.totalRooms}.`
      );
      return;
    }
    setError("");
    setBusyId(room.id);
    try {
      await sendMutation({
        action: "availability",
        roomTypeId: room.id,
        availableRooms,
      });
      router.refresh();
    } catch (reason) {
      setValues((current) => ({
        ...current,
        [room.id]: String(room.availableRooms),
      }));
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!rooms.length) {
    return <EmptyMessage message="Belum ada data tipe kamar." />;
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}
      <div className="glass-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200/70 bg-white/60 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Kost / Area</th>
                <th className="px-5 py-3.5">Tipe Kamar</th>
                <th className="px-5 py-3.5">Ketersediaan</th>
                <th className="px-5 py-3.5">Jumlah tersedia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {rooms.map((room) => {
                const available =
                  Number(values[room.id] ?? room.availableRooms) > 0;
                return (
                  <tr key={room.id} className="transition hover:bg-white/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {room.kost.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {room.kost.area}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {room.name}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        disabled={busyId === room.id}
                        onClick={() => {
                          const next = available
                            ? 0
                            : Math.min(1, room.totalRooms);
                          setValues((current) => ({
                            ...current,
                            [room.id]: String(next),
                          }));
                          void save(room, String(next));
                        }}
                        className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold transition disabled:opacity-50 ${
                          available
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                        }`}
                      >
                        {available ? <Check size={14} /> : <X size={14} />}
                        {available ? "Tersedia" : "Penuh"}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={room.totalRooms}
                          value={values[room.id] ?? room.availableRooms}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [room.id]: event.target.value,
                            }))
                          }
                          onBlur={() => {
                            if (
                              Number(values[room.id]) !== room.availableRooms
                            ) {
                              void save(room);
                            }
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void save(room);
                          }}
                          aria-label={`Jumlah kamar tersedia untuk ${room.kost.name} ${room.name}`}
                          className="glass-input h-9 w-20 rounded-xl px-2 text-center font-semibold tabular-nums text-slate-900 outline-none"
                        />
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-700">
                          / {room.totalRooms}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === room.id}
                          onClick={() => void save(room)}
                          className="rounded-xl p-2 text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                          aria-label="Simpan ketersediaan"
                        >
                          <Check size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function OwnerKostAssignments({
  kosts,
  owners,
}: {
  kosts: { id: string; name: string; ownerName: string; area: string; ownerId: string | null }[];
  owners: { id: string; fullName: string; email: string }[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function assign(kostId: string, ownerId: string) {
    setError("");
    setBusyId(kostId);
    try {
      await sendMutation({
        action: "owner",
        kostId,
        ownerId: ownerId || null,
      });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!kosts.length) {
    return <EmptyMessage message="Belum ada data kost untuk dihubungkan." />;
  }
  if (!owners.length) {
    return <EmptyMessage message="Belum ada akun dengan role pemilik." />;
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}
      <div className="glass-card overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200/70 bg-white/60 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Kost</th>
                <th className="px-5 py-3.5">Kontak pemilik</th>
                <th className="px-5 py-3.5">Akun pemilik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60">
              {kosts.map((kost) => (
                <tr key={kost.id} className="transition hover:bg-white/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{kost.name}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{kost.area}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{kost.ownerName}</td>
                  <td className="px-5 py-4">
                    <select
                      value={kost.ownerId ?? ""}
                      disabled={busyId === kost.id}
                      onChange={(event) => void assign(kost.id, event.target.value)}
                      aria-label={`Hubungkan akun pemilik untuk ${kost.name}`}
                      className="glass-input h-10 w-full max-w-sm rounded-xl px-3 text-sm text-slate-900 outline-none disabled:opacity-50"
                    >
                      <option value="">Belum terhubung</option>
                      {owners.map((owner) => (
                        <option key={owner.id} value={owner.id}>
                          {owner.fullName} · {owner.email}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReviewManagement({ reviews }: { reviews: ReviewRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function remove(review: ReviewRow) {
    if (
      !window.confirm(
        `Hapus ulasan untuk "${review.kost.name}" dari ${review.user.fullName}?`
      )
    ) {
      return;
    }
    setError("");
    setBusyId(review.id);
    try {
      await sendMutation({ action: "deleteReview", reviewId: review.id });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Ulasan gagal dihapus."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!reviews.length) return <EmptyMessage message="Belum ada ulasan." />;

  return (
    <div className="space-y-3.5">
      {error && <ErrorMessage message={error} />}
      {reviews.map((review) => (
        <article key={review.id} className="glass-card rounded-2xl p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                {review.kost.name}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Oleh{" "}
                <span className="font-semibold text-slate-900">
                  {review.user.fullName}
                </span>{" "}
                · {formatAdminDate(review.createdAt)}
              </p>
              <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200/70">
                <Star size={14} fill="currentColor" /> {review.rating} / 5
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {review.comment}
              </p>
            </div>
            <button
              type="button"
              disabled={busyId === review.id}
              onClick={() => void remove(review)}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <X size={15} /> Hapus ulasan
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

export function EmptyMessage({ message }: { message: string }) {
  return (
    <div className="glass-card rounded-3xl border-dashed px-6 py-12 text-center text-sm text-slate-600">
      {message}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-medium text-rose-700"
    >
      {message}
    </p>
  );
}
