"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarBlank,
  Camera,
  CalendarPlus,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  MapPin,
  NavigationArrow,
  Ticket as TicketIcon,
} from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { TicketQr } from "@/components/tickets/TicketQr";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchOrdersForBuyer } from "@/lib/api/orders";
import { eventPhotos } from "@/lib/images";
import type { TicketOrderWithEvent } from "@/lib/types";

const WHEN = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Africa/Lagos",
});

const TIME = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Lagos",
});

/** ICU data differs between Node and the browser, so compose the parts. */
function formatWhen(iso: string) {
  const parts = WHEN.formatToParts(new Date(iso)).filter((p) => p.type !== "literal");
  return parts.map((p) => p.value).join(" ");
}

/** A calendar file the phone can open, built from the order itself. */
function icsHref(order: TicketOrderWithEvent) {
  const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Fannero//Tickets//EN",
    "BEGIN:VEVENT",
    `UID:${order.reference}@fannero`,
    `DTSTART:${stamp(new Date(order.event.startsAt).toISOString())}`,
    `SUMMARY:${order.event.title}`,
    `LOCATION:${order.event.venue}, ${order.event.city}`,
    `DESCRIPTION:Booking reference ${order.reference}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

function mapsHref(order: TicketOrderWithEvent) {
  const where = `${order.event.venue}, ${order.event.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
}

export default function TicketsPage() {
  return (
    <RequireAuth>
      <TicketsView />
    </RequireAuth>
  );
}

function TicketsView() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<TicketOrderWithEvent[] | null>(null);
  // Captured when the list loads rather than read during render, which
  // would make rendering impure (and the past/upcoming split jitter).
  const [now, setNow] = useState(0);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  useEffect(() => {
    if (!user) return;
    fetchOrdersForBuyer(user.id, user.email).then((result) => {
      setOrders(result);
      setNow(Date.now());
    });
  }, [user]);

  const shown = useMemo(() => {
    if (orders === null) return [];
    return orders.filter((order) => {
      const past = new Date(order.event.startsAt).getTime() < now;
      return tab === "past" ? past : !past;
    });
  }, [orders, now, tab]);

  const photos = eventPhotos(shown.map((order) => order.event));

  const counts = {
    upcoming: (orders ?? []).filter((o) => new Date(o.event.startsAt).getTime() >= now).length,
    past: (orders ?? []).filter((o) => new Date(o.event.startsAt).getTime() < now).length,
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <header>
          <h1 className="mb-1 text-headline-lg tracking-[-0.025em]">My tickets</h1>
          <p className="text-sm text-muted-foreground">
            Show the code at the door. Everything you&rsquo;ve booked lives here.
          </p>
        </header>

        {orders === null ? (
          <p className="py-10 text-center text-body-md text-muted-foreground">
            Loading your tickets…
          </p>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<TicketIcon size={26} />}
            title="No tickets yet"
            body="Tickets you buy show up here, ready to show on the door."
            action={{ label: "Browse events", href: "/events" }}
          />
        ) : (
          <>
            <div className="flex gap-2">
              {(["upcoming", "past"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={tab === id}
                  onClick={() => setTab(id)}
                  className={`h-9 rounded-pill border px-4 text-[13px] font-semibold capitalize ${
                    tab === id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-card text-foreground"
                  }`}
                >
                  {id} {counts[id]}
                </button>
              ))}
            </div>

            {shown.length === 0 ? (
              <EmptyState
                icon={<TicketIcon size={26} />}
                title={tab === "past" ? "Nothing past yet" : "Nothing coming up"}
                body={
                  tab === "past"
                    ? "Events you've been to will be kept here."
                    : "Book something and it'll be waiting here."
                }
                action={{ label: "Browse events", href: "/events" }}
              />
            ) : (
              <ul className="flex flex-col gap-6">
                {shown.map((order, index) => (
                  <li key={order.id}>
                    <TicketStub
                      order={order}
                      photo={photos[index]}
                      upcoming={tab === "upcoming"}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function TicketStub({
  order,
  photo,
  upcoming,
}: {
  order: TicketOrderWithEvent;
  photo: string;
  upcoming: boolean;
}) {
  // One admission per unit bought, each with its own code for the door.
  const admissions = order.items.flatMap((item) =>
    Array.from({ length: item.quantity }, (_, i) => ({
      tier: item.tierName,
      code: `${order.reference}-${String(i + 1).padStart(2, "0")}`,
    })),
  );
  const [at, setAt] = useState(0);
  const ticket = admissions[Math.min(at, admissions.length - 1)];

  return (
    <article className="flex flex-wrap overflow-hidden rounded-[28px] border border-border bg-card">
      <div className="flex min-w-0 flex-1 basis-[300px] flex-col">
        <div className="relative aspect-[16/8] overflow-hidden bg-indigo-900">
          {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
          <img src={photo} alt="" className="size-full object-cover" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(to top,rgba(14,12,48,.9),rgba(14,12,48,0) 70%)",
            }}
          />
          <span
            className={`pointer-events-none absolute left-4 top-4 flex h-7 items-center gap-1.5 rounded-pill px-3 text-xs font-bold ${
              upcoming ? "bg-cta text-cta-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {upcoming ? <Clock size={13} weight="bold" /> : <CheckCircle size={13} weight="bold" />}
            {upcoming ? "Upcoming" : "Past"}
          </span>

          <div className="pointer-events-none absolute inset-x-4 bottom-3.5 text-white">
            <div className="text-title-lg tracking-[-0.02em]">{order.event.title}</div>
            <div className="mt-1 flex flex-wrap gap-3.5 text-[13px] text-indigo-100">
              <span className="flex items-center gap-1.5">
                <CalendarBlank size={14} weight="bold" />
                {formatWhen(order.event.startsAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={14} weight="bold" />
                {order.event.venue}
              </span>
            </div>
          </div>
        </div>

        <dl className="grid gap-3.5 px-5 py-[18px] [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
          <div>
            <dt className="text-xs text-muted-foreground">Ticket holder</dt>
            <dd className="text-sm font-bold">{order.buyerName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Tier</dt>
            <dd className="text-sm font-bold">{ticket?.tier ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Doors</dt>
            <dd className="text-sm font-bold">{TIME.format(new Date(order.event.startsAt))}</dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap gap-2 px-5 pb-5">
          {upcoming ? (
            <>
            <a
              href={icsHref(order)}
              download={`${order.reference}.ics`}
              className="flex h-11 items-center gap-2 rounded-pill bg-cta px-[18px] text-sm font-bold text-cta-foreground hover:bg-lime-300"
            >
              <CalendarPlus size={16} weight="bold" />
              Add to calendar
            </a>
            <a
              href={mapsHref(order)}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 items-center gap-2 rounded-pill border border-input px-4 text-sm font-bold text-foreground hover:bg-accent"
            >
              <NavigationArrow size={16} weight="bold" />
              Directions
            </a>
            </>
          ) : null}
          {/* Make a post about it — the design reaches the booth from here. */}
          <Link
            href={`/photo-booth?event=${order.event.id}&mode=${upcoming ? "going" : "was"}`}
            className="flex h-11 items-center gap-2 rounded-pill border border-input px-4 text-sm font-bold text-foreground hover:bg-accent"
          >
            <Camera size={16} weight="bold" />
            Photo booth
          </Link>
        </div>
      </div>

      {/* The stub: perforated edge, notched corners, and the door code. */}
      <div className="relative flex min-w-[min(100%,260px)] flex-[0_1_300px] flex-col items-center justify-center gap-3 border-l-2 border-dashed border-border bg-muted px-5 py-6">
        <span
          aria-hidden
          className="absolute -left-3.5 -top-3.5 size-7 rounded-full bg-background"
        />
        <span
          aria-hidden
          className="absolute -bottom-3.5 -left-3.5 size-7 rounded-full bg-background"
        />

        <div className="relative size-[200px] rounded-[20px] bg-white p-3 shadow-sm">
          <TicketQr
            value={ticket?.code ?? order.reference}
            label={`Entry code ${ticket?.code ?? order.reference}`}
          />
        </div>

        <div className="font-mono text-sm font-semibold tracking-[0.08em]">
          {ticket?.code ?? order.reference}
        </div>

        {admissions.length > 1 ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Previous ticket"
              onClick={() => setAt((i) => (i - 1 + admissions.length) % admissions.length)}
              className="grid size-8 place-items-center rounded-full border border-input bg-card text-foreground"
            >
              <CaretLeft size={14} weight="bold" />
            </button>
            <span className="text-[13px] font-bold">
              Ticket {at + 1} of {admissions.length}
            </span>
            <button
              type="button"
              aria-label="Next ticket"
              onClick={() => setAt((i) => (i + 1) % admissions.length)}
              className="grid size-8 place-items-center rounded-full border border-input bg-card text-foreground"
            >
              <CaretRight size={14} weight="bold" />
            </button>
          </div>
        ) : null}

        <span className="flex items-center gap-1.5 text-center text-xs text-muted-foreground">
          <TicketIcon size={13} weight="bold" />
          {upcoming ? "Show this at the door" : "Kept for your records"}
        </span>
      </div>
    </article>
  );
}
