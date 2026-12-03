import { prisma } from "@/lib/prisma";
import { KostManagement } from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminKostPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const kosts = await prisma.kost.findMany({
    orderBy: [{ tier: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      type: true,
      area: true,
      address: true,
      ownerName: true,
      ownerWhatsapp: true,
      priceMonthly: true,
      availableRooms: true,
      roomSize: true,
      isAllIn: true,
      nearestFaculty: true,
      facilities: true,
      rules: true,
      photos: true,
      video360Url: true,
      tier: true,
      publishStatus: true,
      verificationStatus: true,
      isActive: true,
      inspectionSanitation: true,
      inspectionWifiSpeed: true,
      inspectionWaterFlow: true,
      inspectionLegality: true,
      inspectionNotes: true,
    },
  });

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">
        {kosts.length.toLocaleString("id-ID")} kost terdaftar — edit data, kelola foto, atau ubah status publikasi.
      </p>
      <KostManagement kosts={kosts} initialQuery={q} />
    </div>
  );
}
