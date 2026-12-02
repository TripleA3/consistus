"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle, SealCheck } from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchTalentUserById } from "@/lib/api/talents";
import { submitRequest } from "@/lib/api/requests";
import { money } from "@/lib/format";
import { talentPhoto } from "@/lib/images";
import type { RequestType, TalentRequest, User } from "@/lib/types";

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";

/** Quick picks for a personalised video, as the design's compose card has. */
const OCCASIONS = ["Birthday", "Pep talk", "Anniversary", "Shout-out", "Other"];

const typeConfig: Record<
  RequestType,
  {
    title: string;
    description: string;
    recipientLabel?: string;
    occasionLabel: string;
    occasionPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    showDueDate: boolean;
    amountEditable: boolean;
    rate: (profile: NonNullable<User["talentProfile"]>) => number;
  }
> = {
  "personalised-video": {
    title: "Request a personalised video",
    description: "A short shoutout, recorded just for you or someone special.",
    recipientLabel: "Who is this for?",
    occasionLabel: "Occasion",
    occasionPlaceholder: "e.g. Birthday, graduation, congratulations",
    messageLabel: "What should they say?",
    messagePlaceholder: "Give as much detail as you can — names, jokes, the vibe you want.",
    showDueDate: false,
    amountEditable: false,
    rate: (profile) => profile.ratePerVideo,
  },
  "guest-speaker": {
    title: "Invite as a guest speaker",
    description: "Bring them in to speak at your event.",
    occasionLabel: "Event name",
    occasionPlaceholder: "e.g. Lagos Founders Summit",
    messageLabel: "Tell them about the event",
    messagePlaceholder: "Audience, topic, format, and anything else that helps them prepare.",
    showDueDate: true,
    amountEditable: true,
    rate: (profile) => profile.ratePerAppearance,
  },
  "special-appearance": {
    title: "Book a special appearance",
    description: "Have them show up in person for your event.",
    occasionLabel: "Occasion",
    occasionPlaceholder: "e.g. Wedding, product launch, private party",
    messageLabel: "Tell them more",
    messagePlaceholder: "Date, venue, expected duration, and what you'd like them to do.",
    showDueDate: true,
    amountEditable: true,
    rate: (profile) => profile.ratePerAppearance,
  },
  "event-invitation": {
    title: "Invite to your event",
    description: "Invite them to attend as a guest of honour.",
    occasionLabel: "Your event",
    occasionPlaceholder: "e.g. Amara's 25th Birthday",
    messageLabel: "Why should they come?",
    messagePlaceholder: "Tell them about the event and why you'd love to have them there.",
    showDueDate: true,
    amountEditable: true,
    rate: (profile) => profile.ratePerAppearance,
  },
};

function isRequestType(value: string): value is RequestType {
  return value in typeConfig;
}

export default function RequestPage({
  params,
}: {
  params: Promise<{ id: string; type: string }>;
}) {
  return (
    <RequireAuth>
      <RequestPageInner paramsPromise={params} />
    </RequireAuth>
  );
}

function RequestPageInner({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string; type: string }>;
}) {
  const { id, type: rawType } = use(paramsPromise);
  if (!isRequestType(rawType)) {
    notFound();
  }
  const type: RequestType = rawType;

  const { user } = useAuth();
  const [talent, setTalent] = useState<User | null | undefined>(undefined);
  const [submitted, setSubmitted] = useState<TalentRequest | null>(null);
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchTalentUserById(id).then((result) => {
      if (!cancelled) setTalent(result ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (talent === undefined) {
    return (
      <AppShell>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  if (talent === null || !talent.talentProfile) {
    notFound();
  }

  const config = typeConfig[type];
  const profile = talent.talentProfile;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const data = new FormData(event.currentTarget);
    const message = String(data.get("message") ?? "").trim();
    const occasion = String(data.get("occasion") ?? "").trim();
    const recipientName = String(data.get("recipientName") ?? "").trim();
    const dueBy = String(data.get("dueBy") ?? "").trim();
    const amountRaw = data.get("amount");
    const amount = config.amountEditable ? Number(amountRaw) : config.rate(profile);

    if (!message || !occasion) {
      setError("Fill in the required fields.");
      return;
    }
    if (config.recipientLabel && !recipientName) {
      setError("Fill in the required fields.");
      return;
    }
    if (!amount || amount <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    setError(null);
    setSubmitting(true);
    const result = await submitRequest({
      type,
      fanId: user.id,
      talentId: talent!.id,
      message,
      occasion,
      recipientName: recipientName || undefined,
      amount,
      currency: "NGN",
      dueBy: dueBy || undefined,
    });
    setSubmitting(false);
    setSubmitted(result);
  }

  if (submitted) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg flex-col items-center gap-6 py-12 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-cta text-cta-foreground">
            <CheckCircle size={32} weight="bold" />
          </span>
          <div>
            <h1 className="text-headline-md tracking-[-0.025em]">Request sent</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {talent!.name} has been notified. You&rsquo;re only charged if they accept.
            </p>
          </div>

          <dl className="w-full rounded-3xl bg-card p-6 text-left shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-dashed border-border pb-3">
              <span className="text-sm font-bold">{config.title}</span>
              <span className="flex h-6 items-center rounded bg-muted px-2 text-[11px] font-bold text-muted-foreground">
                Awaiting response
              </span>
            </div>
            <div className="flex justify-between pt-3 text-sm">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-bold">{money(submitted.amount)}</dd>
            </div>
            <div className="flex justify-between gap-3 pt-2 text-sm">
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="truncate font-mono text-xs">{submitted.id}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/requests"
              className="flex h-12 items-center rounded-pill bg-cta px-6 text-[15px] font-bold text-cta-foreground"
            >
              Track your requests
            </Link>
            <Link
              href={`/talent/${talent!.id}`}
              className="flex h-12 items-center rounded-pill border border-input px-5 text-sm font-bold text-foreground"
            >
              Back to profile
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <div>
          <h1 className="text-headline-md tracking-[-0.025em]">{config.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{config.description}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
            <img
              src={talentPhoto(talent!.id, talent!.name)}
              alt=""
              className="size-12 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-base font-bold">
                <span className="truncate">{talent!.name}</span>
                {profile.verified ? (
                  <SealCheck size={16} weight="fill" className="shrink-0 text-primary" />
                ) : null}
              </div>
              <div className="text-[13px] text-muted-foreground">
                Usually replies in 2 days · {money(config.rate(profile))}
              </div>
            </div>
          </div>

          {type === "personalised-video" ? (
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((option) => {
                const on = occasion === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setOccasion(option)}
                    className={`h-10 rounded-pill border px-4 text-sm font-semibold ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-foreground"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          ) : null}

          {config.recipientLabel ? (
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              {config.recipientLabel}
              <input name="recipientName" placeholder="Name, e.g. Kemi" required className={FIELD} />
            </label>
          ) : null}

          {type === "personalised-video" && occasion !== "Other" ? (
            <input type="hidden" name="occasion" value={occasion} />
          ) : (
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              {config.occasionLabel}
              <input
                name="occasion"
                placeholder={config.occasionPlaceholder}
                required
                className={FIELD}
              />
            </label>
          )}

          {config.showDueDate ? (
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              Date needed
              <input name="dueBy" type="date" required className={FIELD} />
            </label>
          ) : null}

          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            {config.messageLabel}
            <textarea
              name="message"
              rows={4}
              placeholder={config.messagePlaceholder}
              required
              className="resize-y rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] text-foreground outline-none focus-visible:border-primary"
            />
          </label>

          {config.amountEditable ? (
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
              Your offer
              <input
                name="amount"
                type="number"
                min={1}
                defaultValue={config.rate(profile)}
                className={FIELD}
              />
              <span className="font-normal text-muted-foreground">
                {talent!.name}&rsquo;s usual rate is {money(config.rate(profile))}.
              </span>
            </label>
          ) : null}

          {error ? <p className="m-0 text-sm text-destructive">{error}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-13 items-center justify-center rounded-pill bg-cta text-[15px] font-bold text-cta-foreground disabled:opacity-60"
          >
            {submitting
              ? "Sending…"
              : config.amountEditable
                ? "Send request"
                : `Send request · ${money(config.rate(profile))}`}
          </button>

          <p className="m-0 text-center text-xs text-muted-foreground">
            You&rsquo;re only charged if {talent!.name.split(" ")[0]} accepts.
          </p>
        </form>
      </div>
    </AppShell>
  );
}
