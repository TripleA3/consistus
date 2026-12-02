"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bank,
  CalendarPlus,
  Check,
  Copy,
  CreditCard,
  LockSimple,
  Minus,
  Plus,
  Ticket,
  UsersThree,
  Warning,
} from "@phosphor-icons/react/dist/ssr";
import { useCheckout } from "@/lib/checkout/CheckoutContext";
import { paymentProvider } from "@/lib/payments/FakePaymentProvider";
import { availableQuantity } from "@/lib/pricing";
import { money } from "@/lib/format";
import type { PaymentMethodType } from "@/lib/types";

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";
const MONO = `${FIELD} font-mono`;
const LABEL = "flex flex-col gap-1.5 text-[13px] font-semibold";

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "Africa/Lagos" });
const DAY = new Intl.DateTimeFormat("en-GB", { day: "2-digit", timeZone: "Africa/Lagos" });
const WHEN = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Lagos",
});

/**
 * ICU data differs between Node and the browser, so the separators are
 * composed here rather than trusted. Date parts are spaced; the clock
 * keeps its colon.
 */
function whenLabel(iso: string) {
  const parts = WHEN.formatToParts(new Date(iso));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const date = [value("weekday"), value("day"), value("month")].filter(Boolean).join(" ");
  const time = `${value("hour")}:${value("minute")}`;
  return `${date} · ${time}`;
}

type Status = "form" | "processing" | "success" | "failed";

/**
 * Checkout, as one screen — details, payment and the order summary
 * together, the way Fanero-Checkout.dc.html has it. The six steps this
 * replaces all redirect here.
 */
export default function CheckoutPage() {
  const {
    event,
    quantities,
    setQuantity,
    lines,
    totals,
    buyer,
    setBuyer,
    paymentMethod,
    setPaymentMethod,
    recordOrder,
  } = useCheckout();

  const [status, setStatus] = useState<Status>("form");
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const method: PaymentMethodType = paymentMethod ?? "card";
  const bank = method === "bank-transfer";
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const starts = new Date(event.startsAt);

  async function pay() {
    if (count === 0) {
      setProblem("Add at least one ticket.");
      return;
    }
    if (!buyer.name.trim() || !buyer.email.trim()) {
      setProblem("We need a name and an email to send the tickets to.");
      return;
    }
    setProblem(null);
    setStatus("processing");

    try {
      const intent = await paymentProvider.createIntent({
        amount: totals.total,
        currency: event.ticketTiers[0]?.currency ?? "NGN",
        method,
        reference: `${event.id}-${buyer.email}`,
      });
      const result = bank
        ? { status: "succeeded" as const }
        : await paymentProvider.confirmCardPayment(intent.id);

      if (result.status !== "succeeded") {
        setStatus("failed");
        return;
      }
      await recordOrder(method);
      setStatus("success");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-wrap-reverse items-end gap-5">
      <section className="flex min-w-0 flex-[1_1_420px] flex-col gap-6 rounded-3xl bg-card p-6 shadow-sm">
        {status === "form" ? (
          <>
            <h1 className="m-0 text-headline-md tracking-[-0.025em]">Checkout</h1>

            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-title-md">Your details</h2>
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
                <label className={LABEL}>
                  Full name
                  <input
                    value={buyer.name}
                    autoComplete="name"
                    onChange={(e) => setBuyer({ ...buyer, name: e.target.value })}
                    className={FIELD}
                  />
                </label>
                <label className={LABEL}>
                  Email for tickets
                  <input
                    type="email"
                    value={buyer.email}
                    autoComplete="email"
                    onChange={(e) => setBuyer({ ...buyer, email: e.target.value })}
                    className={FIELD}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-title-md">Pay with</h2>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["card", "Card", CreditCard],
                    ["bank-transfer", "Bank transfer", Bank],
                  ] as const
                ).map(([id, label, Glyph]) => {
                  const on = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPaymentMethod(id)}
                      className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-sm font-bold text-foreground ${
                        on ? "border-primary bg-accent" : "border-border bg-card"
                      }`}
                    >
                      <Glyph size={20} weight="bold" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {bank ? (
                <div className="flex flex-col gap-3 rounded-[18px] bg-accent p-5">
                  <p className="m-0 text-sm text-muted-foreground">
                    Transfer exactly <strong className="text-foreground">{money(totals.total)}</strong>{" "}
                    to this account. It&rsquo;s reserved for you for 30 minutes.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[13px] text-muted-foreground">
                        Zenith Bank · Fannero Payments
                      </div>
                      <div className="font-mono text-[22px] font-semibold tracking-[0.04em]">
                        2345 6789 01
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText("2345678901");
                        setCopied(true);
                      }}
                      className="flex h-10 items-center gap-1.5 rounded-pill bg-card px-4 text-[13px] font-bold text-foreground"
                    >
                      <Copy size={14} weight="bold" />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
                  <label className={`${LABEL} col-span-full`}>
                    Card number
                    <input
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="1234 5678 9012 3456"
                      className={MONO}
                    />
                  </label>
                  <label className={LABEL}>
                    Expiry
                    <input autoComplete="cc-exp" placeholder="MM / YY" className={MONO} />
                  </label>
                  <label className={LABEL}>
                    CVC
                    <input autoComplete="cc-csc" placeholder="123" className={MONO} />
                  </label>
                  <label className={LABEL}>
                    Postcode
                    <input autoComplete="postal-code" placeholder="101241" className={MONO} />
                  </label>
                </div>
              )}
            </div>

            {problem ? <p className="m-0 text-sm text-destructive">{problem}</p> : null}

            <button
              type="button"
              onClick={pay}
              className="h-14 rounded-pill bg-cta text-base font-bold text-cta-foreground hover:bg-lime-300 active:scale-[0.97]"
            >
              {bank ? "I've sent the money" : `Pay ${money(totals.total)}`}
            </button>
            <p className="m-0 -mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <LockSimple size={12} weight="bold" />
              Payments are encrypted. Tickets are sent to your email.
            </p>
          </>
        ) : null}

        {status === "processing" ? (
          <div
            role="status"
            className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center"
          >
            <span className="size-14 animate-spin rounded-full border-[5px] border-secondary border-t-primary" />
            <h2 className="m-0 text-headline-sm">
              {bank ? "Waiting for your transfer" : "Processing payment"}
            </h2>
            <p className="m-0 max-w-[340px] text-sm text-muted-foreground">
              {bank
                ? "Bank transfers can take up to a minute to arrive. You can leave this page; we'll email you."
                : "This only takes a few seconds. Please don't close this page."}
            </p>
          </div>
        ) : null}

        {status === "success" ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-cta text-cta-foreground">
              <Check size={30} weight="bold" />
            </span>
            <h2 className="m-0 text-headline-md tracking-[-0.025em]">You&rsquo;re going</h2>
            <p className="m-0 max-w-[360px] text-[15px] text-muted-foreground">
              Payment received. Your {count === 1 ? "ticket is" : `${count} tickets are`} in your
              email and in your Fannero tickets.
            </p>

            <Link
              href="/community"
              className="flex max-w-[420px] items-center gap-2.5 rounded-2xl bg-accent px-4 py-3 text-left text-sm text-foreground"
            >
              <UsersThree size={22} weight="fill" className="shrink-0 text-primary" />
              <span className="flex-1">
                You&rsquo;ve joined the <strong>{event.title}</strong> community. Schedule, venue
                info and updates are pinned there.
              </span>
              <ArrowRight size={14} weight="bold" className="shrink-0" />
            </Link>

            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/tickets"
                className="flex h-12 items-center gap-2 rounded-pill bg-primary px-6 text-sm font-bold text-primary-foreground"
              >
                <Ticket size={16} weight="bold" />
                View tickets
              </Link>
              <Link
                href={`/events/${event.id}/checkout/receipt`}
                className="flex h-12 items-center gap-2 rounded-pill border border-input px-6 text-sm font-bold text-foreground"
              >
                <CalendarPlus size={16} weight="bold" />
                See your receipt
              </Link>
            </div>
          </div>
        ) : null}

        {status === "failed" ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-danger-soft text-destructive">
              <Warning size={30} weight="bold" />
            </span>
            <h2 className="m-0 text-headline-md tracking-[-0.025em]">Payment not received</h2>
            <p className="m-0 max-w-[380px] text-[15px] text-muted-foreground">
              {bank
                ? "We couldn't find your transfer yet."
                : "Your bank declined the payment."}{" "}
              You haven&rsquo;t been charged. Your seats are held for 10 more minutes.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setStatus("form")}
                className="h-12 rounded-pill bg-cta px-7 text-sm font-bold text-cta-foreground"
              >
                Try again
              </button>
              <Link
                href="/account?tab=help"
                className="flex h-12 items-center px-5 text-sm font-bold text-foreground"
              >
                Contact support
              </Link>
            </div>
          </div>
        ) : null}
      </section>

      <aside className="max-w-full flex-[1_1_320px] overflow-hidden rounded-3xl bg-card shadow-sm min-[900px]:sticky min-[900px]:top-[88px]">
        <div className="relative h-[140px] overflow-hidden bg-indigo-500">
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-[60px] -right-10 size-[220px]"
            style={{
              background:
                "repeating-linear-gradient(45deg,var(--lime-400) 0 12px,transparent 12px 30px,var(--indigo-300) 30px 42px,transparent 42px 60px)",
            }}
          />
          <span className="absolute left-4 top-4 w-13 rounded-xl bg-cta py-1.5 text-center font-extrabold leading-[1.1] text-cta-foreground">
            <span className="block text-[11px] uppercase">{MONTH.format(starts)}</span>
            <span className="text-xl">{DAY.format(starts)}</span>
          </span>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 className="m-0 mb-1 text-title-lg">{event.title}</h2>
            <p className="m-0 text-[13px] text-muted-foreground">
              {whenLabel(event.startsAt)} · {event.venue}
            </p>
          </div>

          {event.ticketTiers.map((tier) => {
            const picked = quantities[tier.id] ?? 0;
            const ceiling = availableQuantity(tier);
            const locked = status !== "form";
            return (
              <div key={tier.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{tier.name}</div>
                  <div className="text-[13px] text-muted-foreground">
                    {tier.price === 0 ? "Free" : money(tier.price)}
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-pill bg-muted p-1">
                  <button
                    type="button"
                    aria-label={`Remove one ${tier.name}`}
                    disabled={locked || picked === 0}
                    onClick={() => setQuantity(tier.id, picked - 1)}
                    className="grid size-8 place-items-center rounded-full bg-card text-foreground disabled:opacity-40"
                  >
                    <Minus size={14} weight="bold" />
                  </button>
                  <span className="min-w-6 text-center text-sm font-bold">{picked}</span>
                  <button
                    type="button"
                    aria-label={`Add one ${tier.name}`}
                    disabled={locked || picked >= ceiling}
                    onClick={() => setQuantity(tier.id, picked + 1)}
                    className="grid size-8 place-items-center rounded-full bg-cta text-cta-foreground disabled:opacity-40"
                  >
                    <Plus size={14} weight="bold" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{money(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Service fee</span>
              <span>{money(totals.fees)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold">
              <span>Total</span>
              <span>{money(totals.total)}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
