import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  OwnerKostAssignments,
  OwnerVerificationList,
} from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminOwnersPage() {
  const [owners, kosts] = await Promise.all([
    prisma.user.findMany({
      where: { role: Role.OWNER },
      orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        fullName: true,
        email: true,
        phoneWhatsApp: true,
        verificationStatus: true,
        rejectionNote: true,
        createdAt: true,
        ownedKosts: { select: { id: true, name: true, area: true } },
      },
    }),
    prisma.kost.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        ownerName: true,
        area: true,
        ownerId: true,
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Verifikasi Akun Pemilik Kost
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {owners.length.toLocaleString("id-ID")} akun Pemilik Kost terdaftar — setujui atau tolak akun baru dalam 1 klik.
          </p>
        </div>

        <OwnerVerificationList
          owners={owners.map((owner) => ({
            ...owner,
            createdAt: owner.createdAt.toISOString(),
          }))}
        />
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Hubungkan Akun Pemilik ke Kost
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pilih akun pemilik untuk setiap listing kost agar pengelola dapat mengeditnya dari dashboard akun.
          </p>
        </div>
        <OwnerKostAssignments
          kosts={kosts}
          owners={owners.map(({ id, fullName, email }) => ({
            id,
            fullName,
            email,
          }))}
        />
      </section>
    </div>
  );
}
