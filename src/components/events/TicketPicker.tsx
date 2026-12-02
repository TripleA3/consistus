"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "@phosphor-icons/react/dist/ssr";
import { checkoutStorageKey } from "@/lib/checkout/CheckoutContext";
import { money } from "@/lib/format";
import type { EventItem } from "@/lib/types";

/** The design caps a single order at ten of any one tier. */
const MAX_PER_TIER = 10;

/**
 * The ticket aside from Fanero-Event.dc.html: a stepper per tier, a
 * running total, and the CTA into checkout. Below 900px the same figures
 * ride a fixed bar above the tab bar, as the design has it.
 *
 * The chosen quantities are written to the checkout's own sessionStorage
 * key, so the first checkout step opens with them already picked rather
 * than making the buyer choose twice.
 */
export function TicketPicker({ event }: { event: EventItem }) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const { total, count } = useMemo(() => {
    let total = 0;
    let count = 0;
    for (const tier of event.ticketTiers) {
      const n = quantities[tier.id] ?? 0;
      total += n * tier.price;
      count += n;
    }
    return { total, count };
  }, [event.ticketTiers, quantities]);

  const lead = event.ticketTiers.length
    ? Math.min(...event.ticketTiers.map((tier) => tier.price))
    : 0;

  function step(tierId: string, delta: number, ceiling: number) {
    setQuantities((all) => {
      const next = Math.max(0, Math.min(ceiling, (all[tierId] ?? 0) + delta));
      return { ...all, [tierId]: next };
    });
  }

  function toCheckout() {
    if (count === 0) return;
    try {
      const raw = sessionStorage.getItem(checkoutStorageKey(event.id));
      const stored = raw ? JSON.parse(raw) : {};
      sessionStorage.setItem(
        checkoutStorageKey(event.id),
        JSON.stringify({ ...stored, quantities }),
      );
    } catch {
      // Private browsing — checkout just starts from an empty basket.
    }
    router.push(`/events/${event.id}/checkout/tickets`);
  }

  return (
    <>
      <aside
        id="tickets"
        className="flex min-w-0 flex-[1_1_320px] scroll-mt-[88px] flex-col gap-4 rounded-3xl bg-card p-6 shadow-sm min-[900px]:sticky min-[900px]:top-[88px]"
      >
        <h2 className="m-0 text-title-md">Tickets</h2>

        {event.ticketTiers.length === 0 ? (
          <p className="m-0 text-sm text-muted-foreground">
            Tickets for this event aren&rsquo;t on sale yet.
          </p>
        ) : (
          event.ticketTiers.map((tier) => {
            const left = Math.max(0, tier.quantityAvailable - tier.quantitySold);
            const soldOut = left === 0;
            const picked = quantities[tier.id] ?? 0;
            const ceiling = Math.min(MAX_PER_TIER, left);
            return (
              <div
                key={tier.id}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                  picked > 0 ? "border-primary bg-accent" : "border-border bg-card"
                } ${soldOut ? "opacity-55" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{tier.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {tier.perks.length > 0 ? tier.perks.join(" · ") : `${left} left`}
                  </div>
                  <div className="mt-1 text-[15px] font-bold">
                    {tier.price === 0 ? "Free" : money(tier.price)}
                  </div>
                </div>

                {soldOut ? (
                  <span className="text-xs font-bold text-destructive">Sold out</span>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Fewer ${tier.name}`}
                      disabled={picked === 0}
                      onClick={() => step(tier.id, -1, ceiling)}
                      className="grid size-8 place-items-center rounded-full border border-input bg-card text-foreground disabled:opacity-40"
                    >
                      <Minus size={14} weight="bold" />
                    </button>
                    <span className="min-w-4 text-center font-bold">{picked}</span>
                    <button
                      type="button"
                      data-burst="1"
                      aria-label={`More ${tier.name}`}
                      disabled={picked >= ceiling}
                      onClick={() => step(tier.id, 1, ceiling)}
                      className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
                    >
                      <Plus size={14} weight="bold" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}

        <div className="flex justify-between pt-1 text-[15px] font-bold">
          <span>Total</span>
          <span>{total === 0 ? "—" : money(total)}</span>
        </div>

        <button
          type="button"
          disabled={count === 0}
          onClick={toCheckout}
          className="flex h-13 items-center justify-center rounded-pill bg-cta text-[15px] font-bold text-cta-foreground disabled:bg-muted disabled:text-muted-foreground"
        >
          {count === 0 ? "Choose tickets" : `Get ${count} ${count > 1 ? "tickets" : "ticket"}`}
        </button>

        <p className="m-0 text-center text-xs text-muted-foreground">
          Seats are held for 10 minutes while you pay.
        </p>
      </aside>

      {/* Phone and tablet get the same figures pinned above the tab bar. */}
      <div
        className="fixed inset-x-0 z-[9] flex items-center gap-3 bg-card px-4 py-2.5 min-[900px]:hidden"
        style={{
          bottom: "calc(60px + env(safe-area-inset-bottom))",
          boxShadow: "0 -2px 8px rgba(37,34,156,.10)",
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted-foreground">
            {count > 0 ? `${count} ${count > 1 ? "tickets" : "ticket"}` : "Tickets from"}
          </div>
          <div className="text-base font-bold">
            {count > 0 ? money(total) : lead === 0 ? "Free" : money(lead)}
          </div>
        </div>
        {count > 0 ? (
          <button
            type="button"
            onClick={toCheckout}
            className="flex h-11 items-center rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground"
          >
            Checkout
          </button>
        ) : (
          <a
            href="#tickets"
            className="flex h-11 items-center rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground"
          >
            Get tickets
          </a>
        )}
      </div>
    </>
  );
}
