import { redirect } from "next/navigation";
import Header from "@/components/layout/header";
import OwnerDashboardClient from "@/components/account/OwnerDashboardClient";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/akun/masuk");

  const kosts = await prisma.kost.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      type: true,
      area: true,
      address: true,
      latitude: true,
      longitude: true,
      distanceToUnnesMeters: true,
      nearestFaculty: true,
      priceMonthly: true,
      isAllIn: true,
      availableRooms: true,
      roomSize: true,
      deposit: true,
      electricityInfo: true,
      waterInfo: true,
      wifiInfo: true,
      facilities: true,
      rules: true,
      photos: true,
      tier: true,
      publishStatus: true,
    },
  });

  return (
    <main className="min-h-[100dvh] pb-24">
      <Header />
      <OwnerDashboardClient
        initialUser={{
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          phoneWhatsApp: user.phoneWhatsApp,
          role: user.role,
          verificationStatus: user.verificationStatus,
          rejectionNote: user.rejectionNote,
        }}
        initialKosts={kosts}
      />
    </main>
  );
}
