import { NextResponse } from "next/server";
import {
  KostArea,
  KostGender,
  KostTier,
  PublishStatus,
  VerificationStatus,
} from "@prisma/client";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "kost"}-${suffix}`;
}

function calcDistanceToGate(lat: number, lng: number): number {
  const gateLat = -7.0507;
  const gateLng = 110.3924;
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat - gateLat);
  const dLon = toRad(lng - gateLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(gateLat)) * Math.cos(toRad(lat)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 1.25);
}

function parseKostPayload(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const type =
    input.type === "PUTRA" || input.type === "PUTRI" || input.type === "CAMPUR"
      ? (input.type as KostGender)
      : null;
  const area =
    input.area === "SEKARAN" ||
    input.area === "BANARAN" ||
    input.area === "PATEMON" ||
    input.area === "LAINNYA"
      ? (input.area as KostArea)
      : KostArea.SEKARAN;

  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  const priceMonthly = Number(input.priceMonthly);
  const availableRooms = Number(input.availableRooms);
  const isAllIn = Boolean(input.isAllIn);
  const roomSize =
    typeof input.roomSize === "string" && input.roomSize.trim()
      ? input.roomSize.trim()
      : "3 x 3 m";
  const nearestFaculty =
    typeof input.nearestFaculty === "string"
      ? input.nearestFaculty.trim()
      : null;

  const deposit =
    input.deposit === null || input.deposit === undefined || input.deposit === ""
      ? null
      : Number(input.deposit);

  const facilities = Array.isArray(input.facilities)
    ? input.facilities
        .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
        .map((f) => f.trim())
    : [];

  const rules = Array.isArray(input.rules)
    ? input.rules
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
        .map((r) => r.trim())
    : [];

  const photos = Array.isArray(input.photos)
    ? input.photos
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .slice(0, 8)
    : [];

  const requestedStatus =
    input.publishStatus === "PENDING_REVIEW"
      ? PublishStatus.PENDING_REVIEW
      : PublishStatus.DRAFT;

  if (
    !name ||
    !description ||
    !address ||
    !type ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(priceMonthly) ||
    priceMonthly < 100000 ||
    !Number.isInteger(availableRooms) ||
    availableRooms < 0
  ) {
    return null;
  }

  return {
    name,
    description,
    address,
    type,
    area,
    latitude,
    longitude,
    distanceToUnnesMeters:
      typeof input.distanceToUnnesMeters === "number" &&
      input.distanceToUnnesMeters > 0
        ? Math.round(input.distanceToUnnesMeters)
        : calcDistanceToGate(latitude, longitude),
    nearestFaculty,
    priceMonthly: Math.round(priceMonthly),
    isAllIn,
    availableRooms,
    roomSize,
    deposit:
      deposit !== null && Number.isFinite(deposit) && deposit >= 0
        ? Math.round(deposit)
        : null,
    electricityInfo:
      typeof input.electricityInfo === "string"
        ? input.electricityInfo
        : isAllIn
        ? "Termasuk sewa"
        : "Token terpisah",
    waterInfo:
      typeof input.waterInfo === "string"
        ? input.waterInfo
        : isAllIn
        ? "Termasuk sewa"
        : "Termasuk sewa",
    wifiInfo:
      typeof input.wifiInfo === "string"
        ? input.wifiInfo
        : facilities.some((f) => f.toLowerCase().includes("wifi"))
        ? "Termasuk sewa"
        : "Terpisah",
    facilities,
    rules,
    photos,
    publishStatus: requestedStatus,
  };
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { message: "Sesi tidak ditemukan." },
      { status: 401 }
    );
  }

  if (user.role === "OWNER" && user.verificationStatus !== "APPROVED") {
    return NextResponse.json(
      {
        message:
          "Akun Pemilik Kost Anda masih menunggu verifikasi Admin sebelum dapat membuat listing.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = parseKostPayload(body);
  if (!parsed) {
    return NextResponse.json(
      {
        message:
          "Mohon lengkapi nama kost, deskripsi, alamat, tipe, koordinat, harga minimal Rp100.000, dan jumlah kamar.",
      },
      { status: 400 }
    );
  }

  try {
    const slug = slugify(parsed.name);
    const created = await prisma.kost.create({
      data: {
        slug,
        name: parsed.name,
        description: parsed.description,
        type: parsed.type,
        area: parsed.area,
        address: parsed.address,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        distanceToUnnesMeters: parsed.distanceToUnnesMeters,
        nearestFaculty: parsed.nearestFaculty,
        priceMonthly: parsed.priceMonthly,
        isAllIn: parsed.isAllIn,
        availableRooms: parsed.availableRooms,
        roomSize: parsed.roomSize,
        deposit: parsed.deposit,
        electricityInfo: parsed.electricityInfo,
        waterInfo: parsed.waterInfo,
        wifiInfo: parsed.wifiInfo,
        facilities: parsed.facilities,
        rules: parsed.rules,
        photos: parsed.photos,
        tier: KostTier.REGULER,
        publishStatus: parsed.publishStatus,
        verificationStatus: VerificationStatus.PENDING,
        minPrice: parsed.priceMonthly,
        totalAvailableRoom: parsed.availableRooms,
        ownerId: user.id,
        ownerName: user.fullName,
        ownerWhatsapp: user.phoneWhatsApp || "6281234567890",
        isActive: false,
        roomTypes: {
          create: {
            name: "Tipe Standar",
            priceMonthly: parsed.priceMonthly,
            sizeDesc: parsed.roomSize,
            totalRooms: Math.max(parsed.availableRooms, 1),
            availableRooms: parsed.availableRooms,
            includeElectric: parsed.isAllIn,
          },
        },
        images: {
          create: parsed.photos.map((url, idx) => ({
            url,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
      },
    });

    return NextResponse.json({ kost: created }, { status: 201 });
  } catch (error) {
    console.error("Gagal membuat kost:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan listing kost." },
      { status: 500 }
    );
  }
}
