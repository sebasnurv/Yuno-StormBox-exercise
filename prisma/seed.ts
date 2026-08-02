import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DAYS = 90;
const TOTAL_TARGET = 5800;

type FailureProfile = "ewallet" | "bank" | "card" | "otc" | "qr";

interface MethodConfig {
  method: string;
  market: string;
  weight: number;
  approvalStart: number;
  approvalEnd: number;
  failureProfile: FailureProfile;
}

// Relative weight of failed (non-approved) transactions split across
// decline reasons, per payment method category. Bank/OTC lean heavily
// pending/expired (customer has a time window to complete); cards and
// e-wallets lean declined (fraud checks, insufficient funds).
const FAILURE_SPLITS: Record<
  FailureProfile,
  { declined: number; pending: number; expired: number; cancelled: number }
> = {
  ewallet: { declined: 0.75, pending: 0.1, expired: 0.08, cancelled: 0.07 },
  bank: { declined: 0.25, pending: 0.4, expired: 0.28, cancelled: 0.07 },
  card: { declined: 0.82, pending: 0.03, expired: 0.03, cancelled: 0.12 },
  otc: { declined: 0.2, pending: 0.35, expired: 0.38, cancelled: 0.07 },
  qr: { declined: 0.7, pending: 0.15, expired: 0.1, cancelled: 0.05 },
};

const CONFIGS: MethodConfig[] = [
  // Philippines
  { method: "GCash", market: "PH", weight: 32, approvalStart: 0.91, approvalEnd: 0.91, failureProfile: "ewallet" },
  { method: "PayMaya", market: "PH", weight: 18, approvalStart: 0.8, approvalEnd: 0.8, failureProfile: "ewallet" },
  { method: "GrabPay", market: "PH", weight: 13, approvalStart: 0.75, approvalEnd: 0.75, failureProfile: "ewallet" },
  { method: "Local Bank Transfer", market: "PH", weight: 13, approvalStart: 0.62, approvalEnd: 0.62, failureProfile: "bank" },
  { method: "Visa/Mastercard", market: "PH", weight: 14, approvalStart: 0.7, approvalEnd: 0.7, failureProfile: "card" },
  { method: "7-Eleven", market: "PH", weight: 10, approvalStart: 0.55, approvalEnd: 0.55, failureProfile: "otc" },

  // Indonesia
  { method: "OVO", market: "ID", weight: 22, approvalStart: 0.78, approvalEnd: 0.52, failureProfile: "ewallet" },
  { method: "ShopeePay", market: "ID", weight: 14, approvalStart: 0.72, approvalEnd: 0.72, failureProfile: "ewallet" },
  { method: "GrabPay", market: "ID", weight: 9, approvalStart: 0.68, approvalEnd: 0.68, failureProfile: "ewallet" },
  { method: "Local Bank Transfer", market: "ID", weight: 26, approvalStart: 0.58, approvalEnd: 0.58, failureProfile: "bank" },
  { method: "Alfamart", market: "ID", weight: 19, approvalStart: 0.5, approvalEnd: 0.5, failureProfile: "otc" },
  { method: "Visa/Mastercard", market: "ID", weight: 10, approvalStart: 0.65, approvalEnd: 0.65, failureProfile: "card" },

  // Thailand
  { method: "TrueMoney", market: "TH", weight: 28, approvalStart: 0.85, approvalEnd: 0.85, failureProfile: "ewallet" },
  { method: "PromptPay QR", market: "TH", weight: 30, approvalStart: 0.87, approvalEnd: 0.87, failureProfile: "qr" },
  { method: "GrabPay", market: "TH", weight: 10, approvalStart: 0.7, approvalEnd: 0.7, failureProfile: "ewallet" },
  { method: "Local Bank Transfer", market: "TH", weight: 17, approvalStart: 0.6, approvalEnd: 0.6, failureProfile: "bank" },
  { method: "Visa/Mastercard", market: "TH", weight: 15, approvalStart: 0.72, approvalEnd: 0.72, failureProfile: "card" },

  // Vietnam
  { method: "ShopeePay", market: "VN", weight: 20, approvalStart: 0.34, approvalEnd: 0.34, failureProfile: "ewallet" },
  { method: "GrabPay", market: "VN", weight: 20, approvalStart: 0.73, approvalEnd: 0.73, failureProfile: "ewallet" },
  { method: "Local Bank Transfer", market: "VN", weight: 26, approvalStart: 0.6, approvalEnd: 0.6, failureProfile: "bank" },
  { method: "Visa/Mastercard", market: "VN", weight: 20, approvalStart: 0.68, approvalEnd: 0.68, failureProfile: "card" },
  { method: "TrueMoney", market: "VN", weight: 14, approvalStart: 0.55, approvalEnd: 0.55, failureProfile: "ewallet" },

  // Malaysia
  { method: "Touch'n Go", market: "MY", weight: 30, approvalStart: 0.88, approvalEnd: 0.88, failureProfile: "ewallet" },
  { method: "GrabPay", market: "MY", weight: 20, approvalStart: 0.77, approvalEnd: 0.77, failureProfile: "ewallet" },
  { method: "ShopeePay", market: "MY", weight: 14, approvalStart: 0.7, approvalEnd: 0.7, failureProfile: "ewallet" },
  { method: "Local Bank Transfer", market: "MY", weight: 21, approvalStart: 0.63, approvalEnd: 0.63, failureProfile: "bank" },
  { method: "Visa/Mastercard", market: "MY", weight: 15, approvalStart: 0.72, approvalEnd: 0.72, failureProfile: "card" },
];

const MARKETS = ["ID", "TH", "PH", "VN", "MY"];

function weightedPick<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function randomAmount(): number {
  const r = Math.random();
  let amount: number;
  if (r < 0.7) amount = 5 + Math.random() * 7; // $5-12, most common
  else if (r < 0.9) amount = 2 + Math.random() * 3; // $2-5
  else amount = 12 + Math.random() * 38; // $12-50
  return Math.round(amount * 100) / 100;
}

// Fri/Sat/Sun get more transaction volume.
function dayOfWeekMultiplier(date: Date): number {
  const day = date.getDay(); // 0=Sun..6=Sat
  if (day === 5) return 1.3; // Fri
  if (day === 6) return 1.5; // Sat
  if (day === 0) return 1.4; // Sun
  return 1.0;
}

function pickStatus(approvalRate: number, profile: FailureProfile): string {
  if (Math.random() < approvalRate) return "approved";
  const split = FAILURE_SPLITS[profile];
  const r = Math.random();
  if (r < split.declined) return "declined";
  if (r < split.declined + split.pending) return "pending";
  if (r < split.declined + split.pending + split.expired) return "expired";
  return "cancelled";
}

async function main() {
  const now = new Date();
  const startDay = new Date(now);
  startDay.setDate(startDay.getDate() - DAYS);

  // Precompute per-day weight (weekend bump) so we can distribute
  // TOTAL_TARGET transactions realistically across the 90-day window.
  const dayWeights: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const date = new Date(startDay);
    date.setDate(date.getDate() + d);
    dayWeights.push(dayOfWeekMultiplier(date));
  }
  const dayWeightSum = dayWeights.reduce((a, b) => a + b, 0);

  const rows: {
    timestamp: Date;
    market: string;
    paymentMethod: string;
    amountUsd: number;
    status: string;
  }[] = [];

  for (let d = 0; d < DAYS; d++) {
    const dayCount = Math.round((TOTAL_TARGET * dayWeights[d]) / dayWeightSum);
    const progress = d / (DAYS - 1); // 0 at day0, 1 at last day (for trend interpolation)

    for (let i = 0; i < dayCount; i++) {
      const market = MARKETS[Math.floor(Math.random() * MARKETS.length)];
      const configsForMarket = CONFIGS.filter((c) => c.market === market);
      const config = weightedPick(configsForMarket);

      const approvalRate =
        config.approvalStart + (config.approvalEnd - config.approvalStart) * progress;

      const date = new Date(startDay);
      date.setDate(date.getDate() + d);
      date.setHours(
        Math.floor(Math.random() * 24),
        Math.floor(Math.random() * 60),
        Math.floor(Math.random() * 60),
        0,
      );

      rows.push({
        timestamp: date,
        market,
        paymentMethod: config.method,
        amountUsd: randomAmount(),
        status: pickStatus(approvalRate, config.failureProfile),
      });
    }
  }

  console.log(`Seeding ${rows.length} transactions...`);

  await prisma.transaction.deleteMany();

  const BATCH = 500;
  for (let i = 0; i < rows.length; i += BATCH) {
    await prisma.transaction.createMany({ data: rows.slice(i, i + BATCH) });
  }

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
