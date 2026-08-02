export function formatUsd(value: number): string {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatUsdPrecise(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/** Approval-rate color tiers used consistently across cards, table, and charts. */
export function approvalTier(rate: number): "good" | "mid" | "bad" {
  if (rate >= 75) return "good";
  if (rate >= 50) return "mid";
  return "bad";
}

export const TIER_HEX: Record<ReturnType<typeof approvalTier>, string> = {
  good: "#16a34a",
  mid: "#d97706",
  bad: "#dc2626",
};

export const TIER_BADGE_CLASS: Record<ReturnType<typeof approvalTier>, string> = {
  good: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  mid: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20",
  bad: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20",
};

export const STATUS_COLORS: Record<string, string> = {
  approved: "#16a34a",
  declined: "#dc2626",
  pending: "#d97706",
  expired: "#94a3b8",
  cancelled: "#64748b",
};

export const MARKET_NAMES: Record<string, string> = {
  ID: "Indonesia",
  TH: "Thailand",
  PH: "Philippines",
  VN: "Vietnam",
  MY: "Malaysia",
};
