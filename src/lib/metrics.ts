export interface StatusCounts {
  approved: number;
  declined: number;
  pending: number;
  expired: number;
  cancelled: number;
}

export interface MethodStat extends StatusCounts {
  market: string; // "ALL" = combined across markets
  paymentMethod: string;
  count: number;
  volume: number;
  approvalRate: number; // 0-100
  atv: number;
}

export interface TrendPoint {
  weekStart: string; // ISO date (yyyy-mm-dd)
  market: string; // "ALL" or specific market
  paymentMethod: string;
  count: number;
  approved: number;
  approvalRate: number; // 0-100
}

export type RawTransaction = {
  timestamp: Date;
  market: string;
  paymentMethod: string;
  amountUsd: number;
  status: string;
};

function emptyCounts(): StatusCounts {
  return { approved: 0, declined: 0, pending: 0, expired: 0, cancelled: 0 };
}

export function aggregateMethodStats(txs: RawTransaction[]): MethodStat[] {
  const groups = new Map<
    string,
    { market: string; paymentMethod: string; volume: number; counts: StatusCounts }
  >();

  function addTo(market: string, method: string, tx: RawTransaction) {
    const key = `${market}::${method}`;
    let group = groups.get(key);
    if (!group) {
      group = { market, paymentMethod: method, volume: 0, counts: emptyCounts() };
      groups.set(key, group);
    }
    group.volume += tx.amountUsd;
    group.counts[tx.status as keyof StatusCounts] += 1;
  }

  for (const tx of txs) {
    addTo(tx.market, tx.paymentMethod, tx);
    addTo("ALL", tx.paymentMethod, tx);
  }

  return Array.from(groups.values()).map((group) => {
    const count = Object.values(group.counts).reduce((a, b) => a + b, 0);
    return {
      market: group.market,
      paymentMethod: group.paymentMethod,
      count,
      volume: group.volume,
      approvalRate: count ? (group.counts.approved / count) * 100 : 0,
      atv: count ? group.volume / count : 0,
      ...group.counts,
    };
  });
}

function weekStartISO(date: Date): string {
  const d = new Date(date);
  const diff = d.getDay(); // days since Sunday
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export function aggregateWeeklyTrend(txs: RawTransaction[]): TrendPoint[] {
  const groups = new Map<
    string,
    { weekStart: string; market: string; paymentMethod: string; count: number; approved: number }
  >();

  function addTo(weekStart: string, market: string, method: string, approved: boolean) {
    const key = `${weekStart}::${market}::${method}`;
    let group = groups.get(key);
    if (!group) {
      group = { weekStart, market, paymentMethod: method, count: 0, approved: 0 };
      groups.set(key, group);
    }
    group.count += 1;
    if (approved) group.approved += 1;
  }

  for (const tx of txs) {
    const weekStart = weekStartISO(tx.timestamp);
    const approved = tx.status === "approved";
    addTo(weekStart, tx.market, tx.paymentMethod, approved);
    addTo(weekStart, "ALL", tx.paymentMethod, approved);
  }

  return Array.from(groups.values())
    .map((group) => ({ ...group, approvalRate: group.count ? (group.approved / group.count) * 100 : 0 }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
}
