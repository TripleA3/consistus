"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Gift,
  Heart,
  MicrophoneStage,
  StarFour,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { useRole } from "@/components/shell/useRole";
import { REWARD_ICONS } from "@/app/rewards/icons";
import {
  FAN_BADGES,
  FAN_QUESTS,
  FAN_SHOP,
  FAN_STATS,
  LEADERBOARD,
  STAR_BADGES,
  STAR_QUESTS,
  STAR_SHOP,
  STAR_STATS,
  WEEKDAYS,
  fanHero,
  initials,
  starHero,
  type Hero,
  type Quest,
  type RewardView,
  type ShopItem,
  type ShopTone,
} from "@/lib/rewards";

const ME = "Ada Okafor";

/** Card colours per shop treatment: surface, ink, stripe, button, button ink. */
const TONES: Record<ShopTone, [string, string, string, string, string]> = {
  lime: ["bg-cta", "text-indigo-900", "var(--indigo-900)", "bg-indigo-900", "text-lime-400"],
  indigo: ["bg-indigo-700", "text-white", "var(--lime-400)", "bg-lime-400", "text-indigo-900"],
  card: ["bg-card", "text-foreground", "var(--indigo-300)", "bg-primary", "text-primary-foreground"],
};

export default function RewardsPage() {
  const { role } = useRole();
  // Talent lands on the creator side; either role can look at the other.
  const [view, setView] = useState<RewardView | null>(null);
  const [xp, setXp] = useState(2340);
  const [points, setPoints] = useState(1250);
  const [tierProgress, setTierProgress] = useState(64);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [redeemed, setRedeemed] = useState<string[]>([]);
  const [thanked, setThanked] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const flash = useCallback((message: string) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(""), 2400);
  }, []);

  const fan = (view ?? (role === "talent" ? "star" : "fan")) === "fan";
  const hero: Hero = fan ? fanHero(xp) : starHero(tierProgress);
  const stats = fan ? FAN_STATS(points) : STAR_STATS;
  const quests = fan ? FAN_QUESTS : STAR_QUESTS;
  const badges = fan ? FAN_BADGES : STAR_BADGES;
  const shop = fan ? FAN_SHOP : STAR_SHOP;

  function claim(quest: Quest) {
    const { reward } = quest;
    setClaimed((ids) => [...ids, quest.id]);
    if (typeof reward === "number") {
      setXp((n) => n + reward);
      setPoints((n) => n + reward);
      flash(`+${reward} XP and points added`);
    } else {
      // A named unlock advances the creator tier instead of paying out XP.
      setTierProgress((n) => n + 4);
      flash(`Unlocked: ${reward}`);
    }
  }

  function redeem(item: ShopItem) {
    const { cost } = item;
    if (typeof cost === "number") {
      if (points < cost || redeemed.includes(item.id)) return;
      setPoints((n) => n - cost);
      setRedeemed((ids) => [...ids, item.id]);
      flash(`${item.title} redeemed`);
    } else if (cost === "Unlocked") {
      flash("Spotlight scheduled for tomorrow");
    }
  }

  function thank(name: string) {
    if (thanked.includes(name)) return;
    setThanked((names) => [...names, name]);
    flash(`${name.split(" ")[0]} will get a personal thank-you`);
  }

  // The fan's own row tracks the XP they earn while the page is open.
  const board = [...LEADERBOARD]
    .map((row) => (fan && row.name === ME ? { ...row, xp: row.xp + xp - 2340 } : row))
    .sort((a, b) => b.xp - a.xp);

  const earned = badges.filter((badge) => badge.pct >= 100).length;

  return (
    <AppShell level={fan ? hero.level : 2} rewardLabel={fan ? `${points.toLocaleString("en-US")} pts` : "Rising star"}>
      <div className="flex flex-col gap-8 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-1 text-headline-lg tracking-[-0.025em]">Rewards</h1>
            <p className="text-sm text-muted-foreground">
              {fan
                ? "Earn XP for being a fan. Level up, unlock perks and climb your favourite's leaderboard."
                : "Grow your tier, complete weekly challenges and reward the fans who show up for you."}
            </p>
          </div>

          <div className="flex rounded-pill bg-muted p-1" role="tablist" aria-label="Rewards view">
            {([["fan", "Fan", Heart], ["star", "Celebrity", MicrophoneStage]] as const).map(
              ([id, label, Glyph]) => {
                const on = fan === (id === "fan");
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setView(id)}
                    className={`flex h-[38px] items-center gap-1.5 rounded-pill px-[18px] text-[13px] font-bold ${
                      on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    <Glyph size={14} weight="bold" />
                    {label}
                  </button>
                );
              },
            )}
          </div>
        </header>

        {/* Hero: the ring, the bar, the next unlock, and four counters. */}
        <section className="relative grid items-center gap-7 overflow-hidden rounded-[28px] bg-indigo-900 p-[clamp(20px,4vw,36px)] text-white [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[70px] -top-[70px] size-[300px]"
            style={{
              background:
                "repeating-linear-gradient(45deg,var(--lime-400) 0 14px,transparent 14px 34px,var(--indigo-500) 34px 48px,transparent 48px 68px)",
              clipPath: "polygon(40% 0,100% 0,100% 60%)",
            }}
          />

          <div className="relative flex flex-col gap-[18px]">
            <div className="flex items-center gap-4">
              <span
                className="grid size-[76px] shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(var(--lime-400) ${hero.pct}%,var(--indigo-700) 0)`,
                }}
              >
                <span className="grid size-16 place-items-center rounded-full bg-indigo-900 text-2xl font-extrabold leading-none">
                  {hero.level}
                </span>
              </span>
              <div>
                <div className="text-[13px] font-semibold text-lime-400">{hero.tierKicker}</div>
                <div className="text-headline-sm tracking-[-0.02em]">{hero.tierName}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="h-3 overflow-hidden rounded-pill bg-indigo-700">
                <div
                  data-grow="1"
                  className="h-full rounded-pill bg-lime-400 transition-[width] duration-[600ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                  style={{ width: `${hero.pct}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-3 text-[13px] text-indigo-200">
                <span>{hero.progressLabel}</span>
                <span>{hero.nextLabel}</span>
              </div>
            </div>

            <p className="m-0 flex items-center gap-2.5 rounded-2xl bg-indigo-800 px-3.5 py-3 text-sm">
              <Gift size={20} weight="fill" className="shrink-0 text-lime-400" />
              {hero.unlockLine}
            </p>
          </div>

          <div className="relative grid grid-cols-2 gap-3">
            {stats.map((stat) => {
              const Glyph = REWARD_ICONS[stat.icon];
              return (
                <div
                  key={stat.label}
                  className="flex flex-col gap-1 rounded-[18px] bg-indigo-800 p-4"
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
                    <Glyph size={15} weight="fill" className="text-lime-400" />
                    {stat.label}
                  </span>
                  <span data-count="1" className="text-2xl font-extrabold tracking-[-0.02em]">
                    {stat.value}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {fan ? (
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-title-lg">Your streak</h2>
              <span className="text-[13px] text-muted-foreground">
                Open Fannero or post daily to keep it going
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {WEEKDAYS.map((day, i) => {
                const lit = i < 6;
                const today = i === 6;
                const Glyph = REWARD_ICONS.Fire;
                return (
                  <div
                    key={day}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 ${
                      today ? "border-primary bg-accent" : "border-border bg-card"
                    }`}
                  >
                    <Glyph
                      size={22}
                      weight={lit ? "fill" : "bold"}
                      className={lit ? "text-warning" : "text-muted-foreground"}
                    />
                    <span
                      className={`text-xs font-bold ${today ? "text-primary" : "text-foreground"}`}
                    >
                      {today ? "Today" : day}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <div className="grid items-start gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
          {/* Quests */}
          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-title-lg">{fan ? "Weekly quests" : "Weekly challenges"}</h2>
              <span className="text-[13px] text-muted-foreground">Resets in 3 days</span>
            </div>
            <div className="flex flex-col rounded-[22px] border border-border bg-card p-1.5">
              {quests.map((quest) => {
                const Glyph = REWARD_ICONS[quest.icon];
                // The "thank 3 fans" challenge counts live from the board.
                const have = quest.id === "c4" ? thanked.length : quest.have;
                const done = have >= quest.need;
                const isClaimed = claimed.includes(quest.id);
                return (
                  <div key={quest.id} className="flex items-center gap-3 p-3">
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-[14px] ${
                        done ? "bg-cta text-cta-foreground" : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      <Glyph size={20} weight="bold" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-sm font-bold">{quest.title}</span>
                        <span className="whitespace-nowrap text-xs font-bold text-link">
                          {typeof quest.reward === "number" ? `+${quest.reward} XP` : quest.reward}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-pill bg-muted">
                          <div
                            data-grow="1"
                            className="h-full rounded-pill bg-primary"
                            style={{ width: `${Math.round((Math.min(have, quest.need) / quest.need) * 100)}%` }}
                          />
                        </div>
                        <span className="min-w-8 text-right text-xs text-muted-foreground">
                          {Math.min(have, quest.need)}/{quest.need}
                        </span>
                      </div>
                    </div>

                    {done && !isClaimed ? (
                      <button
                        type="button"
                        data-burst="1"
                        onClick={() => claim(quest)}
                        className="h-9 rounded-pill bg-cta px-3.5 text-[13px] font-bold text-cta-foreground active:scale-95"
                      >
                        Claim
                      </button>
                    ) : isClaimed ? (
                      <span className="flex h-9 items-center gap-1 px-2.5 text-[13px] font-bold text-success">
                        <CheckCircle size={16} weight="bold" />
                        Done
                      </span>
                    ) : (
                      <Link
                        href={quest.href}
                        aria-label={`Go: ${quest.title}`}
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground"
                      >
                        <ArrowRight size={16} weight="bold" />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Leaderboard */}
          <section id="board" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-title-lg">{fan ? "Top fans of Nia Kalu" : "Your top fans"}</h2>
              <span className="text-[13px] text-muted-foreground">This month</span>
            </div>
            <div className="flex flex-col rounded-[22px] border border-border bg-card p-1.5">
              {board.map((row, i) => {
                const me = fan && row.name === ME;
                const isThanked = thanked.includes(row.name);
                return (
                  <div
                    key={row.name}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${me ? "bg-accent" : ""}`}
                  >
                    <span
                      className={`w-7 text-center text-[15px] font-extrabold ${
                        i === 0 ? "text-warning" : i < 3 ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
                        i < 3 ? "bg-indigo-700 text-white" : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {initials(row.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{me ? "You" : row.name}</div>
                      <div className="text-xs text-muted-foreground">{row.tier}</div>
                    </div>
                    <span className="text-sm font-bold">{row.xp.toLocaleString("en-US")} XP</span>
                    {!fan ? (
                      <button
                        type="button"
                        data-burst="1"
                        onClick={() => thank(row.name)}
                        className={`h-8 rounded-pill border px-3 text-xs font-bold ${
                          isThanked
                            ? "border-input bg-card text-foreground"
                            : "border-primary bg-primary text-primary-foreground"
                        }`}
                      >
                        {isThanked ? "Thanked" : "Thank"}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="m-0 text-[13px] text-muted-foreground">
              {fan
                ? "Top 3 each month get a personal thank-you video from Nia Kalu."
                : "Thanking a fan sends them a notification and a badge on your fan club."}
            </p>
          </section>
        </div>

        {/* Badges */}
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-title-lg">Badges</h2>
            <span className="text-[13px] text-muted-foreground">{earned} earned</span>
          </div>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr))]">
            {badges.map((badge) => {
              // The fan-favourite badge fills as the talent thanks fans.
              const pct =
                badge.name === "Fan favourite"
                  ? Math.round((Math.min(thanked.length, 3) / 3) * 100)
                  : badge.pct;
              const got = pct >= 100;
              const Glyph = REWARD_ICONS[badge.icon];
              return (
                <div
                  key={badge.name}
                  data-tilt="1"
                  className={`flex flex-col items-center gap-2.5 rounded-[20px] border border-border bg-card px-3.5 py-[18px] text-center ${
                    got ? "" : "opacity-60"
                  }`}
                >
                  {/* A rotated square reads as a gem; the glyph counter-rotates. */}
                  <span
                    className={`grid size-16 rotate-45 place-items-center rounded-[20px] ${
                      got ? "bg-indigo-700" : "bg-muted"
                    }`}
                  >
                    <Glyph
                      size={28}
                      weight="fill"
                      className={`-rotate-45 ${got ? "text-lime-400" : "text-muted-foreground"}`}
                    />
                  </span>
                  <span className="mt-1 text-sm font-bold">{badge.name}</span>
                  <span className="text-xs leading-[1.4] text-muted-foreground">{badge.desc}</span>
                  {got ? null : (
                    <div className="h-1 w-full overflow-hidden rounded-pill bg-muted">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Shop / tier perks */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-title-lg">{fan ? "Spend your points" : "Tier perks"}</h2>
            <span className="text-[13px] text-muted-foreground">
              {fan
                ? `${points.toLocaleString("en-US")} points available`
                : "Unlock more as you move up tiers"}
            </span>
          </div>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))]">
            {shop.map((item) => {
              const [surface, ink, stripe, btn, btnInk] = TONES[item.tone];
              const Glyph = REWARD_ICONS[item.icon];
              // A number is a points price; a string is the tier that unlocks it.
              const price = typeof item.cost === "number" ? item.cost : null;
              const isRedeemed = redeemed.includes(item.id);
              const affordable = price !== null && points >= price;
              const live = price !== null ? affordable && !isRedeemed : item.cost === "Unlocked";
              const label =
                price === null
                  ? item.cost === "Unlocked"
                    ? "Use"
                    : "Locked"
                  : isRedeemed
                    ? "Redeemed"
                    : affordable
                      ? "Redeem"
                      : `Need ${(price - points).toLocaleString("en-US")}`;
              return (
                <div
                  key={item.id}
                  data-tilt="1"
                  className={`relative flex min-h-[190px] flex-col gap-2.5 overflow-hidden rounded-[22px] p-5 ${surface} ${ink}`}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -bottom-[30px] -right-[30px] size-[120px] rounded-full opacity-35"
                    style={{
                      background: `repeating-linear-gradient(45deg,${stripe} 0 8px,transparent 8px 20px)`,
                    }}
                  />
                  <Glyph size={28} weight="bold" />
                  <span className="text-base font-bold">{item.title}</span>
                  <span className="text-[13px] leading-[1.45] opacity-85">{item.desc}</span>
                  <div className="relative mt-auto flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-[15px] font-extrabold">
                      <StarFour size={16} weight="fill" />
                      {price === null ? item.cost : price.toLocaleString("en-US")}
                    </span>
                    <button
                      type="button"
                      data-burst="1"
                      onClick={() => redeem(item)}
                      disabled={!live}
                      className={`h-9 rounded-pill px-3.5 text-[13px] font-bold ${btn} ${btnInk} ${
                        live ? "" : "opacity-55"
                      }`}
                    >
                      {label}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed left-1/2 z-[var(--z-toast)] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-pill bg-indigo-900 py-2.5 pl-2.5 pr-[18px] text-sm font-semibold text-white shadow-lg"
          style={{ bottom: "calc(84px + env(safe-area-inset-bottom))" }}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime-400 text-indigo-900">
            <StarFour size={16} weight="fill" />
          </span>
          {toast}
        </div>
      ) : null}
    </AppShell>
  );
}
