import { getAdminLeadAnalyticsData } from "@/lib/adminQueries";
import AdminClient from "../AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const { summary, events } = await getAdminLeadAnalyticsData();
  return <AdminClient summary={summary} events={events} />;
}
