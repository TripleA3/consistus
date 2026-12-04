"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  GraduationCap,
  Plus,
  Ticket,
  Trash,
  Trophy,
  UploadSimple,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { createEvent } from "@/lib/api/events";
import { money } from "@/lib/format";
import type { EventCategory, EventItem, User } from "@/lib/types";

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: "concerts", label: "Concerts" },
  { value: "nightlife", label: "Nightlife" },
  { value: "tech-and-gaming", label: "Tech & Gaming" },
  { value: "food-and-drinks", label: "Food & Drinks" },
  { value: "networking", label: "Networking" },
];

/**
 * The three things an organizer can put on Fannero. Only an event has a
 * table behind it today; training and challenges arrive with the Prisma
 * migration as `Listing` rows, so the wizard builds them but stops short
 * of publishing rather than writing them into the events table.
 */
type Kind = "event" | "training" | "challenge";

const KINDS: { value: Kind; label: string; desc: string; Icon: typeof Ticket }[] = [
  {
    value: "event",
    label: "Event",
    desc: "Concerts, shows, parties, meet-ups. In person or online.",
    Icon: Ticket,
  },
  {
    value: "training",
    label: "Virtual training",
    desc: "Courses, masterclasses and workshops with lessons and live sessions.",
    Icon: GraduationCap,
  },
  {
    value: "challenge",
    label: "Challenge",
    desc: "For brands and companies. Invite people to try your product, complete tasks and win prizes.",
    Icon: Trophy,
  },
];

function stepsFor(kind: Kind) {
  return [
    "Details",
    kind === "challenge" ? "Tasks & prizes" : kind === "training" ? "Pricing" : "Tickets",
    "Community",
    "Review & publish",
  ];
}

/** Category options per kind, as the design lists them. */
const KIND_CATEGORIES: Record<Exclude<Kind, "event">, string[]> = {
  training: [
    "Business & money",
    "Content creation",
    "Music production",
    "Fitness",
    "Acting & film",
  ],
  challenge: [
    "App & software",
    "Photo & video",
    "Music",
    "Design",
    "Coding",
    "Fintech",
    "Fitness",
    "Content creation",
  ],
};

type TierDraft = { name: string; price: string; quantity: string };

type PrizeDraft = { place: string; amount: string };

type Draft = {
  title: string;
  category: EventCategory;
  online: boolean;
  venue: string;
  city: string;
  address: string;
  startsAt: string;
  endsAt: string;
  description: string;
};

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";
const LABEL = "flex flex-col gap-1.5 text-[13px] font-semibold";
const CARD = "flex flex-col gap-5 rounded-3xl bg-card p-6 shadow-sm";

export default function CreateEventPage() {
  return (
    <RequireAuth role="talent">
      <CreateEventWizard />
    </RequireAuth>
  );
}

function CreateEventWizard() {
  const { user: maybeUser } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const requested = search.get("kind");

  const [kind, setKind] = useState<Kind>(
    requested === "training" || requested === "challenge" ? requested : "event",
  );
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({
    title: "",
    category: "concerts",
    online: false,
    venue: "",
    city: "",
    address: "",
    startsAt: "",
    endsAt: "",
    description: "",
  });
  const [tiers, setTiers] = useState<TierDraft[]>([
    { name: "Regular", price: "", quantity: "" },
  ]);
  const [kindCategory, setKindCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [taskDraft, setTaskDraft] = useState("");
  const [prizes, setPrizes] = useState<PrizeDraft[]>([
    { place: "1st place", amount: "" },
    { place: "2nd place", amount: "" },
    { place: "3rd place", amount: "" },
  ]);
  const [perk, setPerk] = useState("");
  const [community, setCommunity] = useState(true);
  const [communityName, setCommunityName] = useState("");
  const [welcome, setWelcome] = useState("");
  const [access, setAccess] = useState<"buyers" | "anyone" | "invite">("buyers");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState<EventItem | null>(null);

  if (!maybeUser) return null;
  const user: User = maybeUser;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function setTier(index: number, patch: Partial<TierDraft>) {
    setTiers((all) => all.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)));
  }

  const STEPS = stepsFor(kind);
  const noun = kind === "challenge" ? "challenge" : kind === "training" ? "training" : "event";

  /** Switching kind resets what the other kinds don't carry. */
  function pickKind(next: Kind) {
    setKind(next);
    setError(null);
    setKindCategory("");
    if (next !== "event") set("online", true);
    if (next === "challenge") setAccess("anyone");
    else if (access === "anyone") setAccess("buyers");
  }

  function challengeProblem() {
    if (!brand.trim()) return "Say which brand is running it.";
    if (tasks.length === 0) return "Add at least one task.";
    for (const prize of prizes) {
      if (!prize.place.trim()) return "Every prize needs a place.";
      if (prize.amount === "" || Number(prize.amount) <= 0) return "Set every prize amount.";
    }
    return null;
  }

  function detailsProblem() {
    if (!draft.title.trim()) return `Give your ${noun} a name.`;
    if (!draft.startsAt || !draft.endsAt) return "Set when it starts and ends.";
    if (new Date(draft.endsAt) <= new Date(draft.startsAt))
      return "It has to end after it starts.";
    // Training and challenges are always online, so they never ask for one.
    if (kind === "event" && !draft.online && (!draft.venue.trim() || !draft.city.trim()))
      return "Say where it is.";
    if (kind !== "event" && !kindCategory) return "Pick a category.";
    if (!draft.description.trim()) return "Add a short description.";
    return null;
  }

  function ticketsProblem() {
    if (tiers.length === 0) return "Add at least one ticket type.";
    for (const tier of tiers) {
      if (!tier.name.trim()) return "Every ticket type needs a name.";
      if (Number(tier.quantity) <= 0) return "Every ticket type needs a quantity.";
      if (tier.price === "" || Number(tier.price) < 0) return "Set a price, or 0 for free.";
    }
    return null;
  }

  function next() {
    const problem =
      step === 0
        ? detailsProblem()
        : step === 1
          ? kind === "challenge"
            ? challengeProblem()
            : ticketsProblem()
          : null;
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((n) => n + 1);
  }

  async function publish() {
    if (kind !== "event") {
      setError(
        `Publishing a ${noun} needs the listing model, which isn't in the database yet. Everything you've set is kept on this screen.`,
      );
      return;
    }
    const problem = detailsProblem() ?? ticketsProblem();
    if (problem) {
      setError(problem);
      return;
    }
    setSubmitting(true);
    try {
      const created = await createEvent({
        title: draft.title.trim(),
        description: draft.description.trim(),
        category: draft.category,
        venue: draft.online ? "Online" : draft.venue.trim(),
        city: draft.online ? "Online" : draft.city.trim(),
        address: draft.online ? "" : draft.address.trim(),
        startsAt: new Date(draft.startsAt).toISOString(),
        endsAt: new Date(draft.endsAt).toISOString(),
        hostTalentId: user.id,
        organizerName: user.name,
        ticketTiers: tiers.map((tier) => ({
          name: tier.name.trim(),
          price: Number(tier.price),
          currency: "NGN",
          quantityAvailable: Number(tier.quantity),
          perks: [],
        })),
      });
      setPublished(created);
      router.refresh();
    } catch {
      setError("We couldn't publish that. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (published) {
    return (
      <AppShell name={user.name} avatarUrl={user.avatarUrl}>
        <div className="mx-auto flex max-w-lg flex-col items-center gap-6 py-12 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-cta text-cta-foreground">
            <CheckCircle size={32} weight="bold" />
          </span>
          <div>
            <h1 className="text-headline-md tracking-[-0.025em]">{published.title} is live</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              It&rsquo;s on Discover now, and tickets are on sale.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href={`/events/${published.id}`}
              className="flex h-12 items-center rounded-pill bg-cta px-6 text-[15px] font-bold text-cta-foreground"
            >
              View the event page
            </Link>
            <Link
              href="/events?tab=hosting"
              className="flex h-12 items-center rounded-pill border border-input px-5 text-sm font-bold text-foreground"
            >
              My events
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const lead = tiers.reduce(
    (low, tier) => Math.min(low, Number(tier.price) || 0),
    Number.POSITIVE_INFINITY,
  );
  const capacity = tiers.reduce((sum, tier) => sum + (Number(tier.quantity) || 0), 0);
  const prizePool = prizes.reduce((sum, prize) => sum + (Number(prize.amount) || 0), 0);

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg tracking-[-0.025em]">
            {kind === "challenge"
              ? "Create a challenge"
              : kind === "training"
                ? "Create a virtual training"
                : "Create an event"}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            Four steps. Nothing is published until the last one.
          </p>
        </div>

        <ol className="grid list-none grid-cols-2 gap-2 p-0 min-[700px]:grid-cols-4">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-col gap-2">
              <span
                className={`h-1.5 rounded-pill transition-colors ${
                  i <= step ? "bg-primary" : "bg-border"
                }`}
              />
              <span
                className={`text-[13px] font-bold ${
                  i <= step ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {i + 1}. {label}
              </span>
            </li>
          ))}
        </ol>

        {step === 0 ? (
          <section className={CARD}>
            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-title-lg">What are you putting on?</h2>
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
                {KINDS.map((option) => {
                  const on = kind === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickKind(option.value)}
                      className={`flex items-start gap-3 rounded-[18px] border-2 p-4 text-left ${
                        on ? "border-primary bg-accent" : "border-border bg-card"
                      }`}
                    >
                      <span
                        className={`grid size-10 flex-none place-items-center rounded-[14px] ${
                          on
                            ? "bg-cta text-cta-foreground"
                            : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        <option.Icon size={20} weight="bold" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold">{option.label}</span>
                        <span className="text-xs text-muted-foreground">{option.desc}</span>
                      </span>
                      {on ? (
                        <CheckCircle size={18} weight="fill" className="flex-none text-primary" />
                      ) : (
                        <Circle size={18} weight="bold" className="flex-none text-muted-foreground" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* No upload pipeline yet, so covers come from the design's
                photography by title — see src/lib/images.ts. */}
            <div className="flex h-[180px] flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-border bg-accent text-accent-foreground">
              <UploadSimple size={28} weight="bold" />
              <span className="text-[15px] font-bold">Cover image</span>
              <span className="text-[13px] text-muted-foreground">
                Picked for you until uploads are wired up
              </span>
            </div>

            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
              <label className={`${LABEL} col-span-full`}>
                {kind === "challenge"
                  ? "Challenge title"
                  : kind === "training"
                    ? "Training title"
                    : "Event name"}
                <input
                  value={draft.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder={
                    kind === "challenge"
                      ? "e.g. Edit your best Lagos shot"
                      : kind === "training"
                        ? "e.g. Creator Bootcamp"
                        : "e.g. Afro Night Live"
                  }
                  className={FIELD}
                />
              </label>

              <label className={LABEL}>
                Category
                {kind === "event" ? (
                  <select
                    value={draft.category}
                    onChange={(event) => set("category", event.target.value as EventCategory)}
                    className={FIELD}
                  >
                    {CATEGORIES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={kindCategory}
                    onChange={(event) => setKindCategory(event.target.value)}
                    className={FIELD}
                  >
                    <option value="">Pick one</option>
                    {KIND_CATEGORIES[kind].map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <div className={LABEL} hidden={kind !== "event"}>
                Format
                <div className="flex h-12 rounded-pill bg-muted p-1">
                  {(
                    [
                      [false, "In person"],
                      [true, "Online"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={draft.online === value}
                      onClick={() => set("online", value)}
                      className={`flex-1 rounded-pill text-sm font-bold text-foreground ${
                        draft.online === value ? "bg-card" : ""
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className={LABEL}>
                {kind === "challenge" ? "Opens" : kind === "training" ? "First session" : "Starts"}
                <input
                  type="datetime-local"
                  value={draft.startsAt}
                  onChange={(event) => set("startsAt", event.target.value)}
                  className={FIELD}
                />
              </label>

              <label className={LABEL}>
                {kind === "challenge" ? "Entries close" : "Ends"}
                <input
                  type="datetime-local"
                  value={draft.endsAt}
                  onChange={(event) => set("endsAt", event.target.value)}
                  className={FIELD}
                />
              </label>

              {draft.online || kind !== "event" ? null : (
                <>
                  <label className={LABEL}>
                    Venue
                    <input
                      value={draft.venue}
                      onChange={(event) => set("venue", event.target.value)}
                      placeholder="Eko Convention Centre"
                      className={FIELD}
                    />
                  </label>
                  <label className={LABEL}>
                    City
                    <input
                      value={draft.city}
                      onChange={(event) => set("city", event.target.value)}
                      placeholder="Lagos"
                      className={FIELD}
                    />
                  </label>
                  <label className={`${LABEL} col-span-full`}>
                    Address
                    <input
                      value={draft.address}
                      onChange={(event) => set("address", event.target.value)}
                      placeholder="Plot 1415 Adetokunbo Ademola Street, Victoria Island"
                      className={FIELD}
                    />
                  </label>
                </>
              )}

              <label className={`${LABEL} col-span-full`}>
                Description
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder={
                    kind === "challenge"
                      ? "What should people make, and how are winners picked?"
                      : kind === "training"
                        ? "What will people learn, and how does the programme run?"
                        : "What's the night about? Who's on? What should people expect?"
                  }
                  className="resize-y rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] text-foreground outline-none focus-visible:border-primary"
                />
              </label>
            </div>
          </section>
        ) : null}

        {step === 1 && kind === "challenge" ? (
          <section className={CARD}>
            <div>
              <h2 className="m-0 text-title-lg">Tasks &amp; prizes</h2>
              <p className="m-0 text-[13px] text-muted-foreground">
                Entry is always free. People finish the tasks, then fans vote.
              </p>
            </div>

            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
              <label className={LABEL}>
                Brand
                <input
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  placeholder="Snapframe"
                  className={FIELD}
                />
              </label>
              <label className={LABEL}>
                Product link
                <input
                  value={productUrl}
                  onChange={(event) => setProductUrl(event.target.value)}
                  placeholder="snapframe.app/get"
                  className={FIELD}
                />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold">Tasks</span>
              {tasks.map((task, index) => (
                <div
                  key={`${task}-${index}`}
                  className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3"
                >
                  <span className="grid size-7 flex-none place-items-center rounded-pill bg-card text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="flex-1 text-sm">{task}</span>
                  <button
                    type="button"
                    aria-label={`Remove task ${index + 1}`}
                    onClick={() => setTasks((all) => all.filter((_, i) => i !== index))}
                    className="text-destructive"
                  >
                    <Trash size={16} weight="bold" />
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <input
                  value={taskDraft}
                  onChange={(event) => setTaskDraft(event.target.value)}
                  placeholder="e.g. Edit a photo of Lagos using at least two filters"
                  aria-label="New task"
                  className={`${FIELD} min-w-0 flex-[1_1_240px]`}
                />
                <button
                  type="button"
                  disabled={!taskDraft.trim()}
                  onClick={() => {
                    setTasks((all) => [...all, taskDraft.trim()]);
                    setTaskDraft("");
                  }}
                  className="flex h-12 items-center gap-1.5 rounded-pill bg-secondary px-4 text-[13px] font-bold text-secondary-foreground disabled:opacity-45"
                >
                  <Plus size={14} weight="bold" />
                  Add task
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold">Prizes</span>
              {prizes.map((prize, index) => (
                <div
                  key={prize.place}
                  className="grid items-end gap-3 rounded-[18px] bg-muted p-4 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]"
                >
                  <label className={LABEL}>
                    Place
                    <input
                      value={prize.place}
                      onChange={(event) =>
                        setPrizes((all) =>
                          all.map((item, i) =>
                            i === index ? { ...item, place: event.target.value } : item,
                          ),
                        )
                      }
                      className={FIELD}
                    />
                  </label>
                  <label className={LABEL}>
                    Amount (₦)
                    <input
                      inputMode="numeric"
                      value={prize.amount}
                      onChange={(event) =>
                        setPrizes((all) =>
                          all.map((item, i) =>
                            i === index
                              ? { ...item, amount: event.target.value.replace(/\D/g, "") }
                              : item,
                          ),
                        )
                      }
                      placeholder="400000"
                      className={FIELD}
                    />
                  </label>
                </div>
              ))}
            </div>

            <label className={LABEL}>
              Perk for everyone who enters
              <input
                value={perk}
                onChange={(event) => setPerk(event.target.value)}
                placeholder="3 months of Snapframe Pro"
                className={FIELD}
              />
            </label>
          </section>
        ) : null}

        {step === 1 && kind !== "challenge" ? (
          <section className={CARD}>
            <div>
              <h2 className="m-0 text-title-lg">
                {kind === "training" ? "Pricing" : "Tickets"}
              </h2>
              <p className="m-0 text-[13px] text-muted-foreground">
                {kind === "training"
                  ? "One row per access level. Set a price of 0 for a free seat."
                  : "Set a price of 0 for a free tier."}
              </p>
            </div>

            {tiers.map((tier, index) => (
              <div
                key={index}
                className="grid items-end gap-3 rounded-[18px] bg-muted p-4 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]"
              >
                <label className={LABEL}>
                  Name
                  <input
                    value={tier.name}
                    onChange={(event) => setTier(index, { name: event.target.value })}
                    placeholder="Regular"
                    className={FIELD}
                  />
                </label>
                <label className={LABEL}>
                  Price (₦)
                  <input
                    inputMode="numeric"
                    value={tier.price}
                    onChange={(event) =>
                      setTier(index, { price: event.target.value.replace(/\D/g, "") })
                    }
                    placeholder="15000"
                    className={FIELD}
                  />
                </label>
                <label className={LABEL}>
                  Quantity
                  <input
                    inputMode="numeric"
                    value={tier.quantity}
                    onChange={(event) =>
                      setTier(index, { quantity: event.target.value.replace(/\D/g, "") })
                    }
                    placeholder="1000"
                    className={FIELD}
                  />
                </label>
                {tiers.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Remove ${tier.name || "this tier"}`}
                    onClick={() => setTiers((all) => all.filter((_, i) => i !== index))}
                    className="grid size-12 place-items-center self-end rounded-xl border border-input text-destructive"
                  >
                    <Trash size={18} weight="bold" />
                  </button>
                ) : null}
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                setTiers((all) => [...all, { name: "", price: "", quantity: "" }])
              }
              className="flex h-11 w-fit items-center gap-1.5 rounded-pill bg-secondary px-4 text-[13px] font-bold text-secondary-foreground"
            >
              <Plus size={14} weight="bold" />
              {kind === "training" ? "Add an access level" : "Add a ticket type"}
            </button>
          </section>
        ) : null}

        {step === 2 ? (
          <section className={CARD}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="m-0 text-title-lg">Community</h2>
                <p className="m-0 text-[13px] text-muted-foreground">
                  A space where everyone taking part can talk to you and each other.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={community}
                aria-label="Create a community"
                onClick={() => setCommunity(!community)}
                className={`relative h-[26px] w-11 flex-none rounded-pill ${
                  community ? "bg-primary" : "bg-muted"
                }`}
              >
                <span
                  className="absolute top-[3px] size-5 rounded-pill bg-white shadow-xs transition-[left]"
                  style={{ left: community ? "21px" : "3px" }}
                />
              </button>
            </div>

            {community ? (
              <>
                <label className={LABEL}>
                  Community name
                  <input
                    value={communityName}
                    onChange={(event) => setCommunityName(event.target.value)}
                    placeholder={`${draft.title || "Untitled"} community`}
                    className={FIELD}
                  />
                </label>

                <div className={LABEL}>
                  Who can join
                  <div className="flex flex-col gap-2">
                    {(
                      [
                        [
                          "buyers",
                          kind === "challenge"
                            ? "Participants only"
                            : kind === "training"
                              ? "Paid members only"
                              : "Ticket holders only",
                          kind === "challenge"
                            ? "Everyone who joins is added automatically"
                            : kind === "training"
                              ? "Everyone who enrols is added automatically"
                              : "Everyone who buys a ticket is added automatically",
                        ],
                        [
                          "anyone",
                          "Anyone on Fannero",
                          kind === "challenge"
                            ? "Participants are added automatically, and fans can follow along"
                            : "Buyers are added automatically, and others can join too",
                        ],
                        ["invite", "Invite only", "You add people yourself"],
                      ] as const
                    ).map(([value, label, note]) => {
                      const on = access === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setAccess(value)}
                          className={`flex items-center gap-3 rounded-[14px] border-2 px-4 py-3 text-left ${
                            on ? "border-primary bg-accent" : "border-border bg-card"
                          }`}
                        >
                          {on ? (
                            <CheckCircle size={18} weight="fill" className="text-primary" />
                          ) : (
                            <Circle size={18} weight="bold" className="text-muted-foreground" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">{label}</span>
                            <span className="text-xs text-muted-foreground">{note}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className={`${LABEL}`}>
                  Pinned welcome post
                  <textarea
                    rows={3}
                    value={welcome}
                    onChange={(event) => setWelcome(event.target.value)}
                    placeholder="Welcome! Everything you need is pinned here. Say hi and find your crew."
                    className="resize-y rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] text-foreground outline-none focus-visible:border-primary"
                  />
                </label>
              </>
            ) : (
              <p className="m-0 flex items-center gap-2 text-[13px] text-muted-foreground">
                <UsersThree size={16} weight="bold" />
                No community. You can add one later.
              </p>
            )}
          </section>
        ) : null}

        {step === 3 ? (
          <section className={CARD}>
            <h2 className="m-0 text-title-lg">Review &amp; publish</h2>

            <dl className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
              {[
                ["Kind", KINDS.find((k) => k.value === kind)?.label ?? ""],
                ["Name", draft.title],
                [
                  "Category",
                  kind === "event"
                    ? (CATEGORIES.find((c) => c.value === draft.category)?.label ?? "")
                    : kindCategory,
                ],
                ["Where", draft.online ? "Online" : `${draft.venue}, ${draft.city}`],
                [
                  kind === "challenge" ? "Opens" : "When",
                  draft.startsAt ? new Date(draft.startsAt).toLocaleString("en-GB") : "",
                ],
                kind === "challenge"
                  ? ["Prize pool", money(prizePool)]
                  : ["Capacity", `${capacity.toLocaleString("en-US")} tickets`],
                kind === "challenge"
                  ? ["Entry", "Free"]
                  : ["From", Number.isFinite(lead) ? (lead === 0 ? "Free" : money(lead)) : "—"],
                ["Community", community ? (communityName || `${draft.title} community`) : "None"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-muted px-4 py-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-bold">{value || "—"}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2">
              {kind === "challenge"
                ? [
                    ...tasks.map((task, index) => ({
                      key: `task-${index}`,
                      left: `${index + 1}. ${task}`,
                      right: "Task",
                    })),
                    ...prizes.map((prize) => ({
                      key: prize.place,
                      left: prize.place,
                      right: prize.amount ? money(Number(prize.amount)) : "—",
                    })),
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center gap-3 rounded-xl border border-border px-4 py-3"
                    >
                      <Trophy size={20} weight="bold" className="flex-none text-primary" />
                      <span className="flex-1 text-sm font-bold">{row.left}</span>
                      <span className="text-[13px] text-muted-foreground">{row.right}</span>
                    </div>
                  ))
                : null}
              {kind === "challenge" ? null : tiers.map((tier, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border border-border px-4 py-3"
                >
                  <Ticket size={20} weight="bold" className="text-primary" />
                  <span className="flex-1 text-sm font-bold">{tier.name || "Untitled"}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {tier.quantity || 0} available
                  </span>
                  <span className="text-sm font-bold">
                    {Number(tier.price) === 0 ? "Free" : money(Number(tier.price))}
                  </span>
                </div>
              ))}
            </div>

            <p className="m-0 text-[13px] text-muted-foreground">{draft.description}</p>
          </section>
        ) : null}

        {error ? <p className="m-0 text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((n) => n - 1);
              }}
              className="flex h-12 items-center gap-1.5 rounded-pill border border-input px-5 text-sm font-bold text-foreground"
            >
              <ArrowLeft size={14} weight="bold" />
              Back
            </button>
          ) : null}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="h-12 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={publish}
              className="flex h-12 items-center gap-2 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground disabled:opacity-60"
            >
              <Circle size={14} weight="fill" />
              {submitting
                ? "Publishing…"
                : kind === "challenge"
                  ? "Publish challenge"
                  : kind === "training"
                    ? "Publish training"
                    : "Publish event"}
            </button>
          )}
        </div>

        {kind === "event" ? null : (
          <p className="m-0 text-[13px] text-muted-foreground">
            Training and challenges live in the design, but the database still
            only has an events table — publishing one lands with the Prisma
            migration. Until then,{" "}
            <Link
              href={kind === "training" ? "/training/creator-bootcamp" : "/challenges"}
              className="font-bold text-link"
            >
              see how one looks
            </Link>
            .
          </p>
        )}
      </div>
    </AppShell>
  );
}
