import { NextResponse } from "next/server";
import { KostArea, KostGender, PublishStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ message: "Sesi tidak ditemukan." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.kost.findUnique({
    where: { id },
    select: { id: true, ownerId: true, publishStatus: true, tier: true },
  });

  if (!existing) {
    return NextResponse.json({ message: "Kost tidak ditemukan." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && existing.ownerId !== user.id) {
    return NextResponse.json(
      { message: "Anda tidak memiliki izin mengubah kost ini." },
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;

  if (input.action === "submitReview") {
    if (user.role === "OWNER" && user.verificationStatus !== "APPROVED") {
      return NextResponse.json(
        {
          message:
            "Akun Anda masih dalam proses verifikasi Admin sehingga belum bisa mengajukan publikasi.",
        },
        { status: 403 }
      );
    }

    const updated = await prisma.kost.update({
      where: { id: existing.id },
      data: { publishStatus: PublishStatus.PENDING_REVIEW },
    });
    return NextResponse.json({ kost: updated });
  }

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
    typeof input.nearestFaculty === "string" ? input.nearestFaculty.trim() : null;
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
    return NextResponse.json(
      { message: "Data kost tidak lengkap atau tidak valid." },
      { status: 400 }
    );
  }

  let nextPublishStatus = existing.publishStatus;
  if (
    input.publishStatus === "DRAFT" ||
    input.publishStatus === "PENDING_REVIEW" ||
    input.publishStatus === "ARCHIVED"
  ) {
    if (
      input.publishStatus === "PENDING_REVIEW" &&
      user.role === "OWNER" &&
      user.verificationStatus !== "APPROVED"
    ) {
      return NextResponse.json(
        { message: "Akun Anda belum diverifikasi Admin." },
        { status: 403 }
      );
    }
    nextPublishStatus = input.publishStatus as PublishStatus;
  }

  try {
    const distanceToUnnesMeters =
      typeof input.distanceToUnnesMeters === "number" &&
      input.distanceToUnnesMeters > 0
        ? Math.round(input.distanceToUnnesMeters)
        : calcDistanceToGate(latitude, longitude);

    const updated = await prisma.$transaction(async (tx) => {
      const kost = await tx.kost.update({
        where: { id: existing.id },
        data: {
          name,
          description,
          type,
          area,
          address,
          latitude,
          longitude,
          distanceToUnnesMeters,
          nearestFaculty,
          priceMonthly: Math.round(priceMonthly),
          minPrice: Math.round(priceMonthly),
          isAllIn,
          availableRooms,
          totalAvailableRoom: availableRooms,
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
          publishStatus: nextPublishStatus,
          isActive: nextPublishStatus === PublishStatus.PUBLISHED,
        },
      });

      const firstRoom = await tx.roomType.findFirst({
        where: { kostId: existing.id },
        orderBy: { priceMonthly: "asc" },
        select: { id: true, totalRooms: true },
      });

      if (firstRoom) {
        await tx.roomType.update({
          where: { id: firstRoom.id },
          data: {
            priceMonthly: Math.round(priceMonthly),
            availableRooms,
            totalRooms: Math.max(firstRoom.totalRooms, availableRooms),
            sizeDesc: roomSize,
            includeElectric: isAllIn,
          },
        });
      }

      await tx.kostImage.deleteMany({ where: { kostId: existing.id } });
      if (photos.length > 0) {
        await tx.kostImage.createMany({
          data: photos.map((url, idx) => ({
            kostId: existing.id,
            url,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        });
      }

      return kost;
    });

    return NextResponse.json({ kost: updated });
  } catch (error) {
    console.error("Gagal memperbarui kost:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan perubahan kost." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ message: "Sesi tidak ditemukan." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.kost.findUnique({
    where: { id },
    select: { id: true, ownerId: true },
  });

  if (!existing) {
    return NextResponse.json({ message: "Kost tidak ditemukan." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && existing.ownerId !== user.id) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  await prisma.kost.update({
    where: { id: existing.id },
    data: { publishStatus: PublishStatus.ARCHIVED, isActive: false },
  });

  return NextResponse.json({ success: true });
}
