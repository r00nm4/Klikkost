import KostDetailClient from "./KostDetailClient";
import { getKostById } from "@/lib/repositories/kostRepository";

export const dynamic = "force-dynamic";

export default async function KostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const kost = await getKostById(slug);

  return <KostDetailClient kost={kost} />;
}
