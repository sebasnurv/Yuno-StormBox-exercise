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

  // Derive from the already-grouped stats instead of re-scanning every raw
  // transaction again — "ALL" is a synthetic combined-market row, not a market.
  const perMarketStats = methodStats.filter((s) => s.market !== "ALL");
  const markets = Array.from(new Set(perMarketStats.map((s) => s.market))).sort();
  const methods = Array.from(new Set(perMarketStats.map((s) => s.paymentMethod))).sort();

  return { methodStats, weeklyTrend, recommendations, markets, methods };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
