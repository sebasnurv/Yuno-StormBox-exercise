import { Dashboard } from "@/components/dashboard";
import { getDashboardData } from "@/lib/dashboard-data";

// This dashboard reads the whole transactions table and re-aggregates it in
// JS on every render; that's fine at a few thousand rows but not worth
// re-doing on every single request when the underlying data only changes
// when the seed script runs. Cache the rendered page for a minute instead
// of forcing a fresh DB read + aggregation per request.
export const revalidate = 60;

export default async function Home() {
  const data = await getDashboardData();
  return <Dashboard data={data} />;
}
