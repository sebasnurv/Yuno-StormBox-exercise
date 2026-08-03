# Demo Walkthrough

This walks through how StormBox would actually use the dashboard to decide what to
promote or drop before Black Friday. Numbers below are from the committed
`prisma/dev.db` — running `npm run db:seed` regenerates the dataset with fresh
randomized numbers, so exact figures will shift slightly on reseed, but the overall
story (which methods are strong, which are weak, and why) stays consistent by
design.

## 1. Start on "All countries"

Open the dashboard — it defaults to the **Country** filter set to "All countries."
The four KPI cards summarize the whole 90-day window:

| Transactions | Volume | Approval rate | Avg transaction value |
|---|---|---|---|
| 5,799 | $57,114 | 70.4% | $9.85 |

The **Approval rate by method** chart immediately shows the spread StormBox's CFO
was worried about — sorted high to low:

| Method | Approval rate | Transactions | Volume |
|---|---|---|---|
| GCash | 91.0% | 409 | $3,976 |
| Touch'n Go | 89.3% | 346 | $3,291 |
| PromptPay QR | 86.7% | 361 | $3,343 |
| PayMaya | 79.1% | 211 | $2,162 |
| TrueMoney | 75.4% | 505 | $5,218 |
| GrabPay | 74.0% | 854 | $8,788 |
| Visa/Mastercard | 69.0% | 839 | $8,319 |
| 7-Eleven | 62.3% | 114 | $1,190 |
| OVO | 61.6% | 242 | $2,264 |
| Local Bank Transfer | 61.1% | 1,212 | $11,749 |
| ShopeePay | 52.6% | 517 | $5,047 |
| Alfamart | 51.9% | 189 | $1,767 |

That's a 39-point spread between the best and worst method — exactly the kind of
"we have no visibility into which methods are actually working" problem StormBox
escalated.

## 2. Recommendations panel does the triage automatically

Rather than making StormBox eyeball 12 rows across 5 markets, the **Recommendations**
panel surfaces the actionable calls directly:

- **Promote GCash in PH** (91% approval, $9.72 ATV) — a strong e-wallet, worth
  featuring prominently at checkout.
- **Promote Touch'n Go in MY** and **TrueMoney in TH** — same story, different
  markets.
- **Consider removing ShopeePay in VN** (30% approval, 112 declines out of 209) —
  a method actively costing conversions.
- **Investigate Local Bank Transfer in PH** and **Visa/Mastercard in ID** — approval
  rate trending down over the 90-day window, worth a closer look before Black Friday
  rather than after.

## 3. Switch the Country filter to Vietnam — is it declines or timeouts?

Filtering to Vietnam and looking at the **Status breakdown** chart for ShopeePay
answers the second question in the brief: *why* is approval low? ShopeePay in VN
has 63 approved against 112 declined (with only 13 pending / 16 expired) — the
failures are dominated by outright declines, not customers abandoning a slow
pending flow. That's a real acceptance/risk-rules problem on ShopeePay's side, not
a UX or timeout issue StormBox could fix with a better checkout flow.

## 4. Trend chart — catching a decline before it becomes a crisis

The **Approval rate trend (90 days)** chart lets StormBox pick specific methods and
watch their weekly approval rate move. Toggling on a method flagged under
"Investigate" (e.g. Local Bank Transfer or Visa/Mastercard, depending on the current
seed) shows a visible downward slope over the window — the same signal the
recommendations panel is quoting, but with the shape of the decline visible rather
than just two numbers.

## 5. Sort by Volume instead of Approval rate

Clicking the **Volume** column header re-sorts the table (click again to flip
ascending/descending). This answers a different question than approval rate alone:
Local Bank Transfer has middling approval (61.1%) but is the single largest method
by volume ($11,749) — StormBox can't just drop it the way they could ShopeePay,
even though its approval rate is also below average. Approval rate and volume need
to be read together, which is why both are sortable columns rather than a single
fixed ranking.

## Take-away for StormBox

Before Black Friday: promote GCash/Touch'n Go/TrueMoney at checkout in their
respective markets, open an investigation into Local Bank Transfer and
Visa/Mastercard's declining approval trend, and either fix or demote ShopeePay in
Vietnam specifically (it performs fine in other markets — this is a Vietnam-specific
acceptance problem, visible only once you filter by country).
