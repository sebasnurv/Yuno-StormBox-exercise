"use client";

import { useMemo, useState, type ComponentType } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CreditCard,
  Percent,
  Receipt,
  Wallet,
} from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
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

type SortKey = "paymentMethod" | "count" | "volume" | "approvalRate" | "atv";
type SortDirection = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "paymentMethod", label: "Method", align: "left" },
  { key: "count", label: "Transactions", align: "right" },
  { key: "volume", label: "Volume", align: "right" },
  { key: "approvalRate", label: "Approval rate", align: "right" },
  { key: "atv", label: "ATV", align: "right" },
];

const REC_STYLE: Record<Recommendation["type"], { label: string; className: string }> = {
  promote: { label: "Promote", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
  demote: { label: "Demote", className: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20" },
  investigate: { label: "Investigate", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20" },
};

export function Dashboard({ data }: { data: DashboardData }) {
  const [market, setMarket] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("approvalRate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [trendMethods, setTrendMethods] = useState<string[]>(() =>
    topMethodsByVolume(data.methodStats.filter((s) => s.market === "ALL"), 4),
  );

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection(key === "paymentMethod" ? "asc" : "desc");
    }
  }

  const visibleStats = useMemo(
    () => data.methodStats.filter((s) => s.market === market),
    [data.methodStats, market],
  );

  const sortedStats = useMemo(() => {
    const dir = sortDirection === "asc" ? 1 : -1;
    return [...visibleStats].sort((a, b) => {
      if (sortKey === "paymentMethod") {
        return a.paymentMethod.localeCompare(b.paymentMethod) * dir;
      }
      return (a[sortKey] - b[sortKey]) * dir;
    });
  }, [visibleStats, sortKey, sortDirection]);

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

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="country-filter" className="text-xs text-muted-foreground">
            Country
          </Label>
          <NativeSelect
            id="country-filter"
            className="w-52"
            value={market}
            onChange={(e) => setMarket(e.target.value)}
          >
            <option value="ALL">All countries</option>
            {data.markets.map((m) => (
              <option key={m} value={m}>
                {MARKET_NAMES[m] ?? m} ({m})
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryCard
          label="Transactions"
          value={totals.count.toLocaleString()}
          icon={Receipt}
        />
        <SummaryCard label="Volume" value={formatUsd(totals.volume)} icon={Wallet} />
        <SummaryCard
          label="Approval rate"
          value={formatPercent(totals.approvalRate)}
          icon={Percent}
        />
        <SummaryCard
          label="Avg transaction value"
          value={formatUsdPrecise(totals.atv)}
          icon={CreditCard}
        />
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
                {COLUMNS.map((col) => (
                  <SortableHead
                    key={col.key}
                    column={col}
                    sortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                  />
                ))}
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

function SortableHead({
  column,
  sortKey,
  sortDirection,
  onSort,
}: {
  column: { key: SortKey; label: string; align: "left" | "right" };
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSort: (key: SortKey) => void;
}) {
  const active = column.key === sortKey;
  const Icon = !active ? ArrowUpDown : sortDirection === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead className={column.align === "right" ? "text-right" : undefined}>
      <button
        type="button"
        onClick={() => onSort(column.key)}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          active && "text-foreground",
          column.align === "right" && "flex-row-reverse",
        )}
      >
        {column.label}
        <Icon className={cn("size-3.5", active ? "opacity-100" : "opacity-40")} />
      </button>
    </TableHead>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardDescription>{label}</CardDescription>
        <Icon className="size-4 text-muted-foreground" />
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
