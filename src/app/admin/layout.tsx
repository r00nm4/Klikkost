import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import AdminShell from "./AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/akun/masuk?redirect=/admin");
  }
  if (user.role !== "ADMIN") {
    redirect("/akun");
  }

  const [pendingOwnersCount, pendingReviewsCount] = await Promise.all([
    prisma.user.count({
      where: { role: "OWNER", verificationStatus: "PENDING" },
    }),
    prisma.kost.count({
      where: { publishStatus: "PENDING_REVIEW" },
    }),
  ]);

  return (
    <AdminShell
      adminName={user.fullName}
      pendingCount={pendingReviewsCount}
      pendingOwnerCount={pendingOwnersCount}
    >
      {children}
    </AdminShell>
  );
}
