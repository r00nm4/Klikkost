import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { createClient } from "@supabase/supabase-js";
import {
  FacilityCategory,
  InspectionCriterion,
  KostArea,
  KostGender,
  KostTier,
  OwnerVerificationStatus,
  PublishStatus,
  Role,
  VerificationStatus,
} from "@prisma/client";
import { createPrismaClient } from "../src/lib/createPrismaClient";
import { kostData } from "../src/lib/data/kost.mock";

const prisma = createPrismaClient();

function calculateDistanceMetrics(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceMeters = Math.round(R * c * 1.25);
  const walkMinutes = Math.max(1, Math.round(distanceMeters / 75));
  const rideMinutes = Math.max(1, Math.round(distanceMeters / 350));
  return { distanceMeters, walkMinutes, rideMinutes };
}

function mapGender(genderType: "Putra" | "Putri" | "Campur"): KostGender {
  if (genderType === "Putra") return KostGender.PUTRA;
  if (genderType === "Putri") return KostGender.PUTRI;
  return KostGender.CAMPUR;
}

function mapArea(area: string): KostArea {
  const normalized = area.trim().toUpperCase();
  if (normalized === "SEKARAN") return KostArea.SEKARAN;
  if (normalized === "BANARAN") return KostArea.BANARAN;
  if (normalized === "PATEMON") return KostArea.PATEMON;
  return KostArea.LAINNYA;
}

async function ensureSupabaseAuthUser(params: {
  email: string;
  password: string;
  fullName: string;
  role: Role;
}): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.warn(
      "Supabase env belum lengkap — melewati pembuatan user di Supabase Auth."
    );
    return null;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) {
    console.warn("Gagal memeriksa user Supabase Auth:", listErr.message);
    return null;
  }

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === params.email.toLowerCase()
  );
  if (existing) {
    return existing.id;
  }

  const { data: created, error: createErr } =
    await supabase.auth.admin.createUser({
      email: params.email,
      password: params.password,
      email_confirm: true,
      user_metadata: { fullName: params.fullName, role: params.role },
    });

  if (createErr || !created.user) {
    console.warn(
      `Gagal membuat user Supabase Auth (${params.email}):`,
      createErr?.message
    );
    return null;
  }

  return created.user.id;
}

async function upsertUserAlignedWithAuth(params: {
  email: string;
  password: string;
  fullName: string;
  phoneWhatsApp: string;
  role: Role;
  verificationStatus: OwnerVerificationStatus;
}) {
  const authId = await ensureSupabaseAuthUser({
    email: params.email,
    password: params.password,
    fullName: params.fullName,
    role: params.role,
  });

  const existingByEmail = await prisma.user.findUnique({
    where: { email: params.email },
  });

  if (existingByEmail && authId && existingByEmail.id !== authId) {
    const newUser = await prisma.user.upsert({
      where: { id: authId },
      update: {
        fullName: params.fullName,
        phoneWhatsApp: params.phoneWhatsApp,
        role: params.role,
        verificationStatus: params.verificationStatus,
      },
      create: {
        id: authId,
        email: `${params.email}.migrating`,
        fullName: params.fullName,
        phoneWhatsApp: params.phoneWhatsApp,
        role: params.role,
        verificationStatus: params.verificationStatus,
      },
    });

    await prisma.$transaction([
      prisma.inspection.updateMany({
        where: { inspectorId: existingByEmail.id },
        data: { inspectorId: newUser.id },
      }),
      prisma.kost.updateMany({
        where: { ownerId: existingByEmail.id },
        data: { ownerId: newUser.id },
      }),
      prisma.review.deleteMany({ where: { userId: existingByEmail.id } }),
      prisma.savedKost.deleteMany({ where: { userId: existingByEmail.id } }),
      prisma.viewHistory.deleteMany({ where: { userId: existingByEmail.id } }),
      prisma.notification.deleteMany({ where: { userId: existingByEmail.id } }),
      prisma.user.delete({ where: { id: existingByEmail.id } }),
      prisma.user.update({
        where: { id: newUser.id },
        data: { email: params.email },
      }),
    ]);

    return prisma.user.findUniqueOrThrow({ where: { id: newUser.id } });
  }

  return prisma.user.upsert({
    where: { email: params.email },
    update: {
      fullName: params.fullName,
      phoneWhatsApp: params.phoneWhatsApp,
      role: params.role,
      verificationStatus: params.verificationStatus,
    },
    create: {
      ...(authId ? { id: authId } : {}),
      email: params.email,
      fullName: params.fullName,
      phoneWhatsApp: params.phoneWhatsApp,
      role: params.role,
      verificationStatus: params.verificationStatus,
    },
  });
}

async function main() {
  console.log("Memulai seeding database KlikKost UNNES (12 kost)...");

  // 1. SEED DEFAULT ADMIN & SAMPLE OWNER (aligned with Supabase Auth)
  const admin = await upsertUserAlignedWithAuth({
    email: "admin@klikkost.id",
    password: process.env.SEED_ADMIN_PASSWORD || "AdminKlikKost2026!",
    fullName: "Admin KlikKost UNNES",
    phoneWhatsApp: "6281234567890",
    role: Role.ADMIN,
    verificationStatus: OwnerVerificationStatus.APPROVED,
  });

  const sampleOwner = await upsertUserAlignedWithAuth({
    email: "pemilik@klikkost.id",
    password: process.env.SEED_OWNER_PASSWORD || "PemilikKlikKost2026!",
    fullName: "Pengelola Mitra KlikKost",
    phoneWhatsApp: "6281234567891",
    role: Role.OWNER,
    verificationStatus: OwnerVerificationStatus.APPROVED,
  });

  // 2. SEED CAMPUS LANDMARKS
  const landmarksData = [
    { code: "GERBANG_UTAMA", name: "Gerbang Utama UNNES", latitude: -7.0507, longitude: 110.3924 },
    { code: "FMIPA", name: "Fakultas MIPA (FMIPA)", latitude: -7.0517, longitude: 110.3948 },
    { code: "FT", name: "Fakultas Teknik (FT)", latitude: -7.0510, longitude: 110.3976 },
    { code: "FEB", name: "Fakultas Ekonomika & Bisnis (FEB)", latitude: -7.0528, longitude: 110.3910 },
    { code: "FIPP", name: "Fakultas Ilmu Pendidikan & Psikologi (FIPP)", latitude: -7.0493, longitude: 110.3916 },
    { code: "FBS", name: "Fakultas Bahasa & Seni (FBS)", latitude: -7.0526, longitude: 110.3965 },
    { code: "FISIP", name: "Fakultas Ilmu Sosial & Ilmu Politik (FISIP)", latitude: -7.0501, longitude: 110.3942 },
    { code: "FIK", name: "Fakultas Ilmu Keolahragaan (FIK)", latitude: -7.0539, longitude: 110.3982 },
    { code: "FH", name: "Fakultas Hukum (FH)", latitude: -7.0496, longitude: 110.3964 },
  ];

  const landmarks = await Promise.all(
    landmarksData.map((lm) =>
      prisma.campusLandmark.upsert({
        where: { code: lm.code },
        update: { name: lm.name, latitude: lm.latitude, longitude: lm.longitude },
        create: lm,
      })
    )
  );

  // 3. SEED MASTER FACILITIES
  const facilitiesData = [
    { name: "WiFi Cepat", iconName: "Wifi", category: FacilityCategory.BUILDING },
    { name: "Parkir Motor", iconName: "Bike", category: FacilityCategory.BUILDING },
    { name: "Parkir Mobil", iconName: "Car", category: FacilityCategory.BUILDING },
    { name: "Dapur Bersama", iconName: "CookingPot", category: FacilityCategory.BUILDING },
    { name: "CCTV 24 Jam", iconName: "Cctv", category: FacilityCategory.BUILDING },
    { name: "Laundry", iconName: "WashingMachine", category: FacilityCategory.BUILDING },
    { name: "Jemuran", iconName: "Sun", category: FacilityCategory.BUILDING },
    { name: "Ruang Tamu", iconName: "Sofa", category: FacilityCategory.BUILDING },
    { name: "AC", iconName: "Snowflake", category: FacilityCategory.ROOM },
    { name: "Kamar Mandi Dalam", iconName: "Droplet", category: FacilityCategory.ROOM },
    { name: "Kasur & Dipan", iconName: "Bed", category: FacilityCategory.ROOM },
    { name: "Lemari Pakaian", iconName: "Archive", category: FacilityCategory.ROOM },
    { name: "Meja Belajar", iconName: "Layout", category: FacilityCategory.ROOM },
    { name: "Kipas Angin", iconName: "Fan", category: FacilityCategory.ROOM },
  ];

  const facilities = await Promise.all(
    facilitiesData.map((f) =>
      prisma.facility.upsert({
        where: { name: f.name },
        update: { iconName: f.iconName, category: f.category },
        create: f,
      })
    )
  );

  const facilityMap = new Map(facilities.map((f) => [f.name, f.id]));
  const toFacilityDbName = (label: string) => {
    const map: Record<string, string> = {
      WiFi: "WiFi Cepat",
      Dapur: "Dapur Bersama",
      CCTV: "CCTV 24 Jam",
      Kasur: "Kasur & Dipan",
      Lemari: "Lemari Pakaian",
      "KM Dalam": "Kamar Mandi Dalam",
    };
    return map[label] ?? label;
  };

  // 4. UPSERT ALL 12 KOST FROM kost.mock.ts
  for (const item of kostData) {
    const isVerified = item.verificationTier === "VERIFIED";
    const tier = isVerified ? KostTier.VERIFIED : KostTier.REGULER;
    const verificationStatus = isVerified
      ? VerificationStatus.VERIFIED
      : VerificationStatus.PENDING;
    const verifiedAt =
      isVerified && item.verifiedAt ? new Date(item.verifiedAt) : isVerified ? new Date() : null;

    const allFacilities = Array.from(
      new Set([
        ...item.roomFacilities,
        ...item.sharedFacilities,
        ...(item.pricing.wifi === "Termasuk sewa" ? ["WiFi"] : []),
      ])
    );

    const photoUrls = item.photos.map((p) => p.url);
    const ownerName =
      item.inspectionReport?.hostValidation.verifiedOwnerName ??
      `Pengelola ${item.name}`;

    const inspectionSanitation = item.inspectionReport
      ? `${item.inspectionReport.sanitation.status} • ${item.inspectionReport.sanitation.summary} (Kelembapan ${item.inspectionReport.sanitation.humidity}, ${item.inspectionReport.sanitation.ventilation})`
      : null;
    const inspectionWifiSpeed = item.inspectionReport
      ? `${item.inspectionReport.utilities.wifiSpeedMbps} Mbps (Speedtest langsung di kamar)`
      : null;
    const inspectionWaterFlow = item.inspectionReport
      ? `${item.inspectionReport.utilities.waterQuality} — ${item.inspectionReport.utilities.waterFlow}`
      : null;
    const inspectionLegality = item.inspectionReport
      ? `Terverifikasi ${item.inspectionReport.hostValidation.role}: ${item.inspectionReport.hostValidation.verifiedOwnerName}`
      : null;
    const inspectionNotes = item.inspectionReport
      ? item.inspectionReport.documentation.noWideAngleLens
        ? "Foto sudut standar tanpa lensa wide; dokumentasi fisik terverifikasi tim KlikKost."
        : "Dokumentasi fisik terverifikasi tim KlikKost."
      : null;

    const kost = await prisma.kost.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description ?? `${item.name} di ${item.address}`,
        type: mapGender(item.genderType),
        area: mapArea(item.area),
        address: item.address,
        latitude: item.coordinates.lat,
        longitude: item.coordinates.lng,
        distanceToUnnesMeters: item.distanceMeters,
        nearestFaculty: item.nearestFaculties.join(", "),
        priceMonthly: item.pricing.monthlyRent,
        isAllIn: item.pricing.isAllIn,
        availableRooms: item.availableRooms,
        roomSize: item.roomSize,
        deposit: item.pricing.deposit,
        electricityInfo: item.pricing.electricity,
        waterInfo: item.pricing.water,
        wifiInfo: item.pricing.wifi,
        facilities: allFacilities,
        rules: item.rules,
        photos: photoUrls,
        video360Url: isVerified ? item.videoWalkthroughUrl ?? null : null,
        tier,
        publishStatus: PublishStatus.PUBLISHED,
        verifiedAt,
        inspectionSanitation,
        inspectionWifiSpeed,
        inspectionWaterFlow,
        inspectionLegality,
        inspectionNotes,
        ownerName,
        ownerWhatsapp: item.ownerWhatsapp,
        verificationStatus,
        lastVerifiedAt: verifiedAt,
        minPrice: item.pricing.monthlyRent,
        totalAvailableRoom: item.availableRooms,
        ratingAvg: item.rating ?? 0,
        reviewCount: item.reviewCount ?? 0,
        isActive: true,
        ownerId: sampleOwner.id,
      },
      create: {
        slug: item.slug,
        name: item.name,
        description: item.description ?? `${item.name} di ${item.address}`,
        type: mapGender(item.genderType),
        area: mapArea(item.area),
        address: item.address,
        latitude: item.coordinates.lat,
        longitude: item.coordinates.lng,
        distanceToUnnesMeters: item.distanceMeters,
        nearestFaculty: item.nearestFaculties.join(", "),
        priceMonthly: item.pricing.monthlyRent,
        isAllIn: item.pricing.isAllIn,
        availableRooms: item.availableRooms,
        roomSize: item.roomSize,
        deposit: item.pricing.deposit,
        electricityInfo: item.pricing.electricity,
        waterInfo: item.pricing.water,
        wifiInfo: item.pricing.wifi,
        facilities: allFacilities,
        rules: item.rules,
        photos: photoUrls,
        video360Url: isVerified ? item.videoWalkthroughUrl ?? null : null,
        tier,
        publishStatus: PublishStatus.PUBLISHED,
        verifiedAt,
        inspectionSanitation,
        inspectionWifiSpeed,
        inspectionWaterFlow,
        inspectionLegality,
        inspectionNotes,
        ownerName,
        ownerWhatsapp: item.ownerWhatsapp,
        verificationStatus,
        lastVerifiedAt: verifiedAt,
        minPrice: item.pricing.monthlyRent,
        totalAvailableRoom: item.availableRooms,
        ratingAvg: item.rating ?? 0,
        reviewCount: item.reviewCount ?? 0,
        isActive: true,
        ownerId: sampleOwner.id,
      },
    });

    // Ensure RoomType exists
    const existingRoomCount = await prisma.roomType.count({
      where: { kostId: kost.id },
    });
    if (existingRoomCount === 0) {
      const roomFacIds = item.roomFacilities
        .map((f) => facilityMap.get(toFacilityDbName(f)))
        .filter((id): id is string => Boolean(id));

      await prisma.roomType.create({
        data: {
          kostId: kost.id,
          name: item.roomFacilities.includes("AC")
            ? "Tipe AC + Fasilitas Lengkap"
            : "Tipe Standar",
          priceMonthly: item.pricing.monthlyRent,
          sizeDesc: item.roomSize,
          totalRooms: Math.max(item.availableRooms + 4, 8),
          availableRooms: item.availableRooms,
          includeElectric: item.pricing.electricity === "Termasuk sewa",
          facilities: {
            create: roomFacIds.map((facilityId) => ({ facilityId })),
          },
        },
      });
    }

    // Ensure KostImage exists
    const existingImageCount = await prisma.kostImage.count({
      where: { kostId: kost.id },
    });
    if (existingImageCount === 0 && item.photos.length > 0) {
      await prisma.kostImage.createMany({
        data: item.photos.map((photo, index) => ({
          kostId: kost.id,
          url: photo.url,
          caption: photo.caption,
          isPrimary: index === 0,
          sortOrder: index,
        })),
      });
    }

    // Ensure KostFacility links exist
    for (const facName of allFacilities) {
      const facilityId = facilityMap.get(toFacilityDbName(facName));
      if (facilityId) {
        await prisma.kostFacility.upsert({
          where: { kostId_facilityId: { kostId: kost.id, facilityId } },
          update: {},
          create: { kostId: kost.id, facilityId },
        });
      }
    }

    // Ensure KostDistance exists
    for (const lm of landmarks) {
      const metrics = calculateDistanceMetrics(
        item.coordinates.lat,
        item.coordinates.lng,
        lm.latitude,
        lm.longitude
      );
      await prisma.kostDistance.upsert({
        where: { kostId_landmarkId: { kostId: kost.id, landmarkId: lm.id } },
        update: {
          distanceMeters: metrics.distanceMeters,
          walkMinutes: metrics.walkMinutes,
          rideMinutes: metrics.rideMinutes,
        },
        create: {
          kostId: kost.id,
          landmarkId: lm.id,
          ...metrics,
        },
      });
    }

    // Ensure Inspection record exists for Verified kosts
    if (isVerified && item.inspectionReport) {
      const existingInspection = await prisma.inspection.findFirst({
        where: { kostId: kost.id, status: VerificationStatus.VERIFIED },
      });
      if (!existingInspection) {
        await prisma.inspection.create({
          data: {
            kostId: kost.id,
            inspectorId: admin.id,
            inspectedAt: verifiedAt ?? new Date(),
            status: VerificationStatus.VERIFIED,
            score: 95,
            summaryNote: item.inspectionReport.sanitation.summary,
            items: {
              create: [
                {
                  criterion: InspectionCriterion.KEBERSIHAN_SANITASI,
                  isPassed: item.inspectionReport.sanitation.status === "Lolos",
                  note: item.inspectionReport.sanitation.summary,
                  detailValue: item.inspectionReport.sanitation.status,
                },
                {
                  criterion: InspectionCriterion.VENTILASI_KELEMBAPAN,
                  isPassed: true,
                  note: item.inspectionReport.sanitation.ventilation,
                  detailValue: item.inspectionReport.sanitation.humidity,
                },
                {
                  criterion: InspectionCriterion.ALIRAN_AIR_KUALITAS,
                  isPassed: true,
                  note: item.inspectionReport.utilities.waterFlow,
                  detailValue: item.inspectionReport.utilities.waterQuality,
                },
                {
                  criterion: InspectionCriterion.KECEPATAN_WIFI,
                  isPassed: true,
                  note: "Speedtest langsung di dalam kamar",
                  detailValue: `${item.inspectionReport.utilities.wifiSpeedMbps} Mbps`,
                },
                {
                  criterion: InspectionCriterion.VALIDASI_PEMILIK,
                  isPassed: item.inspectionReport.hostValidation.antiFraudVerified,
                  note: `${item.inspectionReport.hostValidation.role}: ${item.inspectionReport.hostValidation.verifiedOwnerName}`,
                  detailValue: "Terverifikasi",
                },
              ],
            },
          },
        });
      }
    }
  }

  console.log(
    `Seeding selesai! Admin: ${admin.email}, Pemilik sampel: ${sampleOwner.email}, ${kostData.length} kost siap digunakan.`
  );
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
