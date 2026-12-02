import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  CalendarBlank,
  Camera,
  Check,
  MapPin,
  Champagne,
  ForkKnife,
  Handshake,
  MusicNotes,
  Presentation,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { AppShell } from "@/components/shell/AppShell";
import { TicketPicker } from "@/components/events/TicketPicker";
import { EventCard } from "@/components/cards/EventCard";
import { fetchEventById, fetchEvents } from "@/lib/api/events";
import { fetchTalentUserById } from "@/lib/api/talents";
import { dateTimeLabel } from "@/lib/format";
import { eventPhoto, eventPhotos, talentPhoto } from "@/lib/images";
import type { EventCategory } from "@/lib/types";

const CATEGORY: Record<EventCategory, { label: string; icon: Icon }> = {
  concerts: { label: "Music", icon: MusicNotes },
  nightlife: { label: "Nightlife", icon: Champagne },
  "tech-and-gaming": { label: "Tech & Gaming", icon: Presentation },
  "food-and-drinks": { label: "Food & Drinks", icon: ForkKnife },
  networking: { label: "Networking", icon: Handshake },
};

export default async function EventDetailsPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const [event, allEvents] = await Promise.all([fetchEventById(id), fetchEvents()]);

  if (!event) {
    notFound();
  }

  const host = await fetchTalentUserById(event.hostTalentId);
  const category = CATEGORY[event.category];
  const CategoryIcon = category.icon;
  const more = allEvents.filter((other) => other.id !== event.id).slice(0, 3);
  const morePhotos = eventPhotos(more);

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <Link
          href="/"
          className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
        >
          <ArrowLeft size={14} weight="bold" />
          Discover
        </Link>

        {/* Hero: the cover full-bleed behind the title, with the stripe
            motif in the corner, as the design draws it. */}
        <div className="relative flex min-h-[clamp(280px,48vw,440px)] flex-col justify-end gap-3 overflow-hidden rounded-[28px] bg-indigo-900 p-[clamp(20px,5vw,40px)] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
          <img
            src={eventPhoto(event.id, event.title)}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4"
            style={{
              background: "linear-gradient(to top,rgba(14,12,48,.92),rgba(14,12,48,0))",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[60px] -top-[60px] size-[260px]"
            style={{
              background:
                "repeating-linear-gradient(45deg,var(--lime-400) 0 14px,transparent 14px 34px)",
              clipPath: "polygon(40% 0,100% 0,100% 60%)",
            }}
          />

          <span className="relative flex h-7 w-fit items-center gap-1.5 rounded-pill bg-cta px-3 text-xs font-bold text-cta-foreground">
            <CategoryIcon size={12} weight="bold" />
            {category.label}
          </span>

          <h1 className="relative m-0 text-display-sm leading-[1.1] tracking-[-0.025em]">
            {event.title}
          </h1>

          <div className="relative flex flex-wrap gap-5 text-sm font-semibold text-indigo-100">
            <span className="flex items-center gap-1.5">
              <CalendarBlank size={14} weight="bold" />
              {dateTimeLabel(event.startsAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={14} weight="bold" />
              {event.venue}, {event.city}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-5">
            <section className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-xs">
              <h2 className="m-0 text-title-md">About this event</h2>
              <p className="m-0 text-[15px] leading-[1.6] text-muted-foreground [text-wrap:pretty]">
                {event.description}
              </p>

              {event.highlights.length > 0 ? (
                <>
                  <h3 className="mb-0 mt-2 text-[15px]">What to expect</h3>
                  <ul className="m-0 grid list-none gap-2.5 p-0 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
                    {event.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-center gap-2.5 text-sm">
                        <span className="grid size-6 flex-none place-items-center rounded-full bg-cta text-cta-foreground">
                          <Check size={12} weight="bold" />
                        </span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>

            {host ? (
              <section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-xs">
                <h2 className="m-0 text-title-md">Line-up</h2>
                <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
                  <Link
                    href={`/talent/${host.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-border p-3 text-foreground hover:bg-accent"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
                    <img
                      src={talentPhoto(host.id, host.name)}
                      alt=""
                      className="size-13 flex-none rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{host.name}</div>
                      <div className="text-xs text-muted-foreground">Headliner</div>
                    </div>
                  </Link>
                </div>
              </section>
            ) : null}

            {/* The design links a photo booth here. That screen isn't built
                yet, so this points at the event's community instead. */}
            <Link
              href="/community"
              className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-3xl bg-cta px-6 py-5 text-indigo-900"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-[180px] rounded-full opacity-[0.12]"
                style={{
                  background:
                    "repeating-linear-gradient(45deg,var(--indigo-900) 0 8px,transparent 8px 22px)",
                }}
              />
              <span className="grid size-14 flex-none place-items-center rounded-[18px] bg-indigo-900 text-lime-400">
                <Camera size={26} weight="bold" />
              </span>
              <div className="min-w-[200px] flex-1">
                <div className="text-[17px] font-extrabold">Going? Tell everyone</div>
                <div className="text-sm text-indigo-800">
                  Say hi in the event community and find who else is coming.
                </div>
              </div>
              <span className="flex h-11 items-center gap-2 rounded-pill bg-indigo-900 px-4 text-sm font-bold text-white">
                Open community
                <ArrowRight size={14} weight="bold" />
              </span>
            </Link>

            <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-card p-6 shadow-xs">
              <span className="grid size-12 place-items-center rounded-[14px] bg-secondary text-secondary-foreground">
                <Buildings size={22} weight="bold" />
              </span>
              <div className="min-w-[160px] flex-1">
                <div className="text-xs font-semibold text-muted-foreground">Organised by</div>
                <div className="text-[15px] font-bold">{event.organizerName}</div>
              </div>
              <Link
                href="/community"
                className="flex h-10 items-center gap-1.5 rounded-pill border border-input px-4 text-[13px] font-bold text-foreground hover:bg-accent"
              >
                <UsersThree size={14} weight="bold" />
                Event community
              </Link>
            </section>
          </div>

          <TicketPicker event={event} />
        </div>

        {more.length > 0 ? (
          <section aria-labelledby="more-events" className="flex flex-col gap-5 pt-4">
            <h2 id="more-events" className="m-0 text-title-md">
              More to look at
            </h2>
            <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
              {more.map((other, index) => (
                <EventCard key={other.id} event={other} photo={morePhotos[index]} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
