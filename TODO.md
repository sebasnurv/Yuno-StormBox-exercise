# TODO — StormBox Payment Method Performance Dashboard

Target: fully working core solution in **< 2 hours**. Stack chosen for speed: a Python
generator script producing a CSV/JSON dataset, no backend server — a single static
HTML/JS dashboard (Chart.js or similar via CDN) that loads the data file directly and
computes aggregates client-side. This avoids API/server setup time and still satisfies
"web-based dashboard" + "backend/data processing" (the generation + aggregation script
counts as the data processing layer).

Work in priority order. Stop and ship after each checkpoint if time runs short —
each phase is independently demoable.

## Priority 1 — Data (≈15 min)
- [ ] Write `generate_data.py`: produces `transactions.csv`/`.json`, ≥5,000 rows, 90-day span.
  - Fields: `transaction_id, timestamp, market (ID/TH/PH/VN/MY), payment_method, amount_usd, status`
  - Encode per-market payment method availability (e.g., GCash only in PH, OVO only in ID).
  - Encode per-method baseline approval rate (some 85-92%, some 30-50%), with market-level variance.
  - Status mix overall: approved ~65-70%, declined ~20-25%, pending ~5%, expired ~3-5%, cancelled ~2%.
  - Amounts $2-$50, weighted toward $5-$12.
  - Timestamp distribution: weekend bump; inject a slow decline trend for 1-2 methods (feeds stretch goal #3).
- [ ] Run script, sanity-check row count, status distribution, and per-method/market approval rates.

## Priority 2 — Metrics / aggregation logic (≈20 min)
- [ ] Write aggregation function (Python or JS, whichever the dashboard consumes) that groups by
      `payment_method` (and optionally `market`) to compute:
  - transaction count, total volume, approval rate, ATV, status breakdown counts.
- [ ] Precompute an `aggregates.json` (overall + per-market) if doing client-side charting, so the
      dashboard doesn't need a live backend — keeps this a pure static-file app.
- [ ] Add "all markets combined" view and per-market breakdown in the same output structure.

## Priority 3 — Dashboard UI (≈40 min) — highest point value (20 pts usability + 15 pts filtering)
- [ ] Single `index.html` + JS (Chart.js/ECharts via CDN, no build step) with:
  - Summary cards per payment method: approval rate, volume, ATV, count — color-coded
    (green = high approval, red = low) for instant best/worst scanning.
  - Bar/sorted table comparing all methods, sortable by approval rate / volume / count.
  - Country/market filter (dropdown or tabs) that re-renders all views.
  - Stacked bar or breakdown chart per method showing approved/declined/pending/expired/cancelled
    split (answers "is it declines or pending/expired dragging it down").
- [ ] Verify in browser: load page, switch market filter, confirm numbers change and make sense.

## Priority 4 — Stretch: Trend analysis (≈15 min, time-permitting)
- [ ] Line chart: approval rate over time (weekly buckets) for selected payment method(s).
- [ ] Date-range filter (or at minimum last-30/60/90-day toggle).
- [ ] Highlight methods with a declining trend (reuse the injected decline from data gen).

## Priority 5 — Stretch: Recommendations engine (≈10 min, time-permitting)
- [ ] Simple rule-based generator, e.g.:
  - approval_rate > 80% and volume above median → "Promote X in {market}"
  - approval_rate < 40% → "Consider removing X in {market}"
  - approval_rate dropped >15pts vs first-30-days baseline → "Investigate X in {market}"
- [ ] Render as a short text list on the dashboard.

## Priority 6 — Docs & demo (≈15-20 min, do not skip — 10 pts + required for submission)
- [ ] `README.md`: what this is, how to run (just "open index.html" or `python -m http.server`),
      brief architecture note (generator → aggregates.json → static dashboard), stretch goals status.
- [ ] Take 3-5 annotated screenshots (or a quick screen recording) showing: overall view, market
      filter in action, a clear high-vs-low approval contrast, (stretch) trend chart, (stretch)
      recommendations list.
- [ ] Write 2-3 paragraph reflection: tradeoffs made for time (static file vs real backend, synthetic
      data vs real fraud/edge cases, no auth/persistence), what you'd add with more time (real DB,
      live ingestion API, statistical significance on trend detection, more markets/methods).

## Explicitly out of scope (time constraint)
- No real backend/API/database — static precomputed JSON is sufficient for the requirements.
- No auth, no persistence, no multi-user features.
- No automated tests beyond manual sanity-checking the generated data and dashboard numbers.
