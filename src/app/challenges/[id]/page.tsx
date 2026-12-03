"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AppWindow,
  ArrowLeft,
  Buildings,
  Check,
  CheckCircle,
  DownloadSimple,
  EnvelopeSimple,
  FlagBanner,
  Heart,
  Hourglass,
  Images,
  LockSimple,
  Megaphone,
  PaperPlaneTilt,
  Scales,
  Star,
  Tray,
  UploadSimple,
  User,
  UsersThree,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { useRole } from "@/components/shell/useRole";
import { CHALLENGE_ICONS } from "@/app/challenges/icons";
import {
  BRAND_MARKS,
  PLACES,
  SAMPLE_ENTRIES,
  challengeMoney,
  challengeStatus,
  daysUntil,
  endingSoon,
  findChallenge,
  prizePool,
  shortDate,
  type Challenge,
  type ChallengeEntry,
  type EntryStatus,
} from "@/lib/challenges";

type View = "fan" | "organizer";
type JoinStep = "none" | "email" | "sent";
type EntryTab = "all" | "pending" | "approved" | "short";

type Post = {
  id: string;
  name: string;
  tag: "Host" | "Entry" | null;
  text: string;
  time: string;
  likes: number;
  mine?: boolean;
};

const AVATAR_TONES = [
  "bg-indigo-200 text-indigo-900",
  "bg-lime-400 text-indigo-900",
  "bg-indigo-800 text-white",
];

export default function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const challenge = findChallenge(id);
  if (!challenge) notFound();
  return <ChallengeView challenge={challenge} />;
}

function ChallengeView({ challenge }: { challenge: Challenge }) {
  const { role } = useRole();
  const [view, setView] = useState<View | null>(null);
  const active: View = view ?? (role === "organizer" ? "organizer" : "fan");

  const state = challengeStatus(challenge);
  const soon = endingSoon(challenge);
  const left = daysUntil(challenge.endsAt);
  const Icon = CHALLENGE_ICONS[challenge.icon];
  const mark = BRAND_MARKS[challenge.mark];

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/challenges"
            className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
          >
            <ArrowLeft size={14} weight="bold" />
            Challenges
          </Link>

          {/* The design shows both sides of a challenge from one screen, so a
              sponsor can check what entrants see without switching account. */}
          <div
            role="group"
            aria-label="Switch view"
            className="flex rounded-pill bg-muted p-1"
          >
            {(
              [
                ["fan", "Participant", User],
                ["organizer", "Organizer", Buildings],
              ] as const
            ).map(([value, label, ViewIcon]) => {
              const on = active === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setView(value)}
                  className={`flex h-[34px] items-center gap-1.5 rounded-pill px-3.5 text-[13px] font-bold ${
                    on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                  }`}
                >
                  <ViewIcon size={14} weight="bold" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {active === "fan" ? (
          <ParticipantView
            challenge={challenge}
            state={state}
            soon={soon}
            left={left}
            Icon={Icon}
            mark={mark}
          />
        ) : (
          <OrganizerView challenge={challenge} state={state} left={left} />
        )}
      </div>
    </AppShell>
  );
}

/* ------------------------------------------------------------------ fan */

function ParticipantView({
  challenge,
  state,
  soon,
  left,
  Icon,
  mark,
}: {
  challenge: Challenge;
  state: ReturnType<typeof challengeStatus>;
  soon: boolean;
  left: number;
  Icon: (typeof CHALLENGE_ICONS)[string] | undefined;
  mark: { bg: string; fg: string };
}) {
  const [joined, setJoined] = useState(false);
  const [joinStep, setJoinStep] = useState<JoinStep>("none");
  const [email, setEmail] = useState("ada@gmail.com");
  const [resent, setResent] = useState(false);
  const [reminded, setReminded] = useState(false);
  const [done, setDone] = useState<[boolean, boolean]>([false, false]);
  const [uploaded, setUploaded] = useState(false);
  const [caption, setCaption] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [votes, setVotes] = useState<Record<string, boolean>>({});

  const statusLabel =
    state === "upcoming"
      ? `Opens ${shortDate(challenge.startsAt)}`
      : state === "ended"
        ? "Winners announced"
        : `${soon ? "Ending soon" : "Open"} · ${left} days left`;

  const stats: [string, string][] = [
    ["Prize pool", challengeMoney(challenge, prizePool(challenge))],
    [
      state === "upcoming" ? "Opens" : "Entries close",
      shortDate(state === "upcoming" ? challenge.startsAt : challenge.endsAt),
    ],
    ["Joined", (challenge.joined + (joined ? 1 : 0)).toLocaleString("en-US")],
    ["Entry", "Free"],
  ];

  const tasks = [
    `Download ${challenge.brand} and create a free account`,
    challenge.task,
    `Submit your entry here before ${shortDate(challenge.endsAt)}`,
  ];
  const doneCount = done.filter(Boolean).length + (submitted ? 1 : 0);

  const top = useMemo(
    () =>
      SAMPLE_ENTRIES.filter((entry) => entry.status === "approved")
        .slice()
        .sort((a, b) => b.votes - a.votes)
        .slice(0, 6),
    [],
  );

  return (
    <>
      <section className="overflow-hidden rounded-3xl bg-card shadow-sm">
        <div className="relative h-[220px] overflow-hidden bg-indigo-900">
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
              size={64}
              weight="bold"
              className="absolute bottom-4 right-6 text-lime-400 opacity-80"
            />
          ) : null}
          <span
            className={`absolute left-5 top-5 flex h-7 items-center rounded-pill px-3 text-xs font-bold ${
              soon ? "bg-cta text-cta-foreground" : "bg-card text-foreground"
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="flex flex-col gap-[18px] px-6 pb-6">
          <span
            className={`relative -mt-9 grid size-[72px] place-items-center rounded-[20px] text-[32px] font-extrabold shadow-[0_0_0_4px_var(--card)] ${mark.bg} ${mark.fg}`}
          >
            {challenge.brand.charAt(0)}
          </span>

          <div className="flex max-w-[720px] flex-col gap-1.5">
            <span className="text-[13px] font-bold text-muted-foreground">
              {challenge.brand} · {challenge.category}
            </span>
            <h1 className="m-0 text-headline-md tracking-[-0.025em]">{challenge.title}</h1>
            <p className="m-0 text-body-md leading-relaxed text-muted-foreground [text-wrap:pretty]">
              {challenge.description}
            </p>
          </div>

          <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
            {stats.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col gap-0.5 rounded-[14px] bg-muted px-3.5 py-3"
              >
                <span className="text-xs font-semibold text-muted-foreground">{label}</span>
                <span data-count="1" className="text-[17px] font-extrabold">
                  {value}
                </span>
              </div>
            ))}
          </div>

          {joined ? (
            <div className="flex items-center gap-2.5 rounded-[18px] bg-accent px-4 py-3.5 text-sm">
              <CheckCircle size={20} weight="fill" className="text-primary" />
              <span>
                You&apos;re in. {challenge.perk} is yours once you finish the tasks below.
              </span>
            </div>
          ) : joinStep === "email" ? (
            <div className="flex max-w-[560px] flex-col gap-3 rounded-[18px] border border-border p-[18px]">
              <div>
                <div className="text-body-md font-bold">
                  Where should we send your join link?
                </div>
                <div className="text-[13px] text-muted-foreground">
                  We email you a link to confirm your spot and start the challenge.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@email.com"
                  aria-label="Your email"
                  className="h-12 min-w-0 flex-[1_1_220px] rounded-xl border border-input bg-card px-4 text-body-md text-foreground outline-none focus:border-ring"
                />
                <button
                  type="button"
                  onClick={() => email.includes("@") && setJoinStep("sent")}
                  className="flex h-12 items-center gap-1.5 rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground"
                >
                  <EnvelopeSimple size={16} weight="bold" />
                  Send join link
                </button>
              </div>
              <button
                type="button"
                onClick={() => setJoinStep("none")}
                className="self-start text-[13px] font-semibold text-muted-foreground"
              >
                Cancel
              </button>
            </div>
          ) : joinStep === "sent" ? (
            <div className="flex max-w-[560px] flex-col gap-3">
              <div className="flex items-center gap-2.5 text-sm">
                <PaperPlaneTilt size={20} weight="bold" className="text-primary" />
                <span>
                  Link sent to <b>{email}</b>. Open it to confirm your spot.
                </span>
              </div>

              {/* The design previews the confirmation email inline, so the
                  join flow can be walked through without a real inbox. */}
              <div className="overflow-hidden rounded-[18px] border border-border bg-background">
                <div className="flex items-center gap-2.5 border-b border-border bg-card px-4 py-3">
                  <Tray size={16} weight="bold" className="text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold">
                      Fannero · {challenge.brand}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      Confirm your spot in {challenge.title}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">now</span>
                </div>
                <div className="flex flex-col items-start gap-3 p-5">
                  <span
                    className={`grid size-11 place-items-center rounded-xl text-xl font-extrabold ${mark.bg} ${mark.fg}`}
                  >
                    {challenge.brand.charAt(0)}
                  </span>
                  <div className="text-[17px] font-bold">You&apos;re almost in</div>
                  <div className="text-sm leading-relaxed text-muted-foreground">
                    Tap the button to join {challenge.title}. You&apos;ll get the brief, your
                    task list and a link to download {challenge.brand}. Entries close{" "}
                    {shortDate(challenge.endsAt)}.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setJoined(true);
                      setJoinStep("none");
                    }}
                    data-burst="1"
                    className="flex h-[46px] items-center gap-2 rounded-pill bg-primary px-[22px] text-sm font-bold text-primary-foreground"
                  >
                    <FlagBanner size={16} weight="bold" />
                    Join the challenge
                  </button>
                  <span className="text-xs text-muted-foreground">
                    This link works once and expires in 24 hours.
                  </span>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setResent(true)}
                  className="text-[13px] font-bold text-link"
                >
                  {resent ? "Sent again" : "Resend link"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJoinStep("email");
                    setResent(false);
                  }}
                  className="text-[13px] font-semibold text-muted-foreground"
                >
                  Use a different email
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={state === "ended"}
                onClick={() =>
                  state === "upcoming" ? setReminded(!reminded) : setJoinStep("email")
                }
                className="flex h-[52px] items-center gap-2 rounded-pill bg-cta px-7 text-body-md font-bold text-cta-foreground disabled:opacity-45"
              >
                {state === "upcoming" ? (
                  <FlagBanner size={16} weight="bold" />
                ) : state === "ended" ? (
                  <LockSimple size={16} weight="bold" />
                ) : (
                  <FlagBanner size={16} weight="bold" />
                )}
                {state === "upcoming"
                  ? reminded
                    ? "Reminder set"
                    : "Remind me when it opens"
                  : state === "ended"
                    ? "Entries closed"
                    : "Join challenge"}
              </button>
              <span className="text-[13px] text-muted-foreground">
                {state === "ended"
                  ? "See the winning entries below."
                  : `Free to enter · ${challenge.brand} account needed`}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="m-0 text-title-lg">How to enter</h2>
              <span className="text-[13px] text-muted-foreground">
                {doneCount} of 3 done
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-pill bg-muted">
              <div
                data-grow="1"
                className="h-full rounded-pill bg-primary"
                style={{ width: `${Math.round((doneCount / 3) * 100)}%` }}
              />
            </div>

            {tasks.map((title, index) => {
              const isDone = index < 2 ? done[index] : submitted;
              const locked = !joined || index === 2;
              return (
                <div key={title} className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={locked}
                    aria-label={isDone ? "Mark not done" : "Mark done"}
                    data-burst={isDone ? undefined : "1"}
                    onClick={() =>
                      index < 2 &&
                      setDone(
                        (previous) =>
                          previous.map((value, position) =>
                            position === index ? !value : value,
                          ) as [boolean, boolean],
                      )
                    }
                    className={`grid size-8 flex-none place-items-center rounded-pill border-2 text-xs font-bold disabled:cursor-default ${
                      isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-foreground"
                    }`}
                  >
                    {isDone ? <Check size={14} weight="bold" /> : index + 1}
                  </button>
                  <span
                    className={`flex-1 text-sm font-semibold ${
                      locked && !isDone ? "text-muted-foreground" : ""
                    }`}
                  >
                    {title}
                  </span>
                  {index === 0 ? (
                    <span className="flex h-8 flex-none items-center gap-1.5 rounded-pill border border-input px-3 text-xs font-bold">
                      <AppWindow size={14} weight="bold" />
                      Get {challenge.brand}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </section>

          {joined && !submitted ? (
            <section className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-sm">
              <div>
                <h2 className="m-0 mb-0.5 text-title-lg">Your entry</h2>
                <p className="m-0 text-[13px] text-muted-foreground">
                  One entry per person. {challenge.brand} reviews it within a day.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploaded(!uploaded)}
                className={`flex flex-col items-center gap-1.5 rounded-[18px] border-2 border-dashed px-4 py-8 ${
                  uploaded
                    ? "border-primary bg-indigo-900 text-lime-400"
                    : "border-indigo-400 bg-accent text-accent-foreground"
                }`}
              >
                {uploaded ? (
                  <CheckCircle size={28} weight="bold" />
                ) : (
                  <UploadSimple size={28} weight="bold" />
                )}
                <span className="text-sm font-bold">
                  {uploaded ? "my-entry.jpg" : `Add your ${challenge.submits.toLowerCase()}`}
                </span>
                <span className="text-xs opacity-80">
                  {uploaded ? "Click to replace" : `Made in ${challenge.brand}`}
                </span>
              </button>
              <input
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Add a caption (optional)"
                aria-label="Entry caption"
                className="h-12 rounded-xl border border-input bg-card px-4 text-body-md outline-none focus:border-ring"
              />
              <button
                type="button"
                disabled={!uploaded}
                onClick={() => setSubmitted(true)}
                data-burst="1"
                className="h-[52px] rounded-pill bg-cta text-body-md font-bold text-cta-foreground disabled:opacity-45"
              >
                Submit entry
              </button>
            </section>
          ) : null}

          {submitted ? (
            <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-title-lg">Your entry</h2>
                <span className="flex h-7 items-center gap-1.5 rounded-pill bg-cta px-3 text-xs font-bold text-cta-foreground">
                  <Hourglass size={14} weight="bold" />
                  In review
                </span>
              </div>
              <div className="flex gap-2">
                {["Submitted", `Reviewed by ${challenge.brand}`, "Live for votes"].map(
                  (label, index) => (
                    <div key={label} className="flex flex-1 flex-col gap-1.5">
                      <div
                        className={`h-1.5 rounded-pill ${index < 1 ? "bg-primary" : "bg-muted"}`}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          index < 1 ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  ),
                )}
              </div>
              <p className="m-0 text-sm leading-relaxed text-muted-foreground">
                {challenge.brand} reviews entries within a day. We&apos;ll email you at{" "}
                {email} when it&apos;s live.
              </p>
            </section>
          ) : null}

          <CommunityFeed challenge={challenge} joined={joined} submitted={submitted} />

          <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="m-0 text-title-lg">Top entries</h2>
              <span className="text-[13px] text-muted-foreground">
                Fans vote, {challenge.brand} picks the winners
              </span>
            </div>
            <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(160px,1fr))]">
              {top.map((entry, index) => {
                const voted = !!votes[entry.handle];
                return (
                  <div
                    key={entry.handle}
                    data-tilt="1"
                    className="flex flex-col gap-2 rounded-[18px] bg-muted p-3"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-indigo-900">
                      <div
                        aria-hidden
                        className="absolute inset-0"
                        style={{
                          background:
                            "repeating-linear-gradient(45deg,var(--indigo-800) 0 14px,transparent 14px 34px)",
                        }}
                      />
                      <span
                        className={`absolute left-2 top-2 grid size-7 place-items-center rounded-pill text-xs font-extrabold ${
                          index === 0 ? "bg-cta text-cta-foreground" : "bg-card text-foreground"
                        }`}
                      >
                        {index + 1}
                      </span>
                    </div>
                    <span className="truncate text-[13px] font-bold">{entry.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setVotes((previous) => ({ ...previous, [entry.handle]: !voted }))
                      }
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-pill text-xs font-bold ${
                        voted ? "bg-primary text-primary-foreground" : "bg-card text-foreground"
                      }`}
                    >
                      <Heart size={14} weight={voted ? "fill" : "bold"} />
                      {(entry.votes + (voted ? 1 : 0)).toLocaleString("en-US")} votes
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className="rounded-3xl bg-card p-5 shadow-sm">
            <h2 className="m-0 mb-1 text-title-md">Prizes</h2>
            <p className="m-0 mb-3 text-[13px] text-muted-foreground">
              Paid into your Fannero wallet. Everyone who enters also gets {challenge.perk}.
            </p>
            <div className="flex flex-col gap-2">
              {challenge.prizes.map((amount, index) => (
                <div
                  key={PLACES[index]}
                  className={`flex items-center justify-between gap-2 rounded-[14px] px-4 py-3 text-sm font-bold ${
                    index === 0
                      ? "bg-cta text-cta-foreground"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  <span>{PLACES[index]}</span>
                  <span>{challengeMoney(challenge, amount)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl bg-card p-5 shadow-sm">
            <h2 className="m-0 mb-3 text-title-md">Rules</h2>
            <div className="flex flex-col gap-3">
              {(
                [
                  [User, "One entry per person. You must be 16 or older."],
                  [AppWindow, `Your entry has to be made with ${challenge.brand}.`],
                  [
                    Scales,
                    `Fans vote, then ${challenge.brand} picks winners from the top 20. Winners are paid to their Fannero wallet.`,
                  ],
                ] as const
              ).map(([RuleIcon, text]) => (
                <div key={text} className="flex items-start gap-2.5 text-[13px] leading-relaxed">
                  <RuleIcon
                    size={18}
                    weight="bold"
                    className="mt-0.5 flex-none text-muted-foreground"
                  />
                  {text}
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}

/** The host's pinned brief plus the questions entrants ask under it. */
function CommunityFeed({
  challenge,
  joined,
  submitted,
}: {
  challenge: Challenge;
  joined: boolean;
  submitted: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [mine, setMine] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const base: Post[] = useMemo(
    () => [
      {
        id: "b0",
        name: challenge.brand,
        tag: "Host",
        text: "Welcome everyone! Read the brief above before you start. We review every entry within a day and reply to questions here.",
        time: "2 days ago",
        likes: 214,
      },
      {
        id: "b1",
        name: "Tobi Lawal",
        tag: "Entry",
        text: `Posted mine. Edited with two filters and a warm grade.`,
        time: "5 h ago",
        likes: 96,
      },
      {
        id: "b2",
        name: "Kemi Bello",
        tag: null,
        text: "Does the entry have to be new, or can we use something we made earlier this year?",
        time: "3 h ago",
        likes: 18,
      },
      {
        id: "b3",
        name: challenge.brand,
        tag: "Host",
        text: `Older work is fine, as long as the edit is done in ${challenge.brand}.`,
        time: "2 h ago",
        likes: 41,
      },
    ],
    [challenge.brand],
  );

  const posts = [...mine, ...base];

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="m-0 text-title-lg">Community</h2>
        <span className="text-[13px] text-muted-foreground">{posts.length} posts</span>
      </div>

      {joined ? (
        <div className="flex flex-wrap gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask the host a question"
            aria-label="Write a post"
            className="h-12 min-w-0 flex-[1_1_220px] rounded-xl border border-input bg-background px-4 text-body-md outline-none focus:border-ring"
          />
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={() => {
              setMine((previous) => [
                {
                  id: `u${previous.length}`,
                  name: "You",
                  tag: submitted ? "Entry" : null,
                  text: draft.trim(),
                  time: "Just now",
                  likes: 0,
                  mine: true,
                },
                ...previous,
              ]);
              setDraft("");
            }}
            className="h-12 rounded-pill bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-45"
          >
            Post
          </button>
        </div>
      ) : (
        <p className="m-0 text-[13px] text-muted-foreground">
          Join the challenge to post here.
        </p>
      )}

      {posts.map((post, index) => {
        const host = post.tag === "Host";
        const isLiked = !!liked[post.id];
        return (
          <div key={post.id} className="flex items-start gap-2.5">
            <span
              className={`grid size-9 flex-none place-items-center rounded-pill text-xs font-bold ${
                post.mine
                  ? "bg-primary text-primary-foreground"
                  : host
                    ? `${BRAND_MARKS[challenge.mark].bg} ${BRAND_MARKS[challenge.mark].fg}`
                    : AVATAR_TONES[index % AVATAR_TONES.length]
              }`}
            >
              {post.name.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
                {post.name}
                {post.tag ? (
                  <span
                    className={`flex h-5 items-center rounded-pill px-2 text-[11px] font-bold ${
                      host ? "bg-cta text-cta-foreground" : "bg-accent text-accent-foreground"
                    }`}
                  >
                    {post.tag}
                  </span>
                ) : null}
                <span className="font-medium text-muted-foreground">· {post.time}</span>
              </div>
              <div className="text-sm leading-relaxed">{post.text}</div>
              <button
                type="button"
                onClick={() => setLiked((previous) => ({ ...previous, [post.id]: !isLiked }))}
                className={`mt-1 flex items-center gap-1.5 text-xs font-semibold ${
                  isLiked ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Heart size={14} weight={isLiked ? "fill" : "bold"} />
                {post.likes + (isLiked ? 1 : 0)}
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

/* ------------------------------------------------------------ organizer */

function OrganizerView({
  challenge,
  state,
  left,
}: {
  challenge: Challenge;
  state: ReturnType<typeof challengeStatus>;
  left: number;
}) {
  const [entries, setEntries] = useState<ChallengeEntry[]>(SAMPLE_ENTRIES);
  const [tab, setTab] = useState<EntryTab>("all");
  const [announced, setAnnounced] = useState(false);

  function patch(index: number, change: Partial<ChallengeEntry>) {
    setEntries((previous) =>
      previous.map((entry, position) =>
        position === index ? { ...entry, ...change } : entry,
      ),
    );
  }

  const approved = entries.filter((entry) => entry.status === "approved");
  const shortlist = approved
    .filter((entry) => entry.shortlisted)
    .sort((a, b) => b.votes - a.votes);
  const counts: Record<EntryTab, number> = {
    all: entries.length,
    pending: entries.filter((entry) => entry.status === "pending").length,
    approved: approved.length,
    short: shortlist.length,
  };

  const rows = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) =>
      tab === "all"
        ? true
        : tab === "short"
          ? entry.shortlisted
          : entry.status === (tab as EntryStatus),
    );

  const stats: [typeof UsersThree, string, string, string][] = [
    [UsersThree, "Joined", challenge.joined.toLocaleString("en-US"), "Free entries"],
    [
      Images,
      "Entries",
      challenge.entries.toLocaleString("en-US"),
      challenge.joined
        ? `${Math.round((challenge.entries / challenge.joined) * 100)}% of people who joined`
        : "",
    ],
    [
      DownloadSimple,
      "Product sign-ups",
      challenge.signups.toLocaleString("en-US"),
      "Through your challenge link",
    ],
    [Hourglass, "To review", String(counts.pending), "New entries waiting"],
  ];

  const canAnnounce = shortlist.length >= challenge.prizes.length && !announced;

  return (
    <>
      <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[13px] font-bold text-muted-foreground">
              {challenge.brand} · {challenge.category}
            </span>
            <h1 className="m-0 text-headline-sm tracking-[-0.02em]">{challenge.title}</h1>
          </div>
          <span className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
            <span
              className={`size-2 rounded-pill ${
                state === "open" ? "bg-success" : "bg-muted-foreground"
              }`}
            />
            {state === "upcoming"
              ? `Scheduled · opens ${shortDate(challenge.startsAt)}`
              : state === "ended"
                ? `Ended ${shortDate(challenge.endsAt)}`
                : `Live · closes ${shortDate(challenge.endsAt)} (${left} days)`}
          </span>
        </div>

        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          {stats.map(([StatIcon, label, value, note]) => (
            <div key={label} className="flex flex-col gap-1 rounded-[18px] bg-muted px-5 py-4">
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
                <StatIcon size={14} weight="bold" />
                {label}
              </span>
              <span data-count="1" className="text-[26px] font-extrabold tracking-[-0.03em]">
                {value}
              </span>
              {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-title-lg">Entries</h2>
            <div
              role="group"
              aria-label="Filter entries"
              className="flex flex-wrap rounded-pill bg-muted p-1"
            >
              {(
                [
                  ["all", "All"],
                  ["pending", "To review"],
                  ["approved", "Approved"],
                  ["short", "Shortlist"],
                ] as const
              ).map(([value, label]) => {
                const on = tab === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTab(value)}
                    className={`h-[34px] rounded-pill px-3.5 text-[13px] font-bold ${
                      on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    {label} {counts[value]}
                  </button>
                );
              })}
            </div>
          </div>

          {rows.map(({ entry, index }) => (
            <div
              key={entry.handle}
              className="flex flex-wrap items-center gap-3 rounded-[18px] bg-muted px-4 py-3"
            >
              <div className="min-w-0 flex-[1_1_180px]">
                <div className="text-sm font-bold">{entry.name}</div>
                <div className="text-xs text-muted-foreground">
                  {entry.handle} · {entry.when}
                </div>
              </div>
              <span className="flex-none text-[13px] text-muted-foreground">
                {entry.status === "approved"
                  ? `${entry.votes.toLocaleString("en-US")} votes`
                  : "Not public yet"}
              </span>
              <span
                className={`flex h-7 flex-none items-center rounded-pill px-3 text-xs font-bold ${
                  entry.status === "pending"
                    ? "bg-cta text-cta-foreground"
                    : entry.status === "rejected"
                      ? "bg-card text-muted-foreground"
                      : "bg-accent text-accent-foreground"
                }`}
              >
                {entry.status === "pending"
                  ? "To review"
                  : entry.status === "rejected"
                    ? "Rejected"
                    : entry.shortlisted
                      ? "Shortlisted"
                      : "Approved"}
              </span>

              <div className="flex flex-none gap-2">
                {entry.status === "pending" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => patch(index, { status: "approved" })}
                      className="flex h-9 items-center gap-1.5 rounded-pill bg-primary px-3.5 text-xs font-bold text-primary-foreground"
                    >
                      <CheckCircle size={14} weight="bold" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => patch(index, { status: "rejected", shortlisted: false })}
                      className="flex h-9 items-center gap-1.5 rounded-pill border border-input px-3.5 text-xs font-bold"
                    >
                      <XCircle size={14} weight="bold" />
                      Reject
                    </button>
                  </>
                ) : null}
                {entry.status === "approved" ? (
                  <button
                    type="button"
                    onClick={() => patch(index, { shortlisted: !entry.shortlisted })}
                    className={`flex h-9 items-center gap-1.5 rounded-pill px-3.5 text-xs font-bold ${
                      entry.shortlisted
                        ? "bg-primary text-primary-foreground"
                        : "border border-input"
                    }`}
                  >
                    <Star size={14} weight={entry.shortlisted ? "fill" : "bold"} />
                    {entry.shortlisted ? "Remove" : "Shortlist"}
                  </button>
                ) : null}
              </div>
            </div>
          ))}

          {rows.length === 0 ? (
            <p className="m-0 py-6 text-center text-sm text-muted-foreground">
              Nothing in this list.
            </p>
          ) : null}
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-3xl bg-card p-5 shadow-sm">
          <div>
            <h2 className="m-0 mb-0.5 text-title-md">Winners</h2>
            <p className="m-0 text-[13px] text-muted-foreground">
              Shortlisted entries fill the prize slots by votes.
            </p>
          </div>

          {challenge.prizes.map((amount, index) => {
            const winner = shortlist[index];
            return (
              <div
                key={PLACES[index]}
                className={`flex items-center justify-between gap-2 rounded-[14px] px-4 py-3 text-sm font-bold ${
                  winner && index === 0
                    ? "bg-cta text-cta-foreground"
                    : winner
                      ? "bg-secondary text-secondary-foreground"
                      : "border border-dashed border-input bg-muted text-muted-foreground"
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold opacity-80">
                    {PLACES[index]}
                  </span>
                  <span className="block truncate">
                    {winner ? winner.name : "Shortlist an entry"}
                  </span>
                </span>
                <span className="flex-none">{challengeMoney(challenge, amount)}</span>
              </div>
            );
          })}

          <button
            type="button"
            disabled={!canAnnounce}
            onClick={() => setAnnounced(true)}
            data-burst="1"
            className="flex h-[52px] items-center justify-center gap-2 rounded-pill bg-primary text-body-md font-bold text-primary-foreground disabled:opacity-45"
          >
            {announced ? <Check size={18} weight="bold" /> : <Megaphone size={18} weight="bold" />}
            {announced ? "Winners announced" : "Announce winners"}
          </button>
          <p className="m-0 text-center text-xs text-muted-foreground">
            {announced
              ? "Participants were notified and prizes sent to winners' wallets."
              : shortlist.length < challenge.prizes.length
                ? `Shortlist ${challenge.prizes.length - shortlist.length} more to announce.`
                : "Every participant gets notified."}
          </p>
        </aside>
      </div>
    </>
  );
}
