"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowSquareOut,
  ChartBar,
  GraduationCap,
  MusicNotes,
  Plus,
  Ticket,
  Trophy,
} from "@phosphor-icons/react/dist/ssr";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchEventsByTalentId } from "@/lib/api/events";
import { money } from "@/lib/format";
import { CHALLENGES, challengeMoney, challengeStatus, prizePool, shortDate } from "@/lib/challenges";
import { PROGRAMMES } from "@/lib/training";
import type { EventItem } from "@/lib/types";

type Bucket = "upcoming" | "drafts" | "past";

type Row = {
  key: string;
  title: string;
  kindLabel: string;
  KindIcon: Icon;
  when: string;
  status: "On sale" | "Draft" | "Ended";
  /** "612 / 1,200 sold", "86 / 150 enrolled", "2,340 joined". */
  metric: string;
  moneyLabel: string;
  /** Fill of the progress bar, 0–100. */
  pct: number;
  action: string;
  manageHref: string;
  viewHref: string;
  bucket: Bucket;
};

/** What a listing kind is called, and what a new one starts from. */
const KINDS = [
  {
    id: "event",
    label: "Event",
    sub: "Concerts, parties, meetups. Sell tickets.",
    KindIcon: Ticket,
    href: "/talent/events/new",
  },
  {
    id: "training",
    label: "Virtual training",
    sub: "Courses and workshops with live sessions.",
    KindIcon: GraduationCap,
    href: "/talent/events/new?kind=training",
  },
  {
    id: "challenge",
    label: "Challenge",
    sub: "Free-entry tasks and prizes around a product.",
    KindIcon: Trophy,
    href: "/talent/events/new?kind=challenge",
  },
];

const FILTERS: { value: Bucket; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "drafts", label: "Drafts" },
  { value: "past", label: "Past" },
];

const WHEN = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Africa/Lagos",
});

function whenLabel(iso: string) {
  return WHEN.formatToParts(new Date(iso))
    .filter((part) => part.type !== "literal")
    .map((part) => part.value)
    .join(" ");
}

function eventRow(event: EventItem): Row {
  const sold = event.ticketTiers.reduce((sum, tier) => sum + tier.quantitySold, 0);
  const capacity = event.ticketTiers.reduce((sum, tier) => sum + tier.quantityAvailable, 0);
  const revenue = event.ticketTiers.reduce(
    (sum, tier) => sum + tier.price * tier.quantitySold,
    0,
  );
  const past = new Date(event.endsAt).getTime() < Date.now();
  return {
    key: `event-${event.id}`,
    title: event.title,
    kindLabel: "Event",
    KindIcon: MusicNotes,
    when: whenLabel(event.startsAt),
    status: past ? "Ended" : "On sale",
    metric: `${sold.toLocaleString("en-US")}${
      capacity ? ` / ${capacity.toLocaleString("en-US")}` : ""
    } sold`,
    moneyLabel: money(revenue),
    pct: capacity === 0 ? 0 : Math.round((sold / capacity) * 100),
    action: past ? "Results" : "Manage",
    manageHref: `/talent/events/${event.id}`,
    viewHref: `/events/${event.id}`,
    bucket: past ? "past" : "upcoming",
  };
}

/**
 * The organizer's own listings. Events come from the database; training
 * and challenges have no table yet, so the one of each the design shows
 * is read from their catalogues and marked as such in the list.
 */
export function HostingPanel() {
  const { user } = useAuth();
  const [hosted, setHosted] = useState<EventItem[] | null>(null);
  const [bucket, setBucket] = useState<Bucket>("upcoming");

  const apply = useCallback((list: EventItem[]) => setHosted(list), []);

  useEffect(() => {
    // Signed out, there is nothing hosted to load; resolving an empty list
    // keeps the applier out of the effect body, which the compiler's
    // set-state-in-effect rule requires.
    const load = user ? fetchEventsByTalentId(user.id) : Promise.resolve([]);
    load.then(apply);
  }, [user, apply]);

  const programme = PROGRAMMES[0];
  const challenge = CHALLENGES[0];

  const extra: Row[] = [
    {
      key: `training-${programme.id}`,
      title: programme.title.replace(/:$/, ""),
      kindLabel: "Virtual training",
      KindIcon: GraduationCap,
      when: programme.startsLabel.replace("Starts ", ""),
      status: "On sale",
      metric: `${programme.enrolled.toLocaleString("en-US")} / ${programme.seats.toLocaleString("en-US")} enrolled`,
      moneyLabel: money(programme.enrolled * programme.price),
      pct: Math.round((programme.enrolled / programme.seats) * 100),
      action: "Manage",
      manageHref: "/analytics",
      viewHref: `/training/${programme.id}`,
      bucket: "upcoming",
    },
    {
      key: `challenge-${challenge.id}`,
      title: challenge.title,
      kindLabel: "Challenge",
      KindIcon: Trophy,
      when: `${shortDate(challenge.startsAt)} – ${shortDate(challenge.endsAt)}`,
      status: challengeStatus(challenge) === "ended" ? "Ended" : "On sale",
      metric: `${challenge.joined.toLocaleString("en-US")} joined`,
      moneyLabel: `${challengeMoney(challenge, prizePool(challenge))} in prizes`,
      pct: 100,
      action: "Manage",
      manageHref: `/challenges/${challenge.id}`,
      viewHref: `/challenges/${challenge.id}`,
      bucket: challengeStatus(challenge) === "ended" ? "past" : "upcoming",
    },
  ];

  const rows = [...(hosted ?? []).map(eventRow), ...extra].filter(
    (row) => row.bucket === bucket,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
        {KINDS.map((kind) => (
          <Link
            key={kind.id}
            href={kind.href}
            className="flex items-center gap-3 rounded-[20px] border border-dashed border-input p-4 text-foreground hover:border-primary hover:bg-card"
          >
            <span className="grid size-11 flex-none place-items-center rounded-[14px] bg-accent text-accent-foreground">
              <kind.KindIcon size={22} weight="bold" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-md font-bold">
                New {kind.label.toLowerCase()}
              </span>
              <span className="text-xs text-muted-foreground">{kind.sub}</span>
            </span>
            <Plus size={16} weight="bold" />
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter listings" className="flex rounded-pill bg-muted p-1">
          {FILTERS.map((filter) => {
            const on = bucket === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={on}
                onClick={() => setBucket(filter.value)}
                className={`h-[34px] rounded-pill px-3.5 text-[13px] font-bold ${
                  on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
        <Link
          href="/analytics"
          className="flex items-center gap-1.5 text-sm font-bold text-link"
        >
          <ChartBar size={16} weight="bold" />
          Analytics
        </Link>
      </div>

      <div className="flex flex-col gap-2.5">
        {hosted === null ? (
          <p className="m-0 rounded-[20px] bg-card p-8 text-center text-sm text-muted-foreground">
            Loading…
          </p>
        ) : rows.length === 0 ? (
          <p className="m-0 rounded-[20px] bg-card p-8 text-center text-sm text-muted-foreground">
            Nothing here yet.
          </p>
        ) : (
          rows.map((row) => (
            <div
              key={row.key}
              className="flex flex-wrap items-center gap-3.5 rounded-[20px] bg-card p-3 shadow-xs"
            >
              <span className="grid size-[64px] w-[88px] flex-none place-items-center rounded-[14px] bg-indigo-900 text-lime-400">
                <row.KindIcon size={26} weight="bold" />
              </span>

              <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-md font-bold">{row.title}</span>
                  <span
                    className={`flex h-[22px] items-center rounded-pill px-2 text-[11px] font-bold ${
                      row.status === "On sale"
                        ? "bg-accent text-accent-foreground"
                        : row.status === "Draft"
                          ? "bg-cta text-cta-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
                <span className="text-[13px] text-muted-foreground">
                  {row.kindLabel} · {row.when}
                </span>
              </div>

              <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1.5">
                <div className="flex justify-between gap-2 text-[13px]">
                  <span className="font-bold">{row.metric}</span>
                  <span className="text-muted-foreground">{row.moneyLabel}</span>
                </div>
                <span className="block h-1.5 overflow-hidden rounded-pill bg-muted">
                  <span
                    data-grow="1"
                    className="block h-full rounded-pill bg-primary"
                    style={{ width: `${row.pct}%` }}
                  />
                </span>
              </div>

              <div className="flex flex-none gap-1.5">
                <Link
                  href={row.manageHref}
                  className="flex h-10 items-center rounded-pill bg-secondary px-4 text-[13px] font-bold text-secondary-foreground"
                >
                  {row.action}
                </Link>
                <Link
                  href={row.viewHref}
                  aria-label={`View ${row.title}`}
                  className="grid size-10 place-items-center rounded-pill border border-input text-foreground"
                >
                  <ArrowSquareOut size={16} weight="bold" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
