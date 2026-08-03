import type { StatusCounts } from "./metrics";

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

/**
 * Shared green/amber/red badge tones (bg + text + dark-mode text + border).
 * Used for both approval-rate tiers and recommendation-type badges so the
 * two never drift out of sync with each other.
 */
export type BadgeTone = "green" | "amber" | "red";

export const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20",
  red: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20",
};

const TIER_TONE: Record<ReturnType<typeof approvalTier>, BadgeTone> = {
  good: "green",
  mid: "amber",
  bad: "red",
};

export const TIER_BADGE_CLASS: Record<ReturnType<typeof approvalTier>, string> = {
  good: BADGE_TONE_CLASS[TIER_TONE.good],
  mid: BADGE_TONE_CLASS[TIER_TONE.mid],
  bad: BADGE_TONE_CLASS[TIER_TONE.bad],
};

export const STATUS_COLORS: Record<keyof StatusCounts, string> = {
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
