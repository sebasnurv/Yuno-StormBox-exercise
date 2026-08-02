"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import type { DashboardData } from "@/lib/dashboard-data";
import type { MethodStat } from "@/lib/metrics";
import type { Recommendation } from "@/lib/recommendations";
import {
  MARKET_NAMES,
  TIER_BADGE_CLASS,
  approvalTier,
  formatPercent,
  formatUsd,
  formatUsdPrecise,
} from "@/lib/format";
import { ApprovalRateChart, StatusBreakdownChart, TrendChart } from "@/components/charts";

type SortKey = "approvalRate" | "volume" | "count";

const SORT_LABELS: Record<SortKey, string> = {
  approvalRate: "Approval rate",
  volume: "Volume",
  count: "Transaction count",
};

const REC_STYLE: Record<Recommendation["type"], { label: string; className: string }> = {
  promote: { label: "Promote", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
  demote: { label: "Demote", className: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20" },
  investigate: { label: "Investigate", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20" },
};

export function Dashboard({ data }: { data: DashboardData }) {
  const [market, setMarket] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("approvalRate");
  const [trendMethods, setTrendMethods] = useState<string[]>(() =>
    topMethodsByVolume(data.methodStats.filter((s) => s.market === "ALL"), 4),
  );

  const visibleStats = useMemo(
    () => data.methodStats.filter((s) => s.market === market),
    [data.methodStats, market],
  );

  const sortedStats = useMemo(
    () => [...visibleStats].sort((a, b) => b[sortKey] - a[sortKey]),
    [visibleStats, sortKey],
  );

  const totals = useMemo(() => summarize(visibleStats), [visibleStats]);

  const visibleRecommendations = useMemo(
    () =>
      market === "ALL"
        ? data.recommendations
        : data.recommendations.filter((r) => r.market === market),
    [data.recommendations, market],
  );

  const trendData = useMemo(
    () => data.weeklyTrend.filter((t) => t.market === market && trendMethods.includes(t.paymentMethod)),
    [data.weeklyTrend, market, trendMethods],
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Payment Method Performance Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          StormBox Gaming &middot; 90-day transaction history across Indonesia, Thailand,
          Philippines, Vietnam &amp; Malaysia
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <NativeSelect
          className="w-48"
          value={market}
          onChange={(e) => setMarket(e.target.value)}
        >
          <option value="ALL">All markets</option>
          {data.markets.map((m) => (
            <option key={m} value={m}>
              {MARKET_NAMES[m] ?? m} ({m})
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          className="w-56"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              Sort by {SORT_LABELS[key]}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryCard label="Transactions" value={totals.count.toLocaleString()} />
        <SummaryCard label="Volume" value={formatUsd(totals.volume)} />
        <SummaryCard label="Approval rate" value={formatPercent(totals.approvalRate)} />
        <SummaryCard label="Avg transaction value" value={formatUsdPrecise(totals.atv)} />
      </div>

      {visibleRecommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
            <CardDescription>
              Rule-based suggestions generated from approval rate, volume, and 90-day trend.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {visibleRecommendations.map((r, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <Badge variant="outline" className={REC_STYLE[r.type].className}>
                  {REC_STYLE[r.type].label}
                </Badge>
                <span>{r.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Approval rate by method</CardTitle>
            <CardDescription>Green ≥75%, amber 50–74%, red &lt;50%</CardDescription>
          </CardHeader>
          <CardContent>
            <ApprovalRateChart stats={sortedStats} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status breakdown by method</CardTitle>
            <CardDescription>Approved vs. declined vs. pending / expired / cancelled</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusBreakdownChart stats={sortedStats} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Approval rate trend (90 days)</CardTitle>
          <CardDescription>Weekly approval rate for selected methods</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {data.methods.map((method) => {
              const active = trendMethods.includes(method);
              return (
                <button
                  key={method}
                  onClick={() =>
                    setTrendMethods((prev) =>
                      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method],
                    )
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {method}
                </button>
              );
            })}
          </div>
          {trendMethods.length > 0 ? (
            <TrendChart trend={trendData} methods={trendMethods} />
          ) : (
            <p className="text-sm text-muted-foreground">Select at least one payment method.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment methods</CardTitle>
          <CardDescription>
            {market === "ALL" ? "All markets combined" : `${MARKET_NAMES[market] ?? market} (${market})`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Transactions</TableHead>
                <TableHead className="text-right">Volume</TableHead>
                <TableHead className="text-right">Approval rate</TableHead>
                <TableHead className="text-right">ATV</TableHead>
                <TableHead className="text-right">Approved / Declined / Pending / Expired / Cancelled</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedStats.map((s) => (
                <MethodRow key={s.paymentMethod} stat={s} />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function MethodRow({ stat }: { stat: MethodStat }) {
  const tier = approvalTier(stat.approvalRate);
  return (
    <TableRow>
      <TableCell className="font-medium">{stat.paymentMethod}</TableCell>
      <TableCell className="text-right">{stat.count.toLocaleString()}</TableCell>
      <TableCell className="text-right">{formatUsd(stat.volume)}</TableCell>
      <TableCell className="text-right">
        <Badge variant="outline" className={TIER_BADGE_CLASS[tier]}>
          {formatPercent(stat.approvalRate)}
        </Badge>
      </TableCell>
      <TableCell className="text-right">{formatUsdPrecise(stat.atv)}</TableCell>
      <TableCell className="text-right text-xs text-muted-foreground">
        {stat.approved} / {stat.declined} / {stat.pending} / {stat.expired} / {stat.cancelled}
      </TableCell>
    </TableRow>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

function summarize(stats: MethodStat[]) {
  const count = stats.reduce((sum, s) => sum + s.count, 0);
  const volume = stats.reduce((sum, s) => sum + s.volume, 0);
  const approved = stats.reduce((sum, s) => sum + s.approved, 0);
  return {
    count,
    volume,
    approvalRate: count ? (approved / count) * 100 : 0,
    atv: count ? volume / count : 0,
  };
}

function topMethodsByVolume(stats: MethodStat[], n: number): string[] {
  return [...stats]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, n)
    .map((s) => s.paymentMethod);
}
