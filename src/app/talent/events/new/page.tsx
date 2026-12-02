"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  Plus,
  Ticket,
  Trash,
  UploadSimple,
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

const STEPS = ["Details", "Tickets", "Review & publish"];

type TierDraft = { name: string; price: string; quantity: string };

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

  function detailsProblem() {
    if (!draft.title.trim()) return "Give your event a name.";
    if (!draft.startsAt || !draft.endsAt) return "Set when it starts and ends.";
    if (new Date(draft.endsAt) <= new Date(draft.startsAt))
      return "It has to end after it starts.";
    if (!draft.online && (!draft.venue.trim() || !draft.city.trim()))
      return "Say where it is.";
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
    const problem = step === 0 ? detailsProblem() : step === 1 ? ticketsProblem() : null;
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((n) => n + 1);
  }

  async function publish() {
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

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg tracking-[-0.025em]">Create an event</h1>
          <p className="m-0 text-sm text-muted-foreground">
            Three quick steps. Nothing is published until the last one.
          </p>
        </div>

        <ol className="grid list-none grid-cols-3 gap-2 p-0">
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
                Event name
                <input
                  value={draft.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="e.g. Afro Night Live"
                  className={FIELD}
                />
              </label>

              <label className={LABEL}>
                Category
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
              </label>

              <div className={LABEL}>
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
                Starts
                <input
                  type="datetime-local"
                  value={draft.startsAt}
                  onChange={(event) => set("startsAt", event.target.value)}
                  className={FIELD}
                />
              </label>

              <label className={LABEL}>
                Ends
                <input
                  type="datetime-local"
                  value={draft.endsAt}
                  onChange={(event) => set("endsAt", event.target.value)}
                  className={FIELD}
                />
              </label>

              {draft.online ? null : (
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
                  placeholder="What's the night about? Who's on? What should people expect?"
                  className="resize-y rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] text-foreground outline-none focus-visible:border-primary"
                />
              </label>
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className={CARD}>
            <div>
              <h2 className="m-0 text-title-lg">Tickets</h2>
              <p className="m-0 text-[13px] text-muted-foreground">
                Set a price of 0 for a free tier.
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
              Add a ticket type
            </button>
          </section>
        ) : null}

        {step === 2 ? (
          <section className={CARD}>
            <h2 className="m-0 text-title-lg">Review &amp; publish</h2>

            <dl className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
              {[
                ["Name", draft.title],
                ["Category", CATEGORIES.find((c) => c.value === draft.category)?.label ?? ""],
                [
                  "Where",
                  draft.online ? "Online" : `${draft.venue}, ${draft.city}`,
                ],
                [
                  "When",
                  draft.startsAt ? new Date(draft.startsAt).toLocaleString("en-GB") : "",
                ],
                ["Capacity", `${capacity.toLocaleString("en-US")} tickets`],
                ["From", Number.isFinite(lead) ? (lead === 0 ? "Free" : money(lead)) : "—"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-muted px-4 py-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-bold">{value || "—"}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-2">
              {tiers.map((tier, index) => (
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
              {submitting ? "Publishing…" : "Publish event"}
            </button>
          )}
        </div>

        {/* The design also offers Virtual training and Challenge kinds, and
            a Community step between tickets and review. Both need models
            the data layer doesn't carry yet. */}
      </div>
    </AppShell>
  );
}
