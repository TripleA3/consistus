import Link from "next/link";
import { MapPin } from "@phosphor-icons/react/dist/ssr";
import { CoverPlaceholder } from "@/components/kit";
import { money } from "@/lib/format";
import { eventPhoto } from "@/lib/images";
import type { EventItem } from "@/lib/types";

// en-US, not en-GB: the design's chip is three letters, and en-GB spells
// September "Sept", which breaks the chip's two-line rhythm.
const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "Africa/Lagos",
});
const DAY = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  timeZone: "Africa/Lagos",
});

/** Below this many unsold seats the design calls the event out as scarce. */
const SCARCE = 20;

/**
 * The event tile from the design: a 16:10 cover carrying a stacked date
 * chip and, when stock is low, a lime "N left" badge, with the title,
 * venue and lead price sitting on the page rather than on a card.
 *
 * Pass `photo` from eventPhotos() when rendering a list, so neighbours
 * don't land on the same fallback photograph.
 */
export function EventCard({ event, photo }: { event: EventItem; photo?: string }) {
  const starts = new Date(event.startsAt);
  const from = event.ticketTiers.length
    ? Math.min(...event.ticketTiers.map((tier) => tier.price))
    : null;

  const left = event.ticketTiers.reduce(
    (total, tier) => total + Math.max(0, tier.quantityAvailable - tier.quantitySold),
    0,
  );
  const soldOut = event.ticketTiers.length > 0 && left === 0;
  const scarce = left > 0 && left < SCARCE;

  return (
    <Link href={`/events/${event.id}`} className="flex flex-col gap-3 text-foreground">
      <div className="relative overflow-hidden rounded-[20px]">
        <CoverPlaceholder
          src={photo ?? eventPhoto(event.id, event.title)}
          alt=""
          seed={event.id}
          className="aspect-[16/10]"
        />

        <span className="pointer-events-none absolute left-3 top-3 flex flex-col items-center rounded-xl bg-card px-2.5 py-1.5 leading-[1.1] shadow-xs">
          <span className="text-[11px] font-bold uppercase text-link">
            {MONTH.format(starts)}
          </span>
          <span className="text-lg font-extrabold">{DAY.format(starts)}</span>
        </span>

        {soldOut || scarce ? (
          <span
            className={`pointer-events-none absolute right-3 top-3 flex h-[26px] items-center rounded-pill px-2.5 text-[11px] font-bold ${
              soldOut ? "bg-destructive text-white" : "bg-cta text-cta-foreground"
            }`}
          >
            {soldOut ? "Sold out" : `${left} left`}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1 px-0.5">
        <span className="text-base font-bold">{event.title}</span>
        <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <MapPin size={14} weight="bold" className="shrink-0" />
          <span className="truncate">
            {event.venue}, {event.city}
          </span>
        </span>
        {from === null ? null : (
          <span className="mt-0.5 text-sm font-bold">
            {from === 0 ? "Free" : `From ${money(from)}`}
          </span>
        )}
      </div>
    </Link>
  );
}
