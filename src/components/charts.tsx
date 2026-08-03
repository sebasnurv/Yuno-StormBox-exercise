"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MethodStat, TrendPoint } from "@/lib/metrics";
import { STATUS_COLORS, TIER_HEX, approvalTier } from "@/lib/format";

export function ApprovalRateChart({ stats }: { stats: MethodStat[] }) {
  const data = [...stats]
    .sort((a, b) => b.approvalRate - a.approvalRate)
    .map((s) => ({ name: s.paymentMethod, approvalRate: Number(s.approvalRate.toFixed(1)) }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} unit="%" fontSize={12} />
        <YAxis type="category" dataKey="name" width={140} fontSize={12} />
        <Tooltip formatter={(value) => [`${value}%`, "Approval rate"]} />
        <Bar dataKey="approvalRate" radius={[0, 4, 4, 0]}>
          {data.map((d) => (
            <Cell key={d.name} fill={TIER_HEX[approvalTier(d.approvalRate)]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusBreakdownChart({ stats }: { stats: MethodStat[] }) {
  const data = [...stats]
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      name: s.paymentMethod,
      approved: s.approved,
      declined: s.declined,
      pending: s.pending,
      expired: s.expired,
      cancelled: s.cancelled,
    }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ left: 0, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" fontSize={11} interval={0} angle={-30} textAnchor="end" height={70} />
        <YAxis fontSize={12} allowDecimals={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="approved" stackId="s" fill={STATUS_COLORS.approved} name="Approved" />
        <Bar dataKey="declined" stackId="s" fill={STATUS_COLORS.declined} name="Declined" />
        <Bar dataKey="pending" stackId="s" fill={STATUS_COLORS.pending} name="Pending" />
        <Bar dataKey="expired" stackId="s" fill={STATUS_COLORS.expired} name="Expired" />
        <Bar dataKey="cancelled" stackId="s" fill={STATUS_COLORS.cancelled} name="Cancelled" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const TREND_LINE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#7c3aed"];

export function TrendChart({
  trend,
  methods,
}: {
  trend: TrendPoint[];
  methods: string[];
}) {
  const weeks = Array.from(new Set(trend.map((t) => t.weekStart))).sort();
  const data = weeks.map((weekStart) => {
    // `null` (not NaN) marks a gap — Recharts' `connectNulls` only skips
    // over null/undefined values, so a method with no data in a given week
    // must use null or the line renders incorrectly.
    const row: Record<string, string | number | null> = { weekStart: weekStart.slice(5) };
    for (const method of methods) {
      const point = trend.find((t) => t.weekStart === weekStart && t.paymentMethod === method);
      row[method] = point ? Number(point.approvalRate.toFixed(1)) : null;
    }
    return row;
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ left: 0, right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="weekStart" fontSize={11} />
        <YAxis domain={[0, 100]} unit="%" fontSize={12} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {methods.map((method, i) => (
          <Line
            key={method}
            type="monotone"
            dataKey={method}
            stroke={TREND_LINE_COLORS[i % TREND_LINE_COLORS.length]}
            dot={false}
            connectNulls
            strokeWidth={2}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
