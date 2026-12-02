import type {
  EventItem,
  TalentRequest,
  TicketOrderWithEvent,
  WalletTransaction,
} from "@/lib/types";

export type MonthlyEarnings = {
  /** YYYY-MM */
  month: string;
  total: number;
};

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Credits per calendar month, oldest first, over the last `months` months. */
export function groupEarningsByMonth(
  transactions: WalletTransaction[],
  months: number,
  now: Date = new Date(),
): MonthlyEarnings[] {
  const buckets = new Map<string, number>();

  for (let i = months - 1; i >= 0; i -= 1) {
    buckets.set(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))), 0);
  }

  for (const txn of transactions) {
    if (txn.kind !== "credit") continue;
    const key = monthKey(new Date(txn.createdAt));
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + txn.amount);
  }

  return [...buckets].map(([month, total]) => ({ month, total }));
}

export type Period = "7d" | "30d" | "year";

export const PERIODS: { id: Period; label: string; days: number }[] = [
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "year", label: "This year", days: 365 },
];

/** A metric tile plus the series and breakdown behind it. */
export type Metric = {
  id: string;
  label: string;
  value: string;
  delta: string;
  up: boolean;
  /** One point per bucket, oldest first. Empty means no data yet. */
  series: number[];
  rows: { name: string; meta: string; value: string }[];
  /** Shown when the series is empty. */
  empty: string;
};

function withinPeriod(iso: string, days: number) {
  const age = Date.now() - new Date(iso).getTime();
  return age >= 0 && age <= days * 24 * 60 * 60 * 1000;
}

/**
 * Buckets records into `count` equal slices of the period, oldest first,
 * so the chart has a fixed width whichever period is chosen.
 */
function bucket<T>(
  records: T[],
  days: number,
  count: number,
  at: (record: T) => string,
  weight: (record: T) => number,
) {
  const slices = new Array<number>(count).fill(0);
  const span = (days * 24 * 60 * 60 * 1000) / count;
  const start = Date.now() - days * 24 * 60 * 60 * 1000;

  for (const record of records) {
    const time = new Date(at(record)).getTime();
    if (time < start || time > Date.now()) continue;
    const index = Math.min(count - 1, Math.floor((time - start) / span));
    slices[index] += weight(record);
  }
  return slices;
}

/** A running total, which is how the design draws cumulative counts. */
function cumulative(slices: number[]) {
  let running = 0;
  return slices.map((value) => (running += value));
}

function hasAny(slices: number[]) {
  return slices.some((value) => value > 0);
}

export function creatorMetrics(
  transactions: WalletTransaction[],
  requests: TalentRequest[],
  events: EventItem[],
  days: number,
  money: (amount: number) => string,
): Metric[] {
  const credits = transactions.filter((txn) => txn.kind === "credit");
  const inPeriod = credits.filter((txn) => withinPeriod(txn.createdAt, days));
  const revenue = inPeriod.reduce((sum, txn) => sum + txn.amount, 0);

  const ticketRevenue = events.reduce(
    (sum, event) =>
      sum + event.ticketTiers.reduce((t, tier) => t + tier.price * tier.quantitySold, 0),
    0,
  );
  const ticketsSold = events.reduce(
    (sum, event) => sum + event.ticketTiers.reduce((t, tier) => t + tier.quantitySold, 0),
    0,
  );
  const requestRevenue = requests
    .filter((request) => request.status === "completed")
    .reduce((sum, request) => sum + request.amount, 0);

  const revenueSeries = cumulative(
    bucket(inPeriod, days, 10, (txn) => txn.createdAt, (txn) => txn.amount),
  );
  const eventSeries = cumulative(
    bucket(events, days, 10, (event) => event.createdAt, () => 1),
  );
  const requestSeries = cumulative(
    bucket(requests, days, 10, (request) => request.createdAt, () => 1),
  );

  return [
    {
      id: "revenue",
      label: "Total revenue",
      value: money(revenue),
      delta: inPeriod.length > 0 ? `${inPeriod.length} payments` : "—",
      up: true,
      series: hasAny(revenueSeries) ? revenueSeries : [],
      empty: "Earnings from requests and ticket sales show up here.",
      rows: [
        { name: "Ticket sales", meta: `${ticketsSold} sold`, value: money(ticketRevenue) },
        {
          name: "Video requests",
          meta: `${requests.filter((r) => r.status === "completed").length} delivered`,
          value: money(requestRevenue),
        },
      ],
    },
    {
      id: "events",
      label: "Events created",
      value: String(events.length),
      delta: events.length > 0 ? `${events.length} live` : "—",
      up: true,
      series: hasAny(eventSeries) ? eventSeries : [],
      empty: "Create an event and its sales land here.",
      rows: events.map((event) => {
        const sold = event.ticketTiers.reduce((sum, tier) => sum + tier.quantitySold, 0);
        const total = event.ticketTiers.reduce((sum, tier) => sum + tier.quantityAvailable, 0);
        return {
          name: event.title,
          meta: event.city,
          value: `${sold}/${total} sold`,
        };
      }),
    },
    {
      id: "requests",
      label: "Requests received",
      value: String(requests.length),
      delta: requests.filter((r) => r.status === "submitted").length > 0 ? "new" : "—",
      up: true,
      series: hasAny(requestSeries) ? requestSeries : [],
      empty: "When fans request videos, you'll see them here.",
      rows: requests.map((request) => ({
        name: request.occasion ?? request.type,
        meta: request.status,
        value: money(request.amount),
      })),
    },
  ];
}

export function fanMetrics(
  orders: TicketOrderWithEvent[],
  requests: TalentRequest[],
  days: number,
  money: (amount: number) => string,
): Metric[] {
  const tickets = orders.reduce(
    (sum, order) => sum + order.items.reduce((n, item) => n + item.quantity, 0),
    0,
  );
  const spentOnTickets = orders.reduce((sum, order) => sum + order.total, 0);
  const spentOnRequests = requests.reduce((sum, request) => sum + request.amount, 0);

  const ticketSeries = cumulative(
    bucket(orders, days, 10, (order) => order.createdAt, (order) =>
      order.items.reduce((n, item) => n + item.quantity, 0),
    ),
  );
  const requestSeries = cumulative(
    bucket(requests, days, 10, (request) => request.createdAt, () => 1),
  );
  const spendSeries = cumulative(
    bucket(orders, days, 10, (order) => order.createdAt, (order) => order.total),
  );

  return [
    {
      id: "tickets",
      label: "Tickets bought",
      value: String(tickets),
      delta: orders.length > 0 ? `${orders.length} orders` : "—",
      up: true,
      series: hasAny(ticketSeries) ? ticketSeries : [],
      empty: "Buy a ticket and it shows up here.",
      rows: orders.map((order) => ({
        name: order.event.title,
        meta: order.items.map((item) => `${item.tierName} × ${item.quantity}`).join(", "),
        value: money(order.total),
      })),
    },
    {
      id: "sent",
      label: "Requests sent",
      value: String(requests.length),
      delta: requests.length > 0 ? `${requests.length} total` : "—",
      up: true,
      series: hasAny(requestSeries) ? requestSeries : [],
      empty: "Request a video from a creator to see your history.",
      rows: requests.map((request) => ({
        name: request.occasion ?? request.type,
        meta: request.status,
        value: money(request.amount),
      })),
    },
    {
      id: "spend",
      label: "Total spend",
      value: money(spentOnTickets + spentOnRequests),
      delta: "—",
      up: false,
      series: hasAny(spendSeries) ? spendSeries : [],
      empty: "Nothing spent in this period.",
      rows: [
        { name: "Tickets", meta: `${tickets} tickets`, value: money(spentOnTickets) },
        {
          name: "Video requests",
          meta: `${requests.length} requests`,
          value: money(spentOnRequests),
        },
      ],
    },
  ];
}

/** SVG points for the chart's line, in the design's 600×200 viewBox. */
export function chartPoints(series: number[]) {
  if (series.length === 0) return { line: "", area: "" };
  const max = Math.max(1, ...series);
  const line = series
    .map((value, i) => {
      const x = series.length === 1 ? 300 : (i / (series.length - 1)) * 600;
      return `${x},${190 - (value / max) * 170}`;
    })
    .join(" ");
  return { line, area: `0,200 ${line} 600,200` };
}
