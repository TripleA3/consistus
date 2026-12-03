"use client";

import { useMemo, useState } from "react";
import {
  CalendarBlank,
  MagnifyingGlass,
  SlidersHorizontal,
} from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { EventCard } from "@/components/cards/EventCard";
import { HostingPanel } from "@/components/events/HostingPanel";
import { eventPhotos } from "@/lib/images";
import type { EventCategory, EventItem } from "@/lib/types";

const CATEGORIES: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "concerts", label: "Concerts" },
  { value: "nightlife", label: "Nightlife" },
  { value: "tech-and-gaming", label: "Tech & Gaming" },
  { value: "food-and-drinks", label: "Food & Drinks" },
  { value: "networking", label: "Networking" },
];

const DATES = [
  { value: "any", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This weekend" },
  { value: "custom", label: "Pick a date" },
];

const PRICES = [
  { value: "any", label: "Any" },
  { value: "free", label: "Free" },
  { value: "u10", label: "Under ₦10k" },
  { value: "10-25", label: "₦10k–₦25k" },
  { value: "25", label: "Over ₦25k" },
];

const PAGE_SIZE = 9;

const CATEGORY_LABEL = new Map(CATEGORIES.map((c) => [c.value, c.label]));

/** Lowest tier price, in naira, or null when an event has no tiers. */
function leadPrice(event: EventItem) {
  if (event.ticketTiers.length === 0) return null;
  return Math.min(...event.ticketTiers.map((tier) => tier.price));
}

/** Local calendar day, as YYYY-MM-DD in Lagos. */
const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayKey(date: Date) {
  return DAY_KEY.format(date);
}

function matchesDate(event: EventItem, filter: string, custom: string, today: Date) {
  if (filter === "any") return true;
  const key = dayKey(new Date(event.startsAt));

  if (filter === "custom") return custom === "" || key === custom;
  if (filter === "today") return key === dayKey(today);
  if (filter === "tomorrow") {
    const t = new Date(today);
    t.setDate(t.getDate() + 1);
    return key === dayKey(t);
  }
  // Weekend: the coming Saturday and Sunday, counted from today.
  const toSaturday = (6 - today.getDay() + 7) % 7;
  const saturday = new Date(today);
  saturday.setDate(saturday.getDate() + toSaturday);
  const sunday = new Date(saturday);
  sunday.setDate(sunday.getDate() + 1);
  return key === dayKey(saturday) || key === dayKey(sunday);
}

function matchesPrice(event: EventItem, band: string, min: string, max: string) {
  const price = leadPrice(event);
  if (price === null) return band === "any" && min === "" && max === "";

  const inBand =
    band === "any" ||
    (band === "free" && price === 0) ||
    (band === "u10" && price > 0 && price < 10_000) ||
    (band === "10-25" && price >= 10_000 && price <= 25_000) ||
    (band === "25" && price > 25_000);

  const aboveMin = min === "" || price >= Number(min);
  const belowMax = max === "" || price <= Number(max);
  return inBand && aboveMin && belowMax;
}

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-[34px] rounded-pill border px-3 text-[13px] font-semibold ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-card text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

const FIELD =
  "h-11 rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary";

type EventsBrowserProps = {
  events: EventItem[];
  initialCategory?: string;
  /** "hosting" opens the organizer's own listings instead of Discover. */
  initialTab?: Tab;
};

type Tab = "discover" | "hosting";

export function EventsBrowser({
  events,
  initialCategory = "all",
  initialTab = "discover",
}: EventsBrowserProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("any");
  const [customDay, setCustomDay] = useState("");
  const [price, setPrice] = useState("any");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const today = new Date();
    return events.filter(
      (event) =>
        (category === "all" || event.category === (category as EventCategory)) &&
        (needle === "" ||
          event.title.toLowerCase().includes(needle) ||
          event.venue.toLowerCase().includes(needle) ||
          event.city.toLowerCase().includes(needle)) &&
        matchesDate(event, date, customDay, today) &&
        matchesPrice(event, price, min, max),
    );
  }, [events, category, query, date, customDay, price, min, max]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const photos = eventPhotos(visible);

  const activeCount =
    (category === "all" ? 0 : 1) +
    (date === "any" ? 0 : 1) +
    (price === "any" && min === "" && max === "" ? 0 : 1);

  /** Any change to the filters starts the list again from page one. */
  function apply(next: () => void) {
    next();
    setPage(1);
  }

  function clearAll() {
    apply(() => {
      setCategory("all");
      setDate("any");
      setCustomDay("");
      setPrice("any");
      setMin("");
      setMax("");
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-headline-md tracking-[-0.025em]">
          {tab === "hosting"
            ? "My events"
            : category === "all"
              ? "All events"
              : CATEGORY_LABEL.get(category)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tab === "hosting"
            ? "Events, training and challenges you run."
            : `${filtered.length} ${filtered.length === 1 ? "event" : "events"}`}
        </p>
      </div>

      {/* Discover and Hosting are the design's two sides of this screen. */}
      <div role="tablist" aria-label="Events view" className="flex gap-5 border-b border-border">
        {(
          [
            ["discover", "Discover"],
            ["hosting", "Hosting"],
          ] as const
        ).map(([value, label]) => {
          const on = tab === value;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(value)}
              className={`-mb-px border-b-2 pb-2.5 text-body-md font-bold ${
                on ? "border-primary text-foreground" : "border-transparent text-muted-foreground"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {tab === "hosting" ? <HostingPanel /> : null}

      <div className={`flex gap-2 ${tab === "hosting" ? "hidden" : ""}`}>
        <label className="flex h-12 min-w-0 flex-1 max-w-[520px] items-center gap-2.5 rounded-pill border border-input bg-card px-4 text-muted-foreground">
          <MagnifyingGlass size={16} weight="bold" className="shrink-0" />
          <input
            value={query}
            onChange={(event) => apply(() => setQuery(event.target.value))}
            placeholder="Search events or venues"
            aria-label="Search events"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none"
          />
        </label>

        {/* The panel is always open from 900px up, where it sits beside the grid. */}
        <button
          type="button"
          aria-expanded={panelOpen}
          onClick={() => setPanelOpen((open) => !open)}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-pill border border-input bg-card px-4 text-sm font-bold text-foreground min-[900px]:hidden"
        >
          <SlidersHorizontal size={16} weight="bold" />
          Filters
          {activeCount > 0 ? (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">
              {activeCount}
            </span>
          ) : null}
        </button>
      </div>

      <div
        className={`flex flex-wrap items-start gap-5 ${tab === "hosting" ? "hidden" : ""}`}
      >
        <aside
          className={`${
            panelOpen ? "flex" : "hidden min-[900px]:flex"
          } w-full flex-col gap-5 rounded-[20px] bg-card p-5 shadow-xs min-[900px]:w-[280px] min-[900px]:shrink-0`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-title-md">Filter</h2>
            <button
              type="button"
              onClick={clearAll}
              className="text-[13px] font-bold text-link"
            >
              Clear all
            </button>
          </div>

          <div role="group" aria-labelledby="filter-category" className="flex min-w-0 flex-col gap-2.5">
            <span id="filter-category" className="text-[13px] font-bold">Category</span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={category === option.value}
                  onClick={() => apply(() => setCategory(option.value))}
                />
              ))}
            </div>
          </div>

          <div role="group" aria-labelledby="filter-date" className="flex min-w-0 flex-col gap-2.5">
            <span id="filter-date" className="text-[13px] font-bold">Date</span>
            <div className="flex flex-wrap gap-1.5">
              {DATES.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={date === option.value}
                  onClick={() => apply(() => setDate(option.value))}
                />
              ))}
            </div>
            {date === "custom" ? (
              <input
                type="date"
                value={customDay}
                aria-label="Pick a date"
                onChange={(event) => apply(() => setCustomDay(event.target.value))}
                className={FIELD}
              />
            ) : null}
          </div>

          <div role="group" aria-labelledby="filter-price" className="flex min-w-0 flex-col gap-2.5">
            <span id="filter-price" className="text-[13px] font-bold">Price</span>
            <div className="flex flex-wrap gap-1.5">
              {PRICES.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={price === option.value}
                  onClick={() => apply(() => setPrice(option.value))}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                inputMode="numeric"
                value={min}
                aria-label="Minimum price"
                placeholder="Min ₦"
                onChange={(event) =>
                  apply(() => setMin(event.target.value.replace(/\D/g, "")))
                }
                className={`${FIELD} h-10 min-w-0 flex-1`}
              />
              <span className="text-muted-foreground">–</span>
              <input
                inputMode="numeric"
                value={max}
                aria-label="Maximum price"
                placeholder="Max ₦"
                onChange={(event) =>
                  apply(() => setMax(event.target.value.replace(/\D/g, "")))
                }
                className={`${FIELD} h-10 min-w-0 flex-1`}
              />
            </div>
          </div>

          {/* The design also filters by currency and language. Every event
              here prices in naira and carries no language, so both would be
              controls that can't change the result. */}
        </aside>

        <section className="flex min-w-0 flex-1 basis-[400px] flex-col gap-5">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<CalendarBlank size={26} />}
              title="Nothing matches that"
              body="Try a different category or date, or clear the filters."
            />
          ) : (
            <>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
                {visible.map((event, index) => (
                  <EventCard key={event.id} event={event} photo={photos[index]} />
                ))}
              </div>

              {pages > 1 ? (
                <nav aria-label="Pages" className="flex justify-center gap-2">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-current={n === current ? "page" : undefined}
                      onClick={() => setPage(n)}
                      className={`size-10 rounded-full border text-sm font-bold ${
                        n === current
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-card text-foreground"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </nav>
              ) : null}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
