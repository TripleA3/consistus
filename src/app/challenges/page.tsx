"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MagnifyingGlass,
  Plus,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { useRole } from "@/components/shell/useRole";
import { CHALLENGE_ICONS } from "@/app/challenges/icons";
import {
  BRAND_MARKS,
  CATEGORIES,
  CHALLENGES,
  challengeMoney,
  challengeStatus,
  daysUntil,
  endingSoon,
  prizePool,
  shortDate,
  type ChallengeStatus,
} from "@/lib/challenges";

type StatusFilter = "all" | ChallengeStatus;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open now" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ended", label: "Ended" },
];

export default function ChallengesPage() {
  const { role } = useRole();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState<StatusFilter>("all");

  const cards = useMemo(
    () =>
      CHALLENGES.map((challenge) => {
        const state = challengeStatus(challenge);
        const soon = endingSoon(challenge);
        const left = daysUntil(challenge.endsAt);
        return {
          challenge,
          state,
          soon,
          statusLabel:
            state === "upcoming"
              ? `Opens ${shortDate(challenge.startsAt)}`
              : state === "ended"
                ? "Winners announced"
                : soon
                  ? "Ending soon"
                  : "Open",
          timeLabel:
            state === "upcoming"
              ? `Starts in ${daysUntil(challenge.startsAt)} days`
              : state === "ended"
                ? `Ended ${shortDate(challenge.endsAt)}`
                : `${left} days left`,
        };
      }),
    [],
  );

  const needle = query.trim().toLowerCase();
  const list = cards.filter(({ challenge, state }) => {
    if (category !== "All" && challenge.category !== category) return false;
    if (status !== "all" && state !== status) return false;
    if (!needle) return true;
    return `${challenge.title} ${challenge.brand}`.toLowerCase().includes(needle);
  });

  function clearAll() {
    setQuery("");
    setCategory("All");
    setStatus("all");
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/"
              className="mb-2 flex w-fit items-center gap-1.5 text-sm font-bold text-link"
            >
              <ArrowLeft size={14} weight="bold" />
              Discover
            </Link>
            <h1 className="m-0 text-headline-md tracking-[-0.025em]">Challenges</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Try new apps and products, complete the tasks, win prizes. Always free to enter.
            </p>
          </div>

          <div className="flex max-w-[560px] flex-[1_1_320px] gap-2">
            <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-pill border border-input bg-card px-4 text-muted-foreground">
              <MagnifyingGlass size={16} weight="bold" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search challenges or brands"
                aria-label="Search challenges"
                className="min-w-0 flex-1 border-none bg-transparent text-body-md text-foreground outline-none"
              />
            </label>
            {role === "organizer" ? (
              <Link
                href="/events?tab=hosting"
                className="flex h-12 flex-none items-center gap-1.5 rounded-pill bg-cta px-[18px] text-sm font-bold text-cta-foreground"
              >
                <Plus size={16} weight="bold" />
                Run a challenge
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div
            role="group"
            aria-label="Filter by category"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORIES.map((item) => {
              const Icon = CHALLENGE_ICONS[item.icon];
              const on = category === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(item.label)}
                  className={`flex h-9 items-center gap-1.5 rounded-pill border px-3.5 text-[13px] font-semibold ${
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-card text-foreground"
                  }`}
                >
                  {Icon ? <Icon size={14} weight="bold" /> : null}
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter by status"
              className="flex rounded-pill bg-muted p-1"
            >
              {STATUS_FILTERS.map((item) => {
                const on = status === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setStatus(item.value)}
                    className={`h-[34px] rounded-pill px-3.5 text-[13px] font-bold ${
                      on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="text-sm text-muted-foreground">
              {list.length} {list.length === 1 ? "challenge" : "challenges"}
            </span>
          </div>
        </div>

        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
          {list.map(({ challenge, soon, statusLabel, timeLabel }) => {
            const Icon = CHALLENGE_ICONS[challenge.icon];
            const mark = BRAND_MARKS[challenge.mark];
            return (
              <Link
                key={challenge.id}
                href={`/challenges/${challenge.id}`}
                className="flex flex-col overflow-hidden rounded-[20px] bg-card text-foreground shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[16/8] overflow-hidden bg-indigo-900">
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background:
                        "repeating-linear-gradient(45deg,var(--indigo-800) 0 18px,transparent 18px 40px)",
                    }}
                  />
                  {Icon ? (
                    <Icon
                      size={40}
                      weight="bold"
                      className="absolute bottom-3 right-4 text-lime-400 opacity-80"
                    />
                  ) : null}
                  <span
                    className={`absolute right-3 top-3 flex h-[26px] items-center rounded-pill px-2.5 text-[11px] font-bold ${
                      soon ? "bg-cta text-cta-foreground" : "bg-card text-foreground"
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 px-4 pb-4">
                  <span
                    className={`relative -mt-6 grid size-12 place-items-center rounded-[14px] text-xl font-extrabold shadow-[0_0_0_4px_var(--card)] ${mark.bg} ${mark.fg}`}
                  >
                    {challenge.brand.charAt(0)}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">
                    {challenge.brand} · {challenge.category}
                  </span>
                  <span className="text-base font-bold leading-snug">{challenge.title}</span>
                  <div className="flex flex-wrap gap-3.5 text-[13px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Trophy size={14} weight="bold" />
                      {challengeMoney(challenge, prizePool(challenge))} in prizes
                    </span>
                    <span className="flex items-center gap-1.5">
                      <UsersThree size={14} weight="bold" />
                      {challenge.joined.toLocaleString("en-US")} joined
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="flex h-[26px] items-center rounded-pill bg-accent px-2.5 text-xs font-bold text-accent-foreground">
                      Free entry
                    </span>
                    <span
                      className={`text-[13px] font-bold ${
                        soon ? "text-destructive" : "text-muted-foreground"
                      }`}
                    >
                      {timeLabel}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[20px] bg-card px-6 py-10 text-center">
            <Trophy size={36} weight="bold" className="text-muted-foreground" />
            <span className="text-base font-bold">No challenges match</span>
            <button
              type="button"
              onClick={clearAll}
              className="h-11 rounded-pill bg-primary px-5 text-sm font-bold text-primary-foreground"
            >
              Show all challenges
            </button>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
