"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowSquareOut,
  CalendarBlank,
  ChartLineUp,
  MapPin,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchEventById } from "@/lib/api/events";
import { availableQuantity } from "@/lib/pricing";
import { dateTimeLabel, money } from "@/lib/format";
import { eventPhoto } from "@/lib/images";
import type { EventItem } from "@/lib/types";

export default function TalentEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <RequireAuth role="talent">
      <HostedEventView paramsPromise={params} />
    </RequireAuth>
  );
}

function HostedEventView({ paramsPromise }: { paramsPromise: Promise<{ id: string }> }) {
  const { id } = use(paramsPromise);
  const { user } = useAuth();
  const [event, setEvent] = useState<EventItem | null | undefined>(undefined);

  useEffect(() => {
    fetchEventById(id).then((result) => setEvent(result ?? null));
  }, [id]);

  if (event === undefined || !user) {
    return (
      <AppShell>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  if (event === null || event.hostTalentId !== user.id) {
    notFound();
  }

  const revenue = event.ticketTiers.reduce(
    (sum, tier) => sum + tier.price * tier.quantitySold,
    0,
  );
  const sold = event.ticketTiers.reduce((sum, tier) => sum + tier.quantitySold, 0);
  const capacity = event.ticketTiers.reduce((sum, tier) => sum + tier.quantityAvailable, 0);
  const sellThrough = capacity === 0 ? 0 : Math.round((sold / capacity) * 100);

  const tiles = [
    { label: "Revenue", value: money(revenue) },
    { label: "Tickets sold", value: `${sold.toLocaleString("en-US")} / ${capacity.toLocaleString("en-US")}` },
    { label: "Sell-through", value: capacity === 0 ? "—" : `${sellThrough}%` },
  ];

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <Link
          href="/events?tab=hosting"
          className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
        >
          <ArrowLeft size={14} weight="bold" />
          My events
        </Link>

        {/* Same hero shape as the public page, so an organizer recognises
            their own event at a glance. */}
        <div className="relative flex min-h-[clamp(200px,32vw,300px)] flex-col justify-end gap-3 overflow-hidden rounded-[28px] bg-indigo-900 p-[clamp(20px,5vw,36px)] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
          <img
            src={eventPhoto(event.id, event.title)}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4"
            style={{
              background: "linear-gradient(to top,rgba(14,12,48,.92),rgba(14,12,48,0))",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[60px] -top-[60px] size-[260px]"
            style={{
              background:
                "repeating-linear-gradient(45deg,var(--lime-400) 0 14px,transparent 14px 34px)",
              clipPath: "polygon(40% 0,100% 0,100% 60%)",
            }}
          />

          <h1 className="relative m-0 text-headline-lg tracking-[-0.025em]">{event.title}</h1>
          <div className="relative flex flex-wrap gap-5 text-sm font-semibold text-indigo-100">
            <span className="flex items-center gap-1.5">
              <CalendarBlank size={14} weight="bold" />
              {dateTimeLabel(event.startsAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={14} weight="bold" />
              {event.venue}, {event.city}
            </span>
          </div>

          <div className="relative mt-1 flex flex-wrap gap-2">
            <Link
              href={`/events/${event.id}`}
              className="flex h-10 items-center gap-1.5 rounded-pill bg-cta px-4 text-[13px] font-bold text-cta-foreground"
            >
              <ArrowSquareOut size={14} weight="bold" />
              View public page
            </Link>
            <Link
              href="/analytics"
              className="flex h-10 items-center gap-1.5 rounded-pill bg-indigo-800 px-4 text-[13px] font-bold text-white"
            >
              <ChartLineUp size={14} weight="bold" />
              Analytics
            </Link>
          </div>
        </div>

        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          {tiles.map((tile) => (
            <div
              key={tile.label}
              className="flex flex-col gap-1.5 rounded-[18px] bg-card px-5 py-4 shadow-xs"
            >
              <span className="text-[13px] font-semibold text-muted-foreground">
                {tile.label}
              </span>
              <span
                data-count="1"
                className="text-[26px] font-extrabold tracking-[-0.03em]"
              >
                {tile.value}
              </span>
            </div>
          ))}
        </div>

        <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
          <h2 className="m-0 text-title-lg">Tickets</h2>

          {event.ticketTiers.map((tier) => {
            const left = availableQuantity(tier);
            const pct =
              tier.quantityAvailable === 0
                ? 0
                : Math.round((tier.quantitySold / tier.quantityAvailable) * 100);
            return (
              <div key={tier.id} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-bold">
                    {tier.name} · {tier.price === 0 ? "Free" : money(tier.price)}
                  </span>
                  <span className="text-muted-foreground">
                    {tier.quantitySold} sold · {left} left
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-pill bg-muted">
                  <div
                    data-grow="1"
                    className="h-full rounded-pill bg-primary"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
