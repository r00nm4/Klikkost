import "server-only";
import {
  FacilityCategory,
  InspectionCriterion,
  KostArea,
  KostTier,
  PublishStatus,
  VerificationStatus,
  type Prisma,
} from "@prisma/client";
import type {
  KostGenderType,
  KostInspectionReport,
  KostListing,
  KostPricing,
} from "@/types";
import type { CampusLandmarkOption } from "@/types/map";
import { kostData as fallbackMockData } from "@/lib/data/kost.mock";
import { formatRelativeTime } from "@/utils/formatRupiah";
import { sortKostListings } from "@/utils/kostHelpers";
import { prisma } from "../prisma";

const kostInclude = {
  roomTypes: {
    orderBy: { priceMonthly: "asc" },
    include: { facilities: { include: { facility: true } } },
  },
  images: {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
  },
  kostFacilities: { include: { facility: true } },
  distances: {
    include: { landmark: { select: { code: true } } },
    orderBy: { distanceMeters: "asc" },
  },
  inspections: {
    where: { status: VerificationStatus.VERIFIED },
    orderBy: { inspectedAt: "desc" },
    take: 1,
    include: { items: true },
  },
} satisfies Prisma.KostInclude;

type KostRecord = Prisma.KostGetPayload<{ include: typeof kostInclude }>;

const genderLabels: Record<KostRecord["type"], KostGenderType> = {
  PUTRA: "Putra",
  PUTRI: "Putri",
  CAMPUR: "Campur",
};

const areaLabels: Record<KostArea, string> = {
  SEKARAN: "Sekaran",
  BANARAN: "Banaran",
  PATEMON: "Patemon",
  LAINNYA: "Lainnya",
};

const facilityLabels: Record<string, string> = {
  "WiFi Cepat": "WiFi",
  "Dapur Bersama": "Dapur",
  "CCTV 24 Jam": "CCTV",
  "Kasur & Dipan": "Kasur",
  "Lemari Pakaian": "Lemari",
  "Meja Belajar": "Meja Belajar",
  "Kamar Mandi Dalam": "KM Dalam",
};

const ROOM_FACILITY_KEYWORDS = new Set([
  "AC",
  "KM Dalam",
  "Kamar Mandi Dalam",
  "Kasur",
  "Kasur & Dipan",
  "Lemari",
  "Lemari Pakaian",
  "Meja Belajar",
  "Kipas Angin",
  "Water Heater",
]);

function displayFacility(name: string): string {
  return facilityLabels[name] ?? name;
}

function parseWifiSpeedMbps(
  detailValue?: string | null,
  note?: string | null
): number {
  const combined = `${detailValue ?? ""} ${note ?? ""}`;
  const match = combined.match(/(\d+)\s*Mbps/i);
  if (match) return Number(match[1]);
  return 25;
}

function buildInspectionReport(
  record: KostRecord,
  isVerified: boolean
): KostInspectionReport | null {
  if (!isVerified) return null;

  const inspection = record.inspections[0];
  const findItem = (criterion: InspectionCriterion) =>
    inspection?.items.find((item) => item.criterion === criterion);

  const sanitationItem = findItem(InspectionCriterion.KEBERSIHAN_SANITASI);
  const ventilationItem = findItem(InspectionCriterion.VENTILASI_KELEMBAPAN);
  const waterItem = findItem(InspectionCriterion.ALIRAN_AIR_KUALITAS);
  const wifiItem = findItem(InspectionCriterion.KECEPATAN_WIFI);
  const hostItem = findItem(InspectionCriterion.VALIDASI_PEMILIK);

  const hasDirectFields = Boolean(
    record.inspectionSanitation ||
      record.inspectionWifiSpeed ||
      record.inspectionWaterFlow ||
      record.inspectionLegality
  );

  if (hasDirectFields) {
    const sanitationText =
      record.inspectionSanitation ??
      "Lolos • Kamar & sanitasi bersih, sirkulasi udara baik.";
    const sanitationStatus = sanitationText.toLowerCase().includes("catatan")
      ? "Catatan"
      : "Lolos";
    const wifiSpeedMbps = parseWifiSpeedMbps(record.inspectionWifiSpeed);
    const waterText =
      record.inspectionWaterFlow ?? "Lancar 24 jam, air jernih tidak berbau";
    const legalityText =
      record.inspectionLegality ?? `Pemilik terverifikasi: ${record.ownerName}`;

    return {
      sanitation: {
        status: sanitationStatus,
        summary: sanitationText,
        humidity: ventilationItem?.detailValue ?? "Normal (terukur)",
        ventilation:
          ventilationItem?.note ??
          "Sirkulasi udara dan bukaan jendela memadai",
      },
      utilities: {
        wifiSpeedMbps,
        waterQuality: waterText.split("—")[0]?.trim() || "Jernih",
        waterFlow: waterText.split("—")[1]?.trim() || waterText,
      },
      hostValidation: {
        verifiedOwnerName: record.ownerName,
        role: legalityText.toLowerCase().includes("penjaga")
          ? "Penjaga Resmi"
          : "Pemilik",
        antiFraudVerified: true,
        legalityNote: legalityText,
      } as KostInspectionReport["hostValidation"],
      documentation: {
        noWideAngleLens: true,
        hasVideoWalkthrough: Boolean(record.video360Url),
      },
    };
  }

  const sanitationPassed =
    (sanitationItem?.isPassed ?? true) && (ventilationItem?.isPassed ?? true);

  return {
    sanitation: {
      status: sanitationPassed ? "Lolos" : "Catatan",
      summary:
        sanitationItem?.note ??
        inspection?.summaryNote ??
        "Kamar dan sanitasi terinspeksi layak huni oleh tim KlikKost.",
      humidity: ventilationItem?.detailValue ?? "Normal (terukur)",
      ventilation:
        ventilationItem?.note ?? "Sirkulasi udara dan bukaan jendela memadai",
    },
    utilities: {
      wifiSpeedMbps: parseWifiSpeedMbps(wifiItem?.detailValue, wifiItem?.note),
      waterQuality: waterItem?.detailValue ?? "Jernih",
      waterFlow: waterItem?.note ?? "Aliran air teruji lancar saat inspeksi",
    },
    hostValidation: {
      verifiedOwnerName: record.ownerName,
      role: hostItem?.note?.toLowerCase().includes("penjaga")
        ? "Penjaga Resmi"
        : "Pemilik",
      antiFraudVerified: hostItem?.isPassed ?? true,
    },
    documentation: {
      noWideAngleLens: true,
      hasVideoWalkthrough: Boolean(record.video360Url),
    },
  };
}

function mapKost(record: KostRecord): KostListing {
  const cheapestRoomType = record.roomTypes[0];
  const isVerified =
    record.tier === KostTier.VERIFIED ||
    record.verificationStatus === VerificationStatus.VERIFIED;

  const gateDistance =
    record.distanceToUnnesMeters > 0
      ? record.distanceToUnnesMeters
      : record.distances.find((d) => d.landmark.code === "GERBANG_UTAMA")
          ?.distanceMeters ??
        record.distances[0]?.distanceMeters ??
        650;

  const nearestFacultiesFromText = record.nearestFaculty
    ? record.nearestFaculty
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const nearestFaculties =
    nearestFacultiesFromText.length > 0
      ? nearestFacultiesFromText
      : record.distances
          .filter((d) => d.landmark.code !== "GERBANG_UTAMA")
          .slice(0, 3)
          .map((d) => d.landmark.code);

  const directFacilities = record.facilities.map(displayFacility);
  const relationRoomFacilities = [
    ...new Set(
      record.roomTypes.flatMap((roomType) =>
        roomType.facilities.map(({ facility }) => displayFacility(facility.name))
      )
    ),
  ];
  const relationSharedFacilities = [
    ...new Set(
      record.kostFacilities
        .filter(({ facility }) => facility.category === FacilityCategory.BUILDING)
        .map(({ facility }) => displayFacility(facility.name))
        .filter((fac) => fac !== "WiFi")
    ),
  ];

  const roomFacilities =
    directFacilities.length > 0
      ? directFacilities.filter((f) => ROOM_FACILITY_KEYWORDS.has(f))
      : relationRoomFacilities;

  const sharedFacilities =
    directFacilities.length > 0
      ? directFacilities.filter(
          (f) => !ROOM_FACILITY_KEYWORDS.has(f) && f !== "WiFi"
        )
      : relationSharedFacilities;

  const hasWifi =
    directFacilities.some((f) => f.toLowerCase().includes("wifi")) ||
    record.kostFacilities.some(({ facility }) =>
      facility.name.toLowerCase().includes("wifi")
    ) ||
    roomFacilities.some((f) => f.toLowerCase().includes("wifi"));

  const monthlyRent =
    record.priceMonthly > 0
      ? record.priceMonthly
      : cheapestRoomType?.priceMonthly ?? record.minPrice;

  const electricity: KostPricing["electricity"] =
    record.electricityInfo === "Termasuk sewa" ||
    record.electricityInfo === "Token terpisah" ||
    record.electricityInfo === "Belum dicantumkan"
      ? record.electricityInfo
      : record.isAllIn || cheapestRoomType?.includeElectric
      ? "Termasuk sewa"
      : isVerified
      ? "Token terpisah"
      : "Belum dicantumkan";

  const water: KostPricing["water"] =
    record.waterInfo === "Termasuk sewa" ||
    record.waterInfo === "Iuran bulanan" ||
    record.waterInfo === "Belum dicantumkan"
      ? record.waterInfo
      : record.isAllIn || isVerified
      ? "Termasuk sewa"
      : "Belum dicantumkan";

  const wifi: KostPricing["wifi"] =
    record.wifiInfo === "Termasuk sewa" ||
    record.wifiInfo === "Tidak tersedia" ||
    record.wifiInfo === "Terpisah"
      ? record.wifiInfo
      : record.isAllIn || hasWifi
      ? "Termasuk sewa"
      : isVerified
      ? "Tidak tersedia"
      : "Terpisah";

  const isAllIn =
    record.isAllIn ||
    (electricity === "Termasuk sewa" &&
      water === "Termasuk sewa" &&
      wifi === "Termasuk sewa");

  const pricing: KostPricing = {
    monthlyRent,
    isAllIn,
    electricity,
    water,
    wifi,
    deposit: record.deposit ?? null,
    hasHiddenFees: !isVerified,
  };

  const totalAvailableRooms =
    record.roomTypes.length > 0
      ? record.roomTypes.reduce((sum, rt) => sum + rt.availableRooms, 0)
      : record.availableRooms;

  const inspection = record.inspections[0];
  const scoreOutOfFive =
    record.ratingAvg > 0
      ? record.ratingAvg
      : inspection
      ? Number((inspection.score / 20).toFixed(1))
      : undefined;

  const updatedIso = record.updatedAt.toISOString();

  const photos =
    record.photos.length > 0
      ? record.photos.map((url, idx) => ({
          url,
          caption: isVerified
            ? `Dokumentasi sudut standar ${idx + 1}`
            : `Foto kost dari pemilik ${idx + 1}`,
          isUnfilteredStandard: isVerified,
        }))
      : record.images.map((image, idx) => ({
          url: image.url,
          caption:
            image.caption ??
            (isVerified
              ? `Dokumentasi sudut standar ${idx + 1}`
              : `Foto kost dari pemilik ${idx + 1}`),
          isUnfilteredStandard: isVerified,
        }));

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    genderType: genderLabels[record.type],
    address: record.address,
    area: areaLabels[record.area] ?? "Sekaran",
    distanceMeters: gateDistance,
    nearestFaculties:
      nearestFaculties.length > 0 ? nearestFaculties : ["FMIPA", "FT"],
    coordinates: { lat: record.latitude, lng: record.longitude },
    availableRooms:
      record.availableRooms > 0 || record.roomTypes.length === 0
        ? record.availableRooms
        : totalAvailableRooms,
    roomSize: record.roomSize || cheapestRoomType?.sizeDesc || "3 x 3 m",
    rating: scoreOutOfFive,
    reviewCount:
      record.reviewCount > 0 ? record.reviewCount : isVerified ? 8 : undefined,
    isNew: !isVerified && record.reviewCount === 0,
    updatedAtLabel: formatRelativeTime(updatedIso),
    updatedAt: updatedIso,
    description: record.description,
    verificationTier: isVerified ? "VERIFIED" : "REGULAR",
    verifiedAt: isVerified
      ? (
          record.verifiedAt ??
          inspection?.inspectedAt ??
          record.lastVerifiedAt ??
          record.updatedAt
        )
          .toISOString()
          .slice(0, 10)
      : undefined,
    videoWalkthroughUrl: isVerified ? record.video360Url ?? undefined : undefined,
    photos,
    inspectionReport: buildInspectionReport(record, isVerified),
    pricing,
    roomFacilities:
      roomFacilities.length > 0
        ? roomFacilities
        : ["Kasur", "Lemari", "Meja Belajar"],
    sharedFacilities:
      sharedFacilities.length > 0
        ? sharedFacilities
        : ["Parkir Motor", "Dapur"],
    rules:
      record.rules.length > 0
        ? record.rules
        : [
            "Menjaga kebersihan dan ketenangan area bersama",
            "Konfirmasi aturan tamu & jam malam langsung dengan pemilik",
          ],
    ownerWhatsapp: record.ownerWhatsapp,
  };
}

export async function getKosts(): Promise<KostListing[]> {
  try {
    const records = await prisma.kost.findMany({
      where: {
        publishStatus: PublishStatus.PUBLISHED,
        isActive: true,
      },
      include: kostInclude,
      orderBy: [{ tier: "desc" }, { name: "asc" }],
    });

    if (records.length === 0) {
      const totalRows = await prisma.kost.count();
      if (totalRows === 0) {
        return sortKostListings(fallbackMockData, "Prioritas Verified");
      }
      return [];
    }

    return sortKostListings(records.map(mapKost), "Prioritas Verified");
  } catch (error) {
    console.warn(
      "Database tidak tersedia, menggunakan fallback data lokal KlikKost:",
      error instanceof Error ? error.message : error
    );
    return sortKostListings(fallbackMockData, "Prioritas Verified");
  }
}

export async function getCampusLandmarks(): Promise<CampusLandmarkOption[]> {
  try {
    const landmarks = await prisma.campusLandmark.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        latitude: true,
        longitude: true,
      },
    });
    return landmarks.map((landmark) => ({
      id: landmark.id,
      code: landmark.code,
      name: landmark.name,
      lat: landmark.latitude,
      lng: landmark.longitude,
    }));
  } catch {
    return [];
  }
}

export async function getKostById(
  idOrSlug: string
): Promise<KostListing | null> {
  try {
    const record = await prisma.kost.findFirst({
      where: {
        publishStatus: PublishStatus.PUBLISHED,
        isActive: true,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: kostInclude,
    });

    if (!record) {
      const totalRows = await prisma.kost.count();
      if (totalRows === 0) {
        return (
          fallbackMockData.find(
            (item) => item.id === idOrSlug || item.slug === idOrSlug
          ) ?? null
        );
      }
      return null;
    }

    return mapKost(record);
  } catch (error) {
    console.warn(
      "Database tidak tersedia, mencari kost di fallback data lokal:",
      error instanceof Error ? error.message : error
    );
    return (
      fallbackMockData.find(
        (item) => item.id === idOrSlug || item.slug === idOrSlug
      ) ?? null
    );
  }
}
