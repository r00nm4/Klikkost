"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
  XCircle,
} from "lucide-react";
import MediaUploader from "@/components/media/MediaUploader";
import Modal from "@/components/ui/Modal";
import AccountLogoutButton from "@/components/account/AccountLogoutButton";
import { formatRupiah } from "@/utils/formatRupiah";
import { KLIKKOST_ADMIN_WA } from "@/utils/kostHelpers";

export type OwnerProfileData = {
  id: string;
  email: string;
  fullName: string;
  phoneWhatsApp: string | null;
  role: "OWNER" | "ADMIN" | "STUDENT";
  verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
  rejectionNote: string | null;
};

export type OwnerKostItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  type: "PUTRA" | "PUTRI" | "CAMPUR";
  area: "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA";
  address: string;
  latitude: number;
  longitude: number;
  distanceToUnnesMeters: number;
  nearestFaculty: string | null;
  priceMonthly: number;
  isAllIn: boolean;
  availableRooms: number;
  roomSize: string;
  deposit: number | null;
  electricityInfo: string | null;
  waterInfo: string | null;
  wifiInfo: string | null;
  facilities: string[];
  rules: string[];
  photos: string[];
  tier: "REGULER" | "VERIFIED";
  publishStatus: "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "ARCHIVED";
};

const FACILITY_OPTIONS = [
  "AC",
  "KM Dalam",
  "Kasur",
  "Lemari",
  "Meja Belajar",
  "Kipas Angin",
  "WiFi",
  "Parkir Motor",
  "Dapur",
  "Jemuran",
  "CCTV",
  "Laundry",
];

const FACULTY_OPTIONS = ["FMIPA", "FT", "FEB", "FIPP", "FBS", "FISIP", "FIK", "FH"];

const AREA_PRESETS: Record<
  "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA",
  { label: string; lat: number; lng: number }
> = {
  SEKARAN: { label: "Sekaran", lat: -7.0518, lng: 110.3915 },
  BANARAN: { label: "Banaran", lat: -7.0542, lng: 110.3926 },
  PATEMON: { label: "Patemon", lat: -7.0522, lng: 110.3945 },
  LAINNYA: { label: "Lainnya (Sekitar UNNES)", lat: -7.053, lng: 110.3935 },
};

const publishStatusBadge: Record<
  OwnerKostItem["publishStatus"],
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "border-slate-200/80 bg-white/80 text-slate-700",
  },
  PENDING_REVIEW: {
    label: "Menunggu Review",
    className: "border-amber-300/80 bg-amber-50/90 text-amber-800",
  },
  PUBLISHED: {
    label: "Tayang",
    className: "border-emerald-500/35 bg-emerald-50/90 text-emerald-700",
  },
  ARCHIVED: {
    label: "Diarsipkan",
    className: "border-slate-300/80 bg-slate-100/90 text-slate-600",
  },
};

type KostFormState = {
  id?: string;
  name: string;
  description: string;
  type: "PUTRA" | "PUTRI" | "CAMPUR";
  area: "SEKARAN" | "BANARAN" | "PATEMON" | "LAINNYA";
  address: string;
  latitude: string;
  longitude: string;
  nearestFaculties: string[];
  priceMonthly: string;
  isAllIn: boolean;
  availableRooms: string;
  roomSize: string;
  deposit: string;
  electricityInfo: string;
  waterInfo: string;
  wifiInfo: string;
  facilities: string[];
  rulesText: string;
  photos: string[];
};

function createEmptyForm(): KostFormState {
  return {
    name: "",
    description: "",
    type: "PUTRA",
    area: "SEKARAN",
    address: "",
    latitude: "-7.0518",
    longitude: "110.3915",
    nearestFaculties: ["FMIPA", "FT"],
    priceMonthly: "650000",
    isAllIn: false,
    availableRooms: "3",
    roomSize: "3 x 3 m",
    deposit: "",
    electricityInfo: "Token terpisah",
    waterInfo: "Termasuk sewa",
    wifiInfo: "Termasuk sewa",
    facilities: ["Kasur", "Lemari", "Meja Belajar", "WiFi", "Parkir Motor"],
    rulesText:
      "Jam malam gerbang 23:00 WIB\nMenjaga kebersihan area bersama\nTamu wajib lapor pengelola",
    photos: [],
  };
}

function fromKostToForm(kost: OwnerKostItem): KostFormState {
  return {
    id: kost.id,
    name: kost.name,
    description: kost.description,
    type: kost.type,
    area: kost.area,
    address: kost.address,
    latitude: String(kost.latitude),
    longitude: String(kost.longitude),
    nearestFaculties: kost.nearestFaculty
      ? kost.nearestFaculty.split(",").map((s) => s.trim()).filter(Boolean)
      : ["FMIPA"],
    priceMonthly: String(kost.priceMonthly),
    isAllIn: kost.isAllIn,
    availableRooms: String(kost.availableRooms),
    roomSize: kost.roomSize || "3 x 3 m",
    deposit: kost.deposit !== null ? String(kost.deposit) : "",
    electricityInfo: kost.electricityInfo || "Token terpisah",
    waterInfo: kost.waterInfo || "Termasuk sewa",
    wifiInfo: kost.wifiInfo || "Termasuk sewa",
    facilities: kost.facilities,
    rulesText: kost.rules.join("\n"),
    photos: kost.photos,
  };
}

export default function OwnerDashboardClient({
  initialUser,
  initialKosts,
}: {
  initialUser: OwnerProfileData;
  initialKosts: OwnerKostItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"listings" | "profile">("listings");
  const [user, setUser] = useState(initialUser);

  // Profile form state
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [phoneWhatsApp, setPhoneWhatsApp] = useState(
    initialUser.phoneWhatsApp || ""
  );
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Kost modal form state
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<KostFormState>(createEmptyForm);
  const [kostSaving, setKostSaving] = useState(false);
  const [kostError, setKostError] = useState<string | null>(null);

  const isApprovedOwner =
    user.role === "ADMIN" || user.verificationStatus === "APPROVED";

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileFeedback(null);
    setProfileSaving(true);
    try {
      const response = await fetch("/api/owner/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phoneWhatsApp: phoneWhatsApp.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        user?: { fullName: string; phoneWhatsApp: string | null };
        message?: string;
      } | null;

      if (!response.ok || !data?.user) {
        setProfileFeedback({
          type: "error",
          text: data?.message || "Gagal menyimpan profil.",
        });
        return;
      }

      setUser((prev) => ({
        ...prev,
        fullName: data.user!.fullName,
        phoneWhatsApp: data.user!.phoneWhatsApp,
      }));
      setPhoneWhatsApp(data.user.phoneWhatsApp || "");
      setProfileFeedback({
        type: "success",
        text: "Profil pemilik kost berhasil diperbarui.",
      });
      router.refresh();
    } catch {
      setProfileFeedback({
        type: "error",
        text: "Koneksi bermasalah. Silakan coba lagi.",
      });
    } finally {
      setProfileSaving(false);
    }
  }

  function openCreateModal() {
    setKostError(null);
    setForm(createEmptyForm());
    setEditorOpen(true);
  }

  function openEditModal(kost: OwnerKostItem) {
    setKostError(null);
    setForm(fromKostToForm(kost));
    setEditorOpen(true);
  }

  function toggleArrayItem(list: string[], value: string): string[] {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  }

  async function handleSaveKost(targetStatus: "DRAFT" | "PENDING_REVIEW") {
    setKostError(null);

    if (targetStatus === "PENDING_REVIEW" && !isApprovedOwner) {
      setKostError(
        "Akun Pemilik Kost Anda masih dalam proses verifikasi oleh Admin KlikKost."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      area: form.area,
      address: form.address.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      nearestFaculty: form.nearestFaculties.join(", "),
      priceMonthly: Number(form.priceMonthly),
      isAllIn: form.isAllIn,
      availableRooms: Number(form.availableRooms),
      roomSize: form.roomSize.trim(),
      deposit: form.deposit.trim() === "" ? null : Number(form.deposit),
      electricityInfo: form.isAllIn ? "Termasuk sewa" : form.electricityInfo,
      waterInfo: form.isAllIn ? "Termasuk sewa" : form.waterInfo,
      wifiInfo: form.isAllIn ? "Termasuk sewa" : form.wifiInfo,
      facilities: form.facilities,
      rules: form.rulesText
        .split(/\r?\n/)
        .map((r) => r.trim())
        .filter(Boolean),
      photos: form.photos,
      publishStatus: targetStatus,
    };

    setKostSaving(true);
    try {
      const url = form.id
        ? `/api/owner/kosts/${form.id}`
        : "/api/owner/kosts";
      const method = form.id ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        setKostError(data?.message || "Gagal menyimpan data kost.");
        return;
      }

      setEditorOpen(false);
      router.refresh();
    } catch {
      setKostError("Terjadi gangguan jaringan saat menyimpan kost.");
    } finally {
      setKostSaving(false);
    }
  }

  function buildVerifiedRequestUrl(kost: OwnerKostItem) {
    const text = `Halo Admin KlikKost, saya ${user.fullName} pemilik "${kost.name}" (${kost.slug}) ingin mengajukan inspeksi fisik 4 pilar untuk paket KlikKost Verified. Mohon info jadwal inspeksi.`;
    return `https://wa.me/${KLIKKOST_ADMIN_WA}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Dashboard Pemilik Kost
          </p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Halo, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola profil pengelola, foto &amp; ketersediaan kamar kost Anda di sekitar UNNES.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
            >
              <ShieldCheck size={16} />
              Panel Admin
            </Link>
          )}
          <AccountLogoutButton />
        </div>
      </div>

      {/* GLASS VERIFICATION STATUS BANNER */}
      <section className="mt-6">
        {user.verificationStatus === "PENDING" ? (
          <div className="glass-card flex items-start gap-3.5 rounded-3xl border-amber-300/75 bg-amber-50/75 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Clock3 size={22} />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Akun Pemilik Kost Anda sedang dalam proses verifikasi oleh Admin KlikKost
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Tim KlikKost sedang memverifikasi identitas dan nomor WhatsApp Anda. Tombol tambah &amp; publikasi listing akan aktif otomatis setelah akun disetujui.
              </p>
            </div>
          </div>
        ) : user.verificationStatus === "REJECTED" ? (
          <div className="glass-card flex items-start gap-3.5 rounded-3xl border-rose-300/75 bg-rose-50/80 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
              <XCircle size={22} />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Verifikasi Akun Ditolak
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {user.rejectionNote ||
                  "Silakan periksa kembali kelengkapan profil & nomor WhatsApp Anda lalu hubungi Admin KlikKost."}
              </p>
            </div>
          </div>
        ) : (
          <div className="glass-card glass-verified flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Akun Pemilik Kost Terverifikasi
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Anda dapat membuat listing kost baru, mengunggah foto, dan mengajukan inspeksi KlikKost Verified.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
            >
              <Plus size={17} />
              Tambah Kost Baru
            </button>
          </div>
        )}
      </section>

      {/* TABS */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="glass-pill inline-flex rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setActiveTab("listings")}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
              activeTab === "listings"
                ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            <Building2 size={16} />
            Kelola Listing Kost ({initialKosts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
              activeTab === "profile"
                ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            <UserRound size={16} />
            Kelola Profil
          </button>
        </div>

        {!isApprovedOwner && activeTab === "listings" && (
          <button
            type="button"
            disabled
            title="Menunggu verifikasi Admin KlikKost"
            className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-4 text-sm font-semibold text-slate-400"
          >
            <Plus size={16} />
            Tambah Kost Baru (Terkunci)
          </button>
        )}
      </div>

      {/* TAB: LISTINGS */}
      {activeTab === "listings" ? (
        <section className="mt-5">
          {initialKosts.length === 0 ? (
            <div className="glass-card rounded-3xl px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50/90 text-emerald-700">
                <Building2 size={26} />
              </div>
              <h3 className="mt-4 font-heading text-lg font-bold text-slate-900">
                Belum ada listing kost
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                {isApprovedOwner
                  ? "Mulai tambahkan informasi kost Anda agar mahasiswa UNNES dapat menemukan dan menghubungi Anda."
                  : "Setelah akun disetujui Admin KlikKost, Anda dapat langsung menambahkan listing kost pertama Anda di sini."}
              </p>
              {isApprovedOwner && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700"
                >
                  <Plus size={16} />
                  Tambah Kost Baru
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {initialKosts.map((kost) => {
                const statusInfo = publishStatusBadge[kost.publishStatus];
                const isVerified = kost.tier === "VERIFIED";

                return (
                  <article
                    key={kost.id}
                    className={`glass-card flex flex-col overflow-hidden rounded-3xl p-5 ${
                      isVerified ? "glass-verified" : ""
                    }`}
                  >
                    <div className="flex gap-4">
                      <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-2xl bg-slate-200/70">
                        {kost.photos[0] ? (
                          <Image
                            src={kost.photos[0]}
                            alt={kost.name}
                            fill
                            unoptimized
                            sizes="112px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-500">
                            Tanpa foto
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                              <ShieldCheck size={11} />
                              Verified
                            </span>
                          ) : (
                            <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                              Reguler
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 truncate font-heading text-lg font-bold text-slate-900">
                          {kost.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-600">
                          <MapPin size={12} className="shrink-0 text-emerald-700" />
                          {AREA_PRESETS[kost.area].label} · {kost.availableRooms} kamar tersedia
                        </p>
                        <p className="mt-1.5 font-heading text-base font-extrabold tabular-nums text-emerald-700">
                          {formatRupiah(kost.priceMonthly)}
                          <span className="text-xs font-normal text-slate-600">/bln</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(kost)}
                          className="glass-pill inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-900"
                        >
                          <Pencil size={13} />
                          Edit Listing
                        </button>
                        {kost.publishStatus === "PUBLISHED" && (
                          <Link
                            href={`/kost/${kost.slug}`}
                            className="glass-pill inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-emerald-700"
                          >
                            Lihat
                            <ExternalLink size={13} />
                          </Link>
                        )}
                      </div>

                      {!isVerified && (
                        <a
                          href={buildVerifiedRequestUrl(kost)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white"
                        >
                          <Sparkles size={13} />
                          Ajukan KlikKost Verified
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* TAB: PROFILE */
        <section className="glass-card mt-5 rounded-3xl p-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Informasi Profil &amp; Kontak WhatsApp
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Perubahan nama dan nomor WhatsApp akan langsung disinkronkan ke seluruh listing kost milik Anda.
          </p>

          {profileFeedback && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
                profileFeedback.type === "success"
                  ? "border-emerald-300 bg-emerald-50/90 text-emerald-800"
                  : "border-rose-300 bg-rose-50/90 text-rose-800"
              }`}
            >
              {profileFeedback.type === "success" ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertTriangle size={17} />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 max-w-xl space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Email akun
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-500 opacity-75"
              />
            </div>

            <div>
              <label
                htmlFor="profile-fullname"
                className="mb-1.5 block text-xs font-semibold text-slate-900"
              >
                Nama lengkap / Pengelola
              </label>
              <input
                id="profile-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-whatsapp"
                className="mb-1.5 block text-xs font-semibold text-slate-900"
              >
                Nomor WhatsApp aktif (awalan 628...)
              </label>
              <input
                id="profile-whatsapp"
                type="tel"
                required
                value={phoneWhatsApp}
                onChange={(e) => setPhoneWhatsApp(e.target.value)}
                placeholder="6281234567890"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
              <p className="mt-1 text-xs text-slate-600">
                Contoh: 6281234567890 (tanpa spasi atau tanda +).
              </p>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:opacity-60"
            >
              {profileSaving && <Loader2 size={16} className="animate-spin" />}
              Simpan Perubahan Profil
            </button>
          </form>
        </section>
      )}

      {/* MODAL CREATE / EDIT KOST */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        subtitle={form.id ? "Perbarui Data Kost" : "Listing Kost Baru"}
        title={form.id ? `Edit ${form.name || "Kost"}` : "Tambah Kost Sekitar UNNES"}
        className="max-w-3xl"
      >
        <div className="space-y-5">
          {kostError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-300 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-800"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <span>{kostError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Nama Kost *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Kost Melati Sekaran"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Tipe Penghuni *
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as KostFormState["type"],
                  })
                }
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
              >
                <option value="PUTRA">Putra</option>
                <option value="PUTRI">Putri</option>
                <option value="CAMPUR">Campur</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Kawasan Sekitar UNNES *
              </label>
              <select
                value={form.area}
                onChange={(e) => {
                  const area = e.target.value as KostFormState["area"];
                  const preset = AREA_PRESETS[area];
                  setForm({
                    ...form,
                    area,
                    latitude: String(preset.lat),
                    longitude: String(preset.lng),
                  });
                }}
                className="glass-input h-11 w-full rounded-xl px-3 text-sm text-slate-900 outline-none"
              >
                <option value="SEKARAN">Sekaran</option>
                <option value="BANARAN">Banaran</option>
                <option value="PATEMON">Patemon</option>
                <option value="LAINNYA">Lainnya</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Alamat Lengkap *
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Gang Cempaka No. 14, Sekaran, Gunungpati"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Harga Sewa per Bulan (Rp) *
              </label>
              <input
                type="number"
                min={100000}
                step={25000}
                value={form.priceMonthly}
                onChange={(e) =>
                  setForm({ ...form, priceMonthly: e.target.value })
                }
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Kamar Tersedia *
              </label>
              <input
                type="number"
                min={0}
                value={form.availableRooms}
                onChange={(e) =>
                  setForm({ ...form, availableRooms: e.target.value })
                }
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Ukuran Kamar
              </label>
              <input
                type="text"
                value={form.roomSize}
                onChange={(e) => setForm({ ...form, roomSize: e.target.value })}
                placeholder="3 x 4 m"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Deposit (opsional, Rp)
              </label>
              <input
                type="number"
                min={0}
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: e.target.value })}
                placeholder="Kosongkan jika tanpa deposit"
                className="glass-input h-11 w-full rounded-xl px-3.5 text-sm tabular-nums text-slate-900 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-slate-900">
                <input
                  type="checkbox"
                  checked={form.isAllIn}
                  onChange={(e) =>
                    setForm({ ...form, isAllIn: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-600"
                />
                Harga All-In (sudah termasuk listrik, air, &amp; WiFi)
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-900">
                Deskripsi Kost *
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Jelaskan keunggulan lokasi, lingkungan, dan kondisi kamar..."
                className="glass-input w-full rounded-xl p-3 text-sm text-slate-900 outline-none"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-900">
              Fakultas Terdekat UNNES
            </span>
            <div className="flex flex-wrap gap-2">
              {FACULTY_OPTIONS.map((fac) => {
                const selected = form.nearestFaculties.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        nearestFaculties: toggleArrayItem(
                          form.nearestFaculties,
                          fac
                        ),
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                      selected
                        ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                        : "glass-pill text-slate-700"
                    }`}
                  >
                    {fac}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-900">
              Fasilitas Kost
            </span>
            <div className="flex flex-wrap gap-2">
              {FACILITY_OPTIONS.map((fac) => {
                const selected = form.facilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        facilities: toggleArrayItem(form.facilities, fac),
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                      selected
                        ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white focus-visible:text-white active:text-white"
                        : "glass-pill text-slate-700"
                    }`}
                  >
                    {fac}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-900">
              Peraturan Kost (1 baris = 1 poin)
            </label>
            <textarea
              rows={3}
              value={form.rulesText}
              onChange={(e) => setForm({ ...form, rulesText: e.target.value })}
              className="glass-input w-full rounded-xl p-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-900">
              Foto Kost (maks. 8 foto, unggah langsung ke Supabase Storage)
            </span>
            <MediaUploader
              mode="photos"
              value={form.photos}
              onChange={(photos) => setForm({ ...form, photos })}
              disabled={kostSaving || !isApprovedOwner}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4">
            <button
              type="button"
              disabled={kostSaving}
              onClick={() => void handleSaveKost("DRAFT")}
              className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-900 disabled:opacity-50"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="button"
              disabled={kostSaving || !isApprovedOwner}
              onClick={() => void handleSaveKost("PENDING_REVIEW")}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all duration-200 ease-out hover:bg-emerald-700 hover:text-white focus-visible:text-white active:scale-[0.97] active:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {kostSaving && <Loader2 size={16} className="animate-spin" />}
              Kirim untuk Review Admin
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
