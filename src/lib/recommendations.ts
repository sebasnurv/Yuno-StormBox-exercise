import type { MethodStat, TrendPoint } from "./metrics";

export interface Recommendation {
  type: "promote" | "demote" | "investigate";
  market: string;
  paymentMethod: string;
  message: string;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const MIN_SAMPLE = 20;

export function buildRecommendations(
  methodStats: MethodStat[],
  trend: TrendPoint[],
): Recommendation[] {
  const perMarket = methodStats.filter((s) => s.market !== "ALL" && s.count >= MIN_SAMPLE);
  const medianVolume = median(perMarket.map((s) => s.volume));

  const recs: Recommendation[] = [];

  for (const s of perMarket) {
    if (s.approvalRate >= 80 && s.volume >= medianVolume) {
      recs.push({
        type: "promote",
        market: s.market,
        paymentMethod: s.paymentMethod,
        message: `Promote ${s.paymentMethod} in ${s.market} (${s.approvalRate.toFixed(0)}% approval, $${s.atv.toFixed(2)} ATV)`,
      });
    } else if (s.approvalRate < 45) {
      recs.push({
        type: "demote",
        market: s.market,
        paymentMethod: s.paymentMethod,
        message: `Consider removing ${s.paymentMethod} in ${s.market} (${s.approvalRate.toFixed(0)}% approval, ${s.declined} declines out of ${s.count})`,
      });
    }
  }

  // Investigate: compare approval rate in the first third vs last third of the
  // 90-day window per market+method, using weekly trend buckets.
  const byKey = new Map<string, TrendPoint[]>();
  for (const t of trend) {
    if (t.market === "ALL") continue;
    const key = `${t.market}::${t.paymentMethod}`;
    let points = byKey.get(key);
    if (!points) {
      points = [];
      byKey.set(key, points);
    }
    points.push(t);
  }

  const weighted = (points: TrendPoint[]) => {
    const totalCount = points.reduce((sum, p) => sum + p.count, 0);
    if (totalCount === 0) return 0;
    return points.reduce((sum, p) => sum + p.approvalRate * p.count, 0) / totalCount;
  };

  for (const [key, points] of byKey) {
    if (points.length < 6) continue;
    const sorted = [...points].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
    // Compare the first third vs last third of the window; requiring a
    // decent total sample size keeps single-week noise from tripping this.
    const chunk = Math.max(1, Math.ceil(sorted.length / 3));
    const early = weighted(sorted.slice(0, chunk));
    const late = weighted(sorted.slice(-chunk));
    const totalCount = sorted.reduce((sum, p) => sum + p.count, 0);
    if (totalCount >= 90 && early - late >= 12) {
      const [market, paymentMethod] = key.split("::");
      recs.push({
        type: "investigate",
        market,
        paymentMethod,
        message: `Investigate ${paymentMethod} in ${market}—approval rate dropped from ${early.toFixed(0)}% to ${late.toFixed(0)}% over the past 90 days`,
      });
    }
  }

  const order: Record<Recommendation["type"], number> = { investigate: 0, demote: 1, promote: 2 };
  return recs.sort((a, b) => order[a.type] - order[b.type]);
}
