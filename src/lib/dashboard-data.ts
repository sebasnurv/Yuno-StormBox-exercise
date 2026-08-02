import { prisma } from "./prisma";
import { aggregateMethodStats, aggregateWeeklyTrend } from "./metrics";
import { buildRecommendations } from "./recommendations";

export async function getDashboardData() {
  const txs = await prisma.transaction.findMany({
    select: { timestamp: true, market: true, paymentMethod: true, amountUsd: true, status: true },
  });

  const methodStats = aggregateMethodStats(txs);
  const weeklyTrend = aggregateWeeklyTrend(txs);
  const recommendations = buildRecommendations(methodStats, weeklyTrend);

  const markets = Array.from(new Set(txs.map((t) => t.market))).sort();
  const methods = Array.from(new Set(txs.map((t) => t.paymentMethod))).sort();

  return { methodStats, weeklyTrend, recommendations, markets, methods };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
