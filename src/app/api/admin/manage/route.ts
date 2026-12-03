import {
  InspectionCriterion,
  KostArea,
  KostGender,
  KostTier,
  OwnerVerificationStatus,
  PublishStatus,
  Role,
  VerificationStatus,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN) {
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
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

  if (!isRecord(body) || typeof body.action !== "string") {
    return NextResponse.json(
      { message: "Data permintaan tidak valid." },
      { status: 400 }
    );
  }

  try {
    switch (body.action) {
      case "ownerVerification": {
        if (
          !isNonEmptyString(body.userId) ||
          (body.status !== "APPROVED" &&
            body.status !== "REJECTED" &&
            body.status !== "PENDING")
        ) {
          return NextResponse.json(
            { message: "Parameter verifikasi pemilik tidak valid." },
            { status: 400 }
          );
        }

        const owner = await prisma.user.findUnique({
          where: { id: body.userId },
          select: { id: true },
        });
        if (!owner) {
          return NextResponse.json(
            { message: "Akun pemilik tidak ditemukan." },
            { status: 404 }
          );
        }

        const rejectionNote =
          body.status === "REJECTED" && isNonEmptyString(body.rejectionNote)
            ? body.rejectionNote.trim()
            : null;

        await prisma.user.update({
          where: { id: owner.id },
          data: {
            verificationStatus: body.status as OwnerVerificationStatus,
            rejectionNote,
          },
        });
        break;
      }

      case "publishStatus": {
        if (
          !isNonEmptyString(body.kostId) ||
          (body.publishStatus !== "DRAFT" &&
            body.publishStatus !== "PENDING_REVIEW" &&
            body.publishStatus !== "PUBLISHED" &&
            body.publishStatus !== "ARCHIVED")
        ) {
          return NextResponse.json(
            { message: "Status publikasi tidak valid." },
            { status: 400 }
          );
        }

        const status = body.publishStatus as PublishStatus;
        const result = await prisma.kost.updateMany({
          where: { id: body.kostId },
          data: {
            publishStatus: status,
            isActive: status === PublishStatus.PUBLISHED,
          },
        });
        if (result.count === 0) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }
        break;
      }

      case "updateKost": {
        if (!isNonEmptyString(body.kostId)) {
          return NextResponse.json(
            { message: "kostId wajib diisi." },
            { status: 400 }
          );
        }

        const existing = await prisma.kost.findUnique({
          where: { id: body.kostId },
          select: { id: true },
        });
        if (!existing) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }

        const name = isNonEmptyString(body.name) ? body.name.trim() : undefined;
        const description = isNonEmptyString(body.description)
          ? body.description.trim()
          : undefined;
        const address = isNonEmptyString(body.address)
          ? body.address.trim()
          : undefined;
        const type =
          body.type === "PUTRA" || body.type === "PUTRI" || body.type === "CAMPUR"
            ? (body.type as KostGender)
            : undefined;
        const area =
          body.area === "SEKARAN" ||
          body.area === "BANARAN" ||
          body.area === "PATEMON" ||
          body.area === "LAINNYA"
            ? (body.area as KostArea)
            : undefined;
        const publishStatus =
          body.publishStatus === "DRAFT" ||
          body.publishStatus === "PENDING_REVIEW" ||
          body.publishStatus === "PUBLISHED" ||
          body.publishStatus === "ARCHIVED"
            ? (body.publishStatus as PublishStatus)
            : undefined;

        const priceMonthly =
          typeof body.priceMonthly === "number" && body.priceMonthly >= 0
            ? Math.round(body.priceMonthly)
            : undefined;
        const availableRooms =
          typeof body.availableRooms === "number" && body.availableRooms >= 0
            ? Math.round(body.availableRooms)
            : undefined;
        const isAllIn =
          typeof body.isAllIn === "boolean" ? body.isAllIn : undefined;
        const roomSize = isNonEmptyString(body.roomSize)
          ? body.roomSize.trim()
          : undefined;
        const ownerName = isNonEmptyString(body.ownerName)
          ? body.ownerName.trim()
          : undefined;
        const ownerWhatsapp = isNonEmptyString(body.ownerWhatsapp)
          ? body.ownerWhatsapp.trim()
          : undefined;
        const nearestFaculty =
          typeof body.nearestFaculty === "string"
            ? body.nearestFaculty.trim()
            : undefined;
        const facilities = Array.isArray(body.facilities)
          ? body.facilities.filter(isNonEmptyString).map((s) => s.trim())
          : undefined;
        const rules = Array.isArray(body.rules)
          ? body.rules.filter(isNonEmptyString).map((s) => s.trim())
          : undefined;
        const photos = Array.isArray(body.photos)
          ? body.photos.filter(isNonEmptyString).slice(0, 8)
          : undefined;

        await prisma.$transaction(async (tx) => {
          await tx.kost.update({
            where: { id: existing.id },
            data: {
              ...(name !== undefined ? { name } : {}),
              ...(description !== undefined ? { description } : {}),
              ...(address !== undefined ? { address } : {}),
              ...(type !== undefined ? { type } : {}),
              ...(area !== undefined ? { area } : {}),
              ...(publishStatus !== undefined
                ? {
                    publishStatus,
                    isActive: publishStatus === PublishStatus.PUBLISHED,
                  }
                : {}),
              ...(priceMonthly !== undefined
                ? { priceMonthly, minPrice: priceMonthly }
                : {}),
              ...(availableRooms !== undefined
                ? { availableRooms, totalAvailableRoom: availableRooms }
                : {}),
              ...(isAllIn !== undefined ? { isAllIn } : {}),
              ...(roomSize !== undefined ? { roomSize } : {}),
              ...(ownerName !== undefined ? { ownerName } : {}),
              ...(ownerWhatsapp !== undefined ? { ownerWhatsapp } : {}),
              ...(nearestFaculty !== undefined ? { nearestFaculty } : {}),
              ...(facilities !== undefined ? { facilities } : {}),
              ...(rules !== undefined ? { rules } : {}),
              ...(photos !== undefined ? { photos } : {}),
            },
          });

          if (photos !== undefined) {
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
          }
        });
        break;
      }

      case "verifyInspection": {
        if (!isNonEmptyString(body.kostId)) {
          return NextResponse.json(
            { message: "kostId wajib diisi." },
            { status: 400 }
          );
        }

        const kost = await prisma.kost.findUnique({
          where: { id: body.kostId },
          select: { id: true, ownerName: true },
        });
        if (!kost) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }

        const tier =
          body.tier === "VERIFIED" ? KostTier.VERIFIED : KostTier.REGULER;
        const isVerified = tier === KostTier.VERIFIED;
        const inspectionSanitation = isNonEmptyString(body.inspectionSanitation)
          ? body.inspectionSanitation.trim()
          : null;
        const inspectionWifiSpeed = isNonEmptyString(body.inspectionWifiSpeed)
          ? body.inspectionWifiSpeed.trim()
          : null;
        const inspectionWaterFlow = isNonEmptyString(body.inspectionWaterFlow)
          ? body.inspectionWaterFlow.trim()
          : null;
        const inspectionLegality = isNonEmptyString(body.inspectionLegality)
          ? body.inspectionLegality.trim()
          : null;
        const inspectionNotes = isNonEmptyString(body.inspectionNotes)
          ? body.inspectionNotes.trim()
          : null;
        const video360Url = isNonEmptyString(body.video360Url)
          ? body.video360Url.trim()
          : null;

        if (
          isVerified &&
          (!inspectionSanitation ||
            !inspectionWifiSpeed ||
            !inspectionWaterFlow ||
            !inspectionLegality)
        ) {
          return NextResponse.json(
            {
              message:
                "Untuk KlikKost Verified, seluruh 4 pilar inspeksi (Sanitasi, WiFi, Air, Legalitas) wajib diisi.",
            },
            { status: 400 }
          );
        }

        const now = new Date();
        await prisma.$transaction(async (tx) => {
          await tx.kost.update({
            where: { id: kost.id },
            data: {
              tier,
              verificationStatus: isVerified
                ? VerificationStatus.VERIFIED
                : VerificationStatus.PENDING,
              verifiedAt: isVerified ? now : null,
              lastVerifiedAt: isVerified ? now : null,
              publishStatus: isVerified ? PublishStatus.PUBLISHED : undefined,
              isActive: isVerified ? true : undefined,
              inspectionSanitation,
              inspectionWifiSpeed,
              inspectionWaterFlow,
              inspectionLegality,
              inspectionNotes,
              video360Url: isVerified ? video360Url : null,
            },
          });

          if (isVerified) {
            await tx.inspection.create({
              data: {
                kostId: kost.id,
                inspectorId: user.id,
                inspectedAt: now,
                status: VerificationStatus.VERIFIED,
                score: 96,
                summaryNote: inspectionNotes ?? inspectionSanitation,
                items: {
                  create: [
                    {
                      criterion: InspectionCriterion.KEBERSIHAN_SANITASI,
                      isPassed: !inspectionSanitation
                        ?.toLowerCase()
                        .includes("catatan"),
                      note: inspectionSanitation,
                      detailValue: "Lolos",
                    },
                    {
                      criterion: InspectionCriterion.ALIRAN_AIR_KUALITAS,
                      isPassed: true,
                      note: inspectionWaterFlow,
                      detailValue: "Lancar",
                    },
                    {
                      criterion: InspectionCriterion.KECEPATAN_WIFI,
                      isPassed: true,
                      note: inspectionWifiSpeed,
                      detailValue: inspectionWifiSpeed,
                    },
                    {
                      criterion: InspectionCriterion.VALIDASI_PEMILIK,
                      isPassed: true,
                      note: inspectionLegality,
                      detailValue: kost.ownerName,
                    },
                  ],
                },
              },
            });
          }
        });
        break;
      }

      case "verification": {
        if (
          !isNonEmptyString(body.kostId) ||
          (body.status !== "VERIFIED" &&
            body.status !== "NEEDS_REVISION" &&
            body.status !== "REJECTED")
        ) {
          return NextResponse.json(
            { message: "Status verifikasi tidak valid." },
            { status: 400 }
          );
        }

        const kost = await prisma.kost.findUnique({
          where: { id: body.kostId },
          select: { id: true },
        });
        if (!kost) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }

        await prisma.kost.update({
          where: { id: kost.id },
          data: {
            verificationStatus: body.status as VerificationStatus,
            ...(body.status === "VERIFIED"
              ? {
                  tier: KostTier.VERIFIED,
                  publishStatus: PublishStatus.PUBLISHED,
                  isActive: true,
                  verifiedAt: new Date(),
                  lastVerifiedAt: new Date(),
                }
              : body.status === "REJECTED"
              ? {
                  publishStatus: PublishStatus.ARCHIVED,
                  isActive: false,
                }
              : {}),
          },
        });
        break;
      }

      case "active": {
        if (!isNonEmptyString(body.kostId) || typeof body.isActive !== "boolean") {
          return NextResponse.json(
            { message: "Parameter publikasi tidak valid." },
            { status: 400 }
          );
        }
        const result = await prisma.kost.updateMany({
          where: { id: body.kostId },
          data: {
            isActive: body.isActive,
            publishStatus: body.isActive
              ? PublishStatus.PUBLISHED
              : PublishStatus.ARCHIVED,
          },
        });
        if (result.count === 0) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }
        break;
      }

      case "availability": {
        if (
          !isNonEmptyString(body.roomTypeId) ||
          !Number.isSafeInteger(body.availableRooms) ||
          (body.availableRooms as number) < 0
        ) {
          return NextResponse.json(
            { message: "Data kamar tidak valid." },
            { status: 400 }
          );
        }
        const roomType = await prisma.roomType.findUnique({
          where: { id: body.roomTypeId },
          select: { id: true, kostId: true, totalRooms: true },
        });
        if (!roomType) {
          return NextResponse.json(
            { message: "Tipe kamar tidak ditemukan." },
            { status: 404 }
          );
        }
        const avail = body.availableRooms as number;
        if (avail > roomType.totalRooms) {
          return NextResponse.json(
            { message: "Jumlah kamar tersedia melebihi total kamar." },
            { status: 400 }
          );
        }
        await prisma.$transaction(async (tx) => {
          await tx.roomType.update({
            where: { id: roomType.id },
            data: { availableRooms: avail },
          });
          const roomTypes = await tx.roomType.findMany({
            where: { kostId: roomType.kostId },
            select: { availableRooms: true, priceMonthly: true },
          });
          const totalAvail = roomTypes.reduce(
            (sum, room) => sum + room.availableRooms,
            0
          );
          const minPrice = roomTypes.length
            ? Math.min(...roomTypes.map((room) => room.priceMonthly))
            : 0;
          await tx.kost.update({
            where: { id: roomType.kostId },
            data: {
              availableRooms: totalAvail,
              totalAvailableRoom: totalAvail,
              priceMonthly: minPrice,
              minPrice,
            },
          });
        });
        break;
      }

      case "owner": {
        if (
          !isNonEmptyString(body.kostId) ||
          (body.ownerId !== null && !isNonEmptyString(body.ownerId))
        ) {
          return NextResponse.json(
            { message: "Parameter pemilik tidak valid." },
            { status: 400 }
          );
        }
        if (body.ownerId) {
          const owner = await prisma.user.findFirst({
            where: { id: body.ownerId, role: Role.OWNER },
            select: { id: true },
          });
          if (!owner) {
            return NextResponse.json(
              { message: "Akun pemilik tidak ditemukan." },
              { status: 404 }
            );
          }
        }
        const result = await prisma.kost.updateMany({
          where: { id: body.kostId },
          data: { ownerId: body.ownerId as string | null },
        });
        if (result.count === 0) {
          return NextResponse.json(
            { message: "Kost tidak ditemukan." },
            { status: 404 }
          );
        }
        break;
      }

      case "deleteReview": {
        if (!isNonEmptyString(body.reviewId)) {
          return NextResponse.json(
            { message: "reviewId wajib diisi." },
            { status: 400 }
          );
        }
        const review = await prisma.review.findUnique({
          where: { id: body.reviewId },
          select: { id: true, kostId: true },
        });
        if (!review) {
          return NextResponse.json(
            { message: "Ulasan tidak ditemukan." },
            { status: 404 }
          );
        }
        await prisma.$transaction(async (tx) => {
          await tx.review.delete({ where: { id: review.id } });
          const aggregate = await tx.review.aggregate({
            where: { kostId: review.kostId },
            _avg: { rating: true },
            _count: { _all: true },
          });
          await tx.kost.update({
            where: { id: review.kostId },
            data: {
              ratingAvg: aggregate._avg.rating ?? 0,
              reviewCount: aggregate._count._all,
            },
          });
        });
        break;
      }

      default:
        return NextResponse.json(
          { message: "Aksi tidak dikenali." },
          { status: 400 }
        );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal memperbarui data admin:", error);
    return NextResponse.json(
      { message: "Perubahan gagal disimpan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
