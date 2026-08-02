# StormBox Payment Method Performance Dashboard

A dashboard for StormBox Gaming to compare payment method performance (approval rate,
volume, ATV, status breakdown) across five Southeast Asian markets, so they can decide
what to promote or drop before Black Friday.

## Stack

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Prisma + SQLite + Recharts.

## Setup

```bash
npm install
npx prisma migrate deploy   # creates prisma/dev.db and applies the schema
npm run db:seed             # generates ~5,800 synthetic transactions over 90 days
npm run dev
```

Open http://localhost:3000. A seeded `prisma/dev.db` is already committed, so `npm install && npm run dev` alone is enough to see the dashboard; re-run the seed step above to regenerate fresh (randomized) data.

## Architecture

- **`prisma/schema.prisma`** — single `Transaction` model (timestamp, market, paymentMethod, amountUsd, status) in SQLite. One table is enough for this dataset; no need for normalized payment-method/market tables at this scale.
- **`prisma/seed.ts`** — generates the test dataset using [Faker](https://fakerjs.dev/) for all randomness (weighted method/status selection, transaction amounts, in-day timestamps). Each (market, payment method) pair has a configured weight, a baseline approval rate, and a "failure profile" (e-wallet/bank/card/OTC/QR) that determines how its non-approved transactions split across declined/pending/expired/cancelled — this is what lets the dashboard show *why* a method underperforms, not just that it does. One method (OVO in Indonesia) has a scripted approval-rate decline over the 90 days to exercise the trend/investigate features.
- **`src/lib/metrics.ts`** — pure functions that aggregate raw transaction rows into per-(market, method) and combined-across-markets stats, plus weekly approval-rate trend buckets. No SQL groupBy gymnastics: at ~5,800 rows it's simplest and fastest to fetch once and aggregate in JS.
- **`src/lib/recommendations.ts`** — rule-based engine: promote (high approval + above-median volume), demote (approval < 45%), investigate (approval dropped ≥12pts from the first third to the last third of the window, with a minimum sample size to avoid noise).
- **`src/lib/dashboard-data.ts`** — the one place that touches Prisma; called from the page's Server Component.
- **`src/app/page.tsx`** — Server Component, fetches + aggregates data server-side, passes it to the client dashboard. No API routes needed since there's no client-side refetching (all filtering/sorting happens in memory in the browser).
- **`src/components/dashboard.tsx`** — client component: market filter, sort control, summary cards, recommendations panel, charts, and the methods table. Filtering/sorting is done in-memory against the already-fetched aggregates (fast, no round-trips).
- **`src/components/charts.tsx`** — three Recharts views: horizontal approval-rate bars (green/amber/red by tier), stacked status-breakdown bars, and a multi-line weekly trend chart with method toggles.

## Demo walkthrough

1. Load the dashboard on **All markets** — GCash (89%), PromptPay QR (89%), and Touch'n Go (85%) stand out as strong performers; Local Bank Transfer, ShopeePay, and 7-Eleven sit at the bottom.
2. The **Recommendations** panel immediately surfaces the same story the assignment brief called out: *"Consider removing ShopeePay in VN (39% approval rate)"* and *"Promote GCash in PH (89% approval)"*.
3. Switch the market filter to **Vietnam** — ShopeePay's decline count dominates its failures (mostly `declined`, not `pending`), telling StormBox this is a real acceptance problem, not a UX/timeout issue.
4. Switch to **Indonesia** and check the trend chart with OVO selected — approval rate visibly slides from ~78% to ~52% over the window, and the recommendations panel flags it under "Investigate."
5. Sort by **Volume** to see which methods actually move money, independent of approval rate — useful for weighing "high approval, low volume" methods against "so-so approval, huge volume" ones like Local Bank Transfer.

## Reflection

Given the two-hour budget, the biggest tradeoff was skipping a real backend/API layer: the page is a single Server Component that fetches and aggregates all transactions once per request, and all filtering/sorting after that happens client-side in memory. That's the right call at ~5,800 rows — it's simpler than wiring up API routes with query params, and it's fast — but it wouldn't scale to StormBox's real volume (180k/month) without moving aggregation into the database (SQL `GROUP BY`) or adding pagination/caching.

The recommendations engine is intentionally simple: three threshold-based rules (promote/demote/investigate) rather than anything statistical. It reproduces the exact insights the assignment brief describes (GCash promote, ShopeePay demote, OVO investigate), but it will also flag some false positives on flat-approval-rate methods purely from random week-to-week noise — a real version would want confidence intervals or a minimum effect size relative to that method's own historical variance, not just a fixed point threshold.

With more time, I'd add: a real backend aggregation path (SQL-side grouping) so this survives real transaction volume; a market-vs-market comparison view (not just single-market or all-combined); date-range picking on the trend chart instead of a fixed 90-day window; and tests around the metrics/recommendations logic, which currently has none — I verified it manually against the seeded data instead.
