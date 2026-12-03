import { VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EmptyMessage, VerifiedInspectionPanel } from "../AdminControls";

export const dynamic = "force-dynamic";

const criterionLabels: Record<string, string> = {
  KEBERSIHAN_SANITASI: "Kebersihan & sanitasi",
  ALIRAN_AIR_KUALITAS: "Aliran air & kualitas",
  VENTILASI_KELEMBAPAN: "Ventilasi & kelembapan",
  KECEPATAN_WIFI: "Kecepatan WiFi",
  VALIDASI_PEMILIK: "Validasi pemilik",
};

export default async function AdminInspectionsPage() {
  const [kosts, inspections] = await Promise.all([
    prisma.kost.findMany({
      orderBy: [{ tier: "asc" }, { name: "asc" }],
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
    }),
    prisma.inspection.findMany({
      orderBy: { inspectedAt: "desc" },
      take: 20,
      include: {
        kost: { select: { name: true, area: true } },
        inspector: { select: { fullName: true } },
        items: { orderBy: { criterion: "asc" } },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <VerifiedInspectionPanel kosts={kosts} />

      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Riwayat Inspeksi Lapangan
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Log kunjungan inspeksi 4 pilar yang pernah diterbitkan oleh tim KlikKost.
          </p>
        </div>

        {inspections.length ? (
          inspections.map((inspection) => (
            <article key={inspection.id} className="glass-card rounded-3xl p-5">
              <div className="flex flex-col gap-3 border-b border-slate-200/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-heading text-lg font-bold text-slate-900">
                    {inspection.kost.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {inspection.kost.area} · Inspektor: {inspection.inspector.fullName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "long",
                      timeStyle: "short",
                      timeZone: "Asia/Jakarta",
                    }).format(inspection.inspectedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl border border-emerald-500/25 bg-emerald-50/90 px-3 py-2 font-heading text-lg font-extrabold tabular-nums text-emerald-700">
                    {inspection.score} / 100
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      inspection.status === VerificationStatus.VERIFIED
                        ? "bg-emerald-50 text-emerald-700"
                        : inspection.status === VerificationStatus.PENDING
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {inspection.status === VerificationStatus.VERIFIED
                      ? "Terverifikasi"
                      : inspection.status === VerificationStatus.PENDING
                      ? "Menunggu"
                      : inspection.status === VerificationStatus.REJECTED
                      ? "Ditolak"
                      : "Perlu revisi"}
                  </span>
                </div>
              </div>
              {inspection.summaryNote && (
                <p className="py-4 text-sm leading-6 text-slate-600">
                  {inspection.summaryNote}
                </p>
              )}
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                {inspection.items.map((item) => (
                  <div
                    key={item.id}
                    className="glass-pill rounded-2xl p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {criterionLabels[item.criterion] ?? item.criterion}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.isPassed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.isPassed ? "Lolos" : "Catatan"}
                      </span>
                    </div>
                    {item.detailValue && (
                      <p className="mt-2 text-sm text-slate-700">
                        {item.detailValue}
                      </p>
                    )}
                    {item.note && (
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {item.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))
        ) : (
          <EmptyMessage message="Belum ada data inspeksi." />
        )}
      </section>
    </div>
  );
}
