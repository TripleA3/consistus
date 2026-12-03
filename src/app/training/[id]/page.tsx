"use client";

import { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowLeft,
  ArrowRight,
  Bank,
  Broadcast,
  CalendarBlank,
  CalendarPlus,
  Certificate,
  ChatCircle,
  Check,
  CheckCircle,
  Circle,
  Clock,
  Coins,
  CreditCard,
  DownloadSimple,
  FileText,
  GraduationCap,
  Handshake,
  LockSimple,
  Play,
  RocketLaunch,
  SealCheck,
  Sparkle,
  Star,
  TrendUp,
  UsersThree,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { eventPhoto, talentPhoto } from "@/lib/images";
import { money } from "@/lib/format";
import {
  GOALS,
  findProgramme,
  setupChecklist,
  type TrainingProgramme,
} from "@/lib/training";

type Stage = "landing" | "pay" | "welcome" | "dashboard";

const INCLUDE_ICONS: Record<string, Icon> = {
  broadcast: Broadcast,
  certificate: Certificate,
  "file-text": FileText,
  "users-three": UsersThree,
  "video-camera": VideoCamera,
};

const GOAL_ICONS: Record<string, Icon> = {
  coins: Coins,
  handshake: Handshake,
  "rocket-launch": RocketLaunch,
  sparkle: Sparkle,
  "trend-up": TrendUp,
};

const CHECK_ICONS: Record<string, Icon> = {
  "calendar-plus": CalendarPlus,
  "chat-circle": ChatCircle,
  "download-simple": DownloadSimple,
  play: Play,
};

export default function TrainingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const programme = findProgramme(id);
  if (!programme) notFound();
  return <TrainingView programme={programme} />;
}

function TrainingView({ programme }: { programme: TrainingProgramme }) {
  const [stage, setStage] = useState<Stage>("landing");
  const [method, setMethod] = useState<"card" | "bank">("card");
  const [paying, setPaying] = useState(false);
  const [welcomeStep, setWelcomeStep] = useState(0);
  const [goals, setGoals] = useState<string[]>(["Grow followers"]);
  const [cohortId, setCohortId] = useState(programme.cohorts[0].id);
  const [remind, setRemind] = useState(true);
  const [done, setDone] = useState<string[]>(["community"]);

  const enrolled = stage === "welcome" || stage === "dashboard";
  const total = programme.price + programme.serviceFee;
  const checklist = setupChecklist(programme, cohortId);
  const pct = Math.round((done.length / checklist.length) * 100);
  const cohort =
    programme.cohorts.find((item) => item.id === cohortId) ?? programme.cohorts[0];

  function pay() {
    if (paying) return;
    setPaying(true);
    // The payment provider is wired on the event checkout; a training seat
    // reuses it once TRAINING listings exist in the database.
    window.setTimeout(() => {
      setPaying(false);
      setWelcomeStep(0);
      setStage("welcome");
    }, 1200);
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6">
        <Link
          href="/events?category=Virtual+training"
          className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
        >
          <ArrowLeft size={14} weight="bold" />
          Virtual training
        </Link>

        <section className="relative grid overflow-hidden rounded-[28px] bg-indigo-900 text-white [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]">
          <div className="relative z-10 flex flex-col justify-center gap-4 p-[clamp(22px,4vw,44px)]">
            <div className="flex flex-wrap gap-2">
              <span className="flex h-7 items-center gap-1.5 rounded-pill bg-lime-400 px-3 text-xs font-extrabold text-indigo-900">
                <GraduationCap size={14} weight="bold" />
                Virtual training
              </span>
              <span className="flex h-7 items-center gap-1.5 rounded-pill border border-indigo-600 px-3 text-xs font-bold">
                <Star size={14} weight="fill" className="text-warning" />
                {programme.rating} · {programme.enrolled} enrolled
              </span>
            </div>
            <h1 className="m-0 text-display-sm leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
              {programme.title}{" "}
              <span className="font-accent font-normal italic text-lime-400">
                {programme.titleAccent}
              </span>
            </h1>
            <p className="m-0 max-w-[520px] text-base leading-relaxed text-indigo-100">
              {programme.summary}
            </p>
            <div className="flex flex-wrap gap-[18px] text-sm font-semibold text-indigo-100">
              <span className="flex items-center gap-1.5">
                <CalendarBlank size={14} weight="bold" />
                {programme.startsLabel}
              </span>
              <span className="flex items-center gap-1.5">
                <VideoCamera size={14} weight="bold" />
                Online · Fannero Live
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={14} weight="bold" />
                {programme.lengthLabel}
              </span>
            </div>
          </div>
          <div className="relative min-h-[280px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
            <img
              src={eventPhoto(programme.id, "Creator Bootcamp")}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-[50px] -top-[50px] size-[240px]"
              style={{
                background:
                  "repeating-linear-gradient(45deg,var(--lime-400) 0 12px,transparent 12px 30px)",
                clipPath: "polygon(40% 0,100% 0,100% 60%)",
              }}
            />
          </div>
        </section>

        {stage === "dashboard" ? (
          <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]">
            <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-[22px]">
              <div className="flex items-center gap-4">
                <span
                  className="grid size-[72px] flex-none place-items-center rounded-pill transition-[background]"
                  style={{
                    background: `conic-gradient(var(--primary) ${pct}%,var(--muted) 0)`,
                  }}
                >
                  <span className="grid size-[58px] place-items-center rounded-pill bg-card text-base font-extrabold">
                    {pct}%
                  </span>
                </span>
                <div>
                  <div className="text-xs font-bold text-link">Your onboarding</div>
                  <h2 className="m-0 text-title-lg">
                    Get set up in {checklist.length} steps
                  </h2>
                </div>
              </div>

              {checklist.map((item) => {
                const ItemIcon = CHECK_ICONS[item.icon];
                const isDone = done.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 rounded-2xl p-3 ${
                      isDone ? "bg-accent" : ""
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={isDone ? "Mark not done" : "Mark done"}
                      data-burst={isDone ? undefined : "1"}
                      onClick={() =>
                        setDone((previous) =>
                          isDone
                            ? previous.filter((value) => value !== item.id)
                            : [...previous, item.id],
                        )
                      }
                      className={`grid size-[30px] flex-none place-items-center rounded-pill border-2 text-sm ${
                        isDone
                          ? "border-success bg-success text-white"
                          : "border-input bg-transparent"
                      }`}
                    >
                      {isDone ? <Check size={14} weight="bold" /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-bold ${isDone ? "line-through" : ""}`}
                      >
                        {item.title}
                      </div>
                      <div className="text-xs text-muted-foreground">{item.sub}</div>
                    </div>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="flex h-[34px] flex-none items-center gap-1.5 rounded-pill border border-input px-3 text-xs font-bold"
                      >
                        {ItemIcon ? <ItemIcon size={14} weight="bold" /> : null}
                        {item.cta}
                      </Link>
                    ) : (
                      <span className="flex h-[34px] flex-none items-center gap-1.5 rounded-pill border border-input px-3 text-xs font-bold text-muted-foreground">
                        {ItemIcon ? <ItemIcon size={14} weight="bold" /> : null}
                        {item.cta}
                      </span>
                    )}
                  </div>
                );
              })}
            </section>

            <div className="flex flex-col gap-5">
              <section className="relative flex flex-col gap-3 overflow-hidden rounded-3xl bg-lime-400 p-[22px] text-indigo-900">
                <span className="flex items-center gap-1.5 text-xs font-extrabold">
                  <span data-pulse="1" className="size-2 rounded-pill bg-destructive" />
                  Next live session · {cohort.next}
                </span>
                <h2 className="m-0 text-title-lg">Finding your niche</h2>
                <p className="m-0 text-sm text-indigo-800">
                  With {programme.hostName}. Bring one idea you want feedback on.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="flex h-10 items-center gap-1.5 rounded-pill bg-indigo-900 px-4 text-[13px] font-bold text-white opacity-60">
                    <VideoCamera size={14} weight="bold" />
                    Join opens 10 min before
                  </span>
                  <span className="flex h-10 items-center gap-1.5 rounded-pill border border-indigo-900 px-4 text-[13px] font-bold">
                    <CalendarPlus size={14} weight="bold" />
                    Add to calendar
                  </span>
                </div>
              </section>

              <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 text-title-md">From the community</h2>
                  <Link
                    href={`/community?club=${programme.communityId}`}
                    className="flex items-center gap-1 text-[13px] font-bold text-link"
                  >
                    Open
                    <ArrowRight size={14} weight="bold" />
                  </Link>
                </div>
                {[
                  {
                    name: programme.hostName,
                    initials: "ZB",
                    time: "Pinned",
                    text: "Welcome to the bootcamp! Drop your handle and what you create below so we can all follow each other.",
                    host: true,
                  },
                  {
                    name: "Musa I.",
                    initials: "MI",
                    time: "1h",
                    text: "Musa here, I make football skits. Main goal is my first brand deal before December.",
                    host: false,
                  },
                ].map((post) => (
                  <div key={post.name} className="flex items-start gap-2.5">
                    <span
                      className={`grid size-9 flex-none place-items-center rounded-pill text-xs font-bold ${
                        post.host
                          ? "bg-indigo-700 text-white"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {post.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-bold">
                        {post.name}{" "}
                        <span className="font-medium text-muted-foreground">
                          · {post.time}
                        </span>
                      </div>
                      <div className="text-sm leading-relaxed">{post.text}</div>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-6">
            {!enrolled ? (
              <section className="flex flex-col gap-3">
                <h2 className="m-0 text-title-lg">What you&apos;ll learn</h2>
                <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                  {programme.learn.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5 text-sm leading-snug"
                    >
                      <span className="grid size-6 flex-none place-items-center rounded-pill bg-cta text-cta-foreground">
                        <Check size={12} weight="bold" />
                      </span>
                      {item}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="m-0 text-title-lg">Curriculum</h2>
                <span className="text-[13px] text-muted-foreground">
                  {programme.modules.length} modules ·{" "}
                  {programme.modules.filter((item) => item.kind === "live").length} live
                  sessions
                </span>
              </div>
              <div className="flex flex-col rounded-[22px] border border-border bg-card p-1.5">
                {programme.modules.map((module, index) => {
                  const open = enrolled && index === 0;
                  const live = module.kind === "live";
                  const ModuleIcon = open
                    ? Play
                    : live
                      ? Broadcast
                      : enrolled
                        ? LockSimple
                        : VideoCamera;
                  const StateIcon = open ? ArrowRight : live ? Circle : Clock;
                  return (
                    <div key={module.title} className="flex items-center gap-3 p-3">
                      <span
                        className={`grid size-11 flex-none place-items-center rounded-[14px] text-lg ${
                          open
                            ? "bg-cta text-cta-foreground"
                            : live
                              ? "bg-indigo-700 text-white"
                              : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        <ModuleIcon size={18} weight={open ? "fill" : "bold"} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold">
                          {index + 1}. {module.title}
                        </div>
                        <div className="text-xs text-muted-foreground">{module.meta}</div>
                      </div>
                      <span
                        className={`flex flex-none items-center gap-1 whitespace-nowrap text-xs font-bold ${
                          open
                            ? "text-link"
                            : live
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        <StateIcon size={12} weight={live && !open ? "fill" : "bold"} />
                        {enrolled
                          ? open
                            ? "Start"
                            : module.state
                          : live
                            ? "Live"
                            : "Recorded"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-card p-5">
              <span className="relative size-[72px] flex-none overflow-hidden rounded-pill bg-indigo-700">
                {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
                <img
                  src={talentPhoto(programme.hostHandle, programme.hostName)}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              </span>
              <div className="min-w-[200px] flex-1">
                <div className="text-xs font-semibold text-muted-foreground">Your host</div>
                <div className="flex items-center gap-1.5 text-base font-bold">
                  {programme.hostName}
                  <SealCheck size={16} weight="fill" className="text-primary" />
                </div>
                <div className="text-[13px] text-muted-foreground">{programme.hostBlurb}</div>
              </div>
              <Link
                href="/talent"
                className="flex h-10 items-center rounded-pill border border-input px-4 text-[13px] font-bold"
              >
                View profile
              </Link>
            </section>
          </div>

          {!enrolled ? (
            <aside className="sticky top-[88px] flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-3xl border border-border bg-card p-[22px] shadow-sm">
              <div className="flex items-baseline gap-2">
                <span className="text-[32px] font-extrabold tracking-[-0.02em]">
                  {money(programme.price)}
                </span>
                <span className="text-sm text-muted-foreground">one-off</span>
              </div>

              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {programme.includes.map((item) => {
                  const ItemIcon = INCLUDE_ICONS[item.icon];
                  return (
                    <li key={item.text} className="flex items-center gap-2.5 text-sm">
                      {ItemIcon ? (
                        <ItemIcon size={18} weight="bold" className="flex-none text-primary" />
                      ) : null}
                      {item.text}
                    </li>
                  );
                })}
              </ul>

              {stage === "landing" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setStage("pay")}
                    className="h-[52px] rounded-pill bg-cta text-body-md font-bold text-cta-foreground"
                  >
                    Enrol now
                  </button>
                  <p className="m-0 text-center text-xs text-muted-foreground">
                    Full refund before the first live session.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    {(
                      [
                        ["card", "Card", CreditCard],
                        ["bank", "Bank transfer", Bank],
                      ] as const
                    ).map(([value, label, MethodIcon]) => {
                      const on = method === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setMethod(value)}
                          className={`flex items-center gap-3 rounded-[14px] border-2 px-3.5 py-3 text-sm font-bold ${
                            on ? "border-primary bg-accent" : "border-border bg-card"
                          }`}
                        >
                          <MethodIcon size={20} weight="bold" />
                          <span className="flex-1 text-left">{label}</span>
                          {on ? (
                            <CheckCircle size={18} weight="fill" className="text-primary" />
                          ) : (
                            <Circle size={18} weight="bold" className="text-muted-foreground" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-between text-[13px] text-muted-foreground">
                    <span>Bootcamp</span>
                    <span>{money(programme.price)}</span>
                  </div>
                  <div className="flex justify-between text-[13px] text-muted-foreground">
                    <span>Service fee</span>
                    <span>{money(programme.serviceFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold">
                    <span>Total</span>
                    <span>{money(total)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={pay}
                    className="h-[52px] rounded-pill bg-cta text-body-md font-bold text-cta-foreground disabled:opacity-60"
                    disabled={paying}
                  >
                    {paying ? "Processing…" : `Pay ${money(total)}`}
                  </button>
                </>
              )}
            </aside>
          ) : null}
        </div>
      </div>

      {stage === "welcome" ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,10,40,0.6)] p-4">
          <div className="flex max-h-[calc(100vh-32px)] w-full max-w-[520px] flex-col overflow-auto rounded-[28px] bg-background shadow-lg">
            <div className="flex gap-1.5 px-6 pt-5">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className={`h-1.5 flex-1 rounded-pill transition-colors ${
                    index <= welcomeStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-col gap-[18px] px-6 pb-6 pt-5">
              {welcomeStep === 0 ? (
                <>
                  <div className="relative aspect-video overflow-hidden rounded-[20px] bg-indigo-900">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
                    <img
                      src={talentPhoto(programme.hostHandle, programme.hostName)}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                    />
                    <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-[60px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-pill bg-cta text-cta-foreground">
                      <Play size={24} weight="fill" />
                    </span>
                  </div>
                  <div>
                    <h2 className="m-0 mb-1.5 text-headline-sm tracking-[-0.02em]">
                      You&apos;re in
                    </h2>
                    <p className="m-0 text-body-md leading-relaxed text-muted-foreground">
                      Payment received. {programme.hostName.split(" ")[0]} recorded a
                      2-minute welcome for you. Let&apos;s get you set up.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-2xl bg-accent px-3.5 py-3 text-sm">
                    <UsersThree size={20} weight="fill" className="text-primary" />
                    <span>
                      You&apos;ve been added to the <strong>Creator Bootcamp</strong>{" "}
                      community.
                    </span>
                  </div>
                </>
              ) : null}

              {welcomeStep === 1 ? (
                <>
                  <div>
                    <h2 className="m-0 mb-1.5 text-headline-sm tracking-[-0.02em]">
                      What do you want from this?
                    </h2>
                    <p className="m-0 text-body-md text-muted-foreground">
                      {programme.hostName.split(" ")[0]} will tailor feedback in the live
                      sessions. Pick any.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {GOALS.map((goal) => {
                      const GoalIcon = GOAL_ICONS[goal.icon];
                      const on = goals.includes(goal.label);
                      return (
                        <button
                          key={goal.label}
                          type="button"
                          aria-pressed={on}
                          onClick={() =>
                            setGoals((previous) =>
                              on
                                ? previous.filter((value) => value !== goal.label)
                                : [...previous, goal.label],
                            )
                          }
                          className={`flex h-[42px] items-center gap-1.5 rounded-pill border px-4 text-sm font-semibold ${
                            on
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-input bg-card text-foreground"
                          }`}
                        >
                          {on ? (
                            <Check size={14} weight="bold" />
                          ) : GoalIcon ? (
                            <GoalIcon size={14} weight="bold" />
                          ) : null}
                          {goal.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : null}

              {welcomeStep === 2 ? (
                <>
                  <div>
                    <h2 className="m-0 mb-1.5 text-headline-sm tracking-[-0.02em]">
                      Pick your live group
                    </h2>
                    <p className="m-0 text-body-md text-muted-foreground">
                      Sessions are recorded too, so you won&apos;t miss anything.
                    </p>
                  </div>
                  {programme.cohorts.map((item) => {
                    const on = cohortId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCohortId(item.id)}
                        className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left ${
                          on ? "border-primary bg-accent" : "border-border bg-card"
                        }`}
                      >
                        {on ? (
                          <CheckCircle size={20} weight="fill" className="text-primary" />
                        ) : (
                          <Circle size={20} weight="bold" className="text-muted-foreground" />
                        )}
                        <span className="flex-1">
                          <span className="block text-sm font-bold">{item.label}</span>
                          <span className="block text-xs text-muted-foreground">
                            {item.note}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-bold">Remind me on WhatsApp</div>
                      <div className="text-xs text-muted-foreground">
                        1 hour before each live session
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={remind}
                      aria-label="Remind me on WhatsApp"
                      onClick={() => setRemind(!remind)}
                      className={`relative h-[26px] w-11 flex-none rounded-pill ${
                        remind ? "bg-primary" : "bg-muted"
                      }`}
                    >
                      <span
                        className="absolute top-[3px] size-5 rounded-pill bg-white shadow-xs transition-[left]"
                        style={{ left: remind ? "21px" : "3px" }}
                      />
                    </button>
                  </div>
                </>
              ) : null}

              <div className="flex gap-2.5">
                {welcomeStep > 0 ? (
                  <button
                    type="button"
                    onClick={() => setWelcomeStep(welcomeStep - 1)}
                    className="h-[52px] rounded-pill border border-input bg-card px-[22px] text-body-md font-bold"
                  >
                    Back
                  </button>
                ) : null}
                <button
                  type="button"
                  data-burst={welcomeStep === 2 ? "1" : undefined}
                  onClick={() => {
                    if (welcomeStep === 2) {
                      setDone(["community", "calendar"]);
                      setStage("dashboard");
                    } else {
                      setWelcomeStep(welcomeStep + 1);
                    }
                  }}
                  className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-pill bg-cta text-body-md font-bold text-cta-foreground"
                >
                  {welcomeStep === 2
                    ? "Go to my bootcamp"
                    : welcomeStep === 0
                      ? "Let's go"
                      : "Continue"}
                  <ArrowRight size={16} weight="bold" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
