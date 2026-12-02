"use client";

import { useEffect, useMemo, useState } from "react";
import { ChartLine } from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchTransactions } from "@/lib/api/wallet";
import { fetchRequestsByTalentId, fetchRequestsForFan } from "@/lib/api/requests";
import { fetchEventsByTalentId } from "@/lib/api/events";
import { fetchOrdersForBuyer } from "@/lib/api/orders";
import {
  PERIODS,
  chartPoints,
  creatorMetrics,
  fanMetrics,
  type Period,
} from "@/lib/analytics";
import { money } from "@/lib/format";
import type {
  EventItem,
  TalentRequest,
  TicketOrderWithEvent,
  WalletTransaction,
} from "@/lib/types";

type Scope = "creator" | "fan";

export default function AnalyticsPage() {
  return (
    <RequireAuth>
      <AnalyticsView />
    </RequireAuth>
  );
}

function AnalyticsView() {
  const { user } = useAuth();
  const [scope, setScope] = useState<Scope>("creator");
  const [period, setPeriod] = useState<Period>("30d");
  const [selected, setSelected] = useState(0);

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [received, setReceived] = useState<TalentRequest[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [orders, setOrders] = useState<TicketOrderWithEvent[]>([]);
  const [sent, setSent] = useState<TalentRequest[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    Promise.all([
      user.talentProfile ? fetchTransactions(user.id) : Promise.resolve([]),
      user.talentProfile ? fetchRequestsByTalentId(user.id) : Promise.resolve([]),
      user.talentProfile ? fetchEventsByTalentId(user.id) : Promise.resolve([]),
      fetchOrdersForBuyer(user.id, user.email),
      fetchRequestsForFan(user.id),
    ]).then(([txns, inbox, hosted, bought, asked]) => {
      if (!live) return;
      setTransactions(txns);
      setReceived(inbox);
      setEvents(hosted);
      setOrders(bought);
      setSent(asked);
      setLoaded(true);
      // Someone with no creator side lands on their fan figures.
      if (!user.talentProfile) setScope("fan");
    });
    return () => {
      live = false;
    };
  }, [user]);

  const days = PERIODS.find((p) => p.id === period)?.days ?? 30;

  const metrics = useMemo(
    () =>
      scope === "creator"
        ? creatorMetrics(transactions, received, events, days, money)
        : fanMetrics(orders, sent, days, money),
    [scope, transactions, received, events, orders, sent, days],
  );

  const current = metrics[Math.min(selected, metrics.length - 1)];
  const { line, area } = chartPoints(current.series);
  const hasData = current.series.length > 0;

  if (!user) return null;

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-headline-lg tracking-[-0.025em]">Overview</h1>

          <div className="flex flex-wrap gap-2">
            {user.talentProfile ? (
              <div className="flex rounded-pill bg-card p-1 shadow-xs">
                {(
                  [
                    ["creator", "As creator"],
                    ["fan", "As fan"],
                  ] as const
                ).map(([id, label]) => {
                  const on = scope === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setScope(id);
                        setSelected(0);
                      }}
                      className={`h-9 rounded-pill px-4 text-[13px] font-bold ${
                        on ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <select
              value={period}
              aria-label="Period"
              onChange={(event) => setPeriod(event.target.value as Period)}
              className="h-11 rounded-xl border border-input bg-card px-3 text-[13px] font-semibold text-foreground"
            >
              {PERIODS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          {metrics.map((metric, index) => {
            const on = index === selected;
            return (
              <button
                key={metric.id}
                type="button"
                aria-pressed={on}
                onClick={() => setSelected(index)}
                className={`flex flex-col gap-1.5 rounded-[18px] px-5 py-4 text-left shadow-xs ${
                  on ? "bg-primary text-primary-foreground" : "bg-card text-foreground"
                }`}
              >
                <span className="text-[13px] font-semibold opacity-80">{metric.label}</span>
                <span className="text-[26px] font-extrabold tracking-[-0.03em]">
                  {loaded ? metric.value : "—"}
                </span>
                <span
                  className={`flex h-[22px] items-center self-start rounded px-2 text-[11px] font-bold ${
                    on
                      ? "bg-cta text-cta-foreground"
                      : metric.up
                        ? "bg-success-soft text-success"
                        : "bg-danger-soft text-destructive"
                  }`}
                >
                  {metric.delta}
                </span>
              </button>
            );
          })}
        </div>

        <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="text-title-lg">{current.label} over time</h2>

          {hasData ? (
            <>
              <svg
                viewBox="0 0 600 200"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${current.label} over the ${PERIODS.find((p) => p.id === period)?.label.toLowerCase()}`}
                className="block h-[220px] w-full overflow-visible"
              >
                {[50, 100, 150].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="600"
                    y2={y}
                    stroke="var(--border)"
                    strokeDasharray="4 6"
                  />
                ))}
                <polygon points={area} fill="var(--indigo-300)" opacity="0.35" />
                <polyline
                  points={line}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{days} days ago</span>
                <span>Today</span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <ChartLine size={32} weight="bold" className="text-muted-foreground" />
              <div className="font-bold">Nothing here yet</div>
              <div className="text-[13px] text-muted-foreground">{current.empty}</div>
            </div>
          )}
        </section>

        <section className="flex flex-col rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="mb-2 text-title-lg">Breakdown</h2>
          {current.rows.length === 0 ? (
            <p className="m-0 text-sm text-muted-foreground">No activity in this period.</p>
          ) : (
            current.rows.map((row) => (
              <div
                key={`${row.name}-${row.value}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-3 text-sm"
              >
                <span className="min-w-0 flex-1 truncate font-bold">{row.name}</span>
                <span className="truncate text-muted-foreground">{row.meta}</span>
                <span className="min-w-[90px] text-right font-bold">{row.value}</span>
              </div>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
}
