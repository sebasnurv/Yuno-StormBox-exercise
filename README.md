# StormBox Payment Method Performance Dashboard

A dashboard for StormBox Gaming to compare payment method performance (approval rate,
volume, ATV, status breakdown) across five Southeast Asian markets, so they can decide
what to promote or drop before Black Friday.

See [Demo.md](Demo.md) for a walkthrough of the actual insights the dashboard surfaces,
and [Reflection.md](Reflection.md) for tradeoffs and what's next.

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
- **`src/lib/metrics.ts`** — pure functions that aggregate raw transaction rows (`RawTransaction[]`) into per-(market, method) and combined-across-markets stats (`MethodStat[]`), plus weekly approval-rate trend buckets (`TrendPoint[]`). No SQL groupBy gymnastics: at ~5,800 rows it's simplest and fastest to fetch once and aggregate in JS. Kept free of any Prisma import on purpose, so it's a plain, unit-testable function of data in, data out.
- **`src/lib/recommendations.ts`** — rule-based engine: promote (high approval + above-median volume), demote (approval < 45%), investigate (approval dropped ≥12pts from the first third to the last third of the window, with a minimum sample size to avoid noise).
- **`src/lib/format.ts`** — shared formatting/color helpers. `BADGE_TONE_CLASS` (green/amber/red) is the single source of truth for badge styling, consumed by both the approval-rate tier badges and the recommendation-type badges so they can't visually drift apart.
- **`src/lib/dashboard-data.ts`** — the one place that touches Prisma; called from the page's Server Component.
- **`src/app/page.tsx`** — Server Component, fetches + aggregates data server-side, passes it to the client dashboard. `revalidate = 60` caches the rendered page for a minute instead of re-querying and re-aggregating on every single request — this data only changes when the seed script runs, so there's no reason to redo that work per-request.
- **`src/components/dashboard.tsx`** — client component: country filter, sortable table columns, summary cards, recommendations panel, charts, and the methods table. Filtering/sorting is done in-memory against the already-fetched aggregates (fast, no round-trips).
- **`src/components/charts.tsx`** — three Recharts views: horizontal approval-rate bars (green/amber/red by tier), stacked status-breakdown bars, and a multi-line weekly trend chart with method toggles.

## Scripts

```bash
npm run dev       # start the dev server
npm run build     # production build
npm run lint      # eslint
npm run db:seed   # regenerate the transaction dataset
```
