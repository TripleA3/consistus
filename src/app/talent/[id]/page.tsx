import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  EnvelopeSimple,
  InstagramLogo,
  Microphone,
  SealCheck,
  Star,
  TiktokLogo,
  UsersThree,
  VideoCamera,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { EventCard } from "@/components/cards/EventCard";
import { fetchTalentUserById } from "@/lib/api/talents";
import { fetchEventsByTalentId } from "@/lib/api/events";
import { compact, money } from "@/lib/format";
import { eventPhotos, talentProfilePhotos } from "@/lib/images";
import type { RequestType, TalentCategory } from "@/lib/types";

const CATEGORY_LABEL: Record<TalentCategory, string> = {
  artist: "Music",
  actor: "Film & TV",
  comedian: "Comedy",
  techie: "Tech",
  athlete: "Sports",
  influencer: "Creator",
};

const SOCIALS: { label: string; icon: Icon }[] = [
  { label: "Instagram", icon: InstagramLogo },
  { label: "X", icon: XLogo },
  { label: "TikTok", icon: TiktokLogo },
  { label: "YouTube", icon: YoutubeLogo },
];

export default async function TalentDetailsPage({ params }: PageProps<"/talent/[id]">) {
  const { id } = await params;
  const talent = await fetchTalentUserById(id);

  if (!talent || !talent.talentProfile) {
    notFound();
  }

  const profile = talent.talentProfile;
  const events = await fetchEventsByTalentId(id);
  const eventPics = eventPhotos(events);
  const { portrait, cover } = talentProfilePhotos(talent.id, talent.name);

  const initials = talent.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  /** What this celebrity can be booked for, and what each costs. */
  const services: {
    type: RequestType;
    label: string;
    note: string;
    price: number;
    icon: Icon;
    lead?: boolean;
  }[] = [
    {
      type: "personalised-video",
      label: "Personalised video",
      note: "A shoutout recorded for you or someone else",
      price: profile.ratePerVideo,
      icon: VideoCamera,
      lead: true,
    },
    {
      type: "special-appearance",
      label: "Special appearance",
      note: "In person at your event",
      price: profile.ratePerAppearance,
      icon: Star,
    },
    {
      type: "guest-speaker",
      label: "Guest speaker",
      note: "Talks, panels and conferences",
      price: profile.ratePerAppearance,
      icon: Microphone,
    },
    {
      type: "event-invitation",
      label: "Event invitation",
      note: "Invite them as a guest of honour",
      price: profile.ratePerAppearance,
      icon: EnvelopeSimple,
    },
  ];

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <Link href="/" className="flex w-fit items-center gap-1.5 text-sm font-bold text-link">
          <ArrowLeft size={14} weight="bold" />
          Discover
        </Link>

        {/* Cover, then the portrait lifted over its lower edge. */}
        <section className="overflow-hidden rounded-3xl bg-card shadow-xs">
          <div className="relative h-[clamp(180px,30vw,280px)] overflow-hidden bg-indigo-900">
            {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
            <img src={cover} alt="" className="size-full object-cover" />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-[60px] -top-[60px] size-[260px]"
              style={{
                background:
                  "repeating-linear-gradient(45deg,var(--lime-400) 0 14px,transparent 14px 34px)",
                clipPath: "polygon(40% 0,100% 0,100% 60%)",
              }}
            />
          </div>

          <div className="flex flex-col gap-4 px-6 pb-6">
            <div className="-mt-12 flex flex-wrap items-end gap-4">
              <span className="relative grid size-30 flex-none place-items-center overflow-hidden rounded-full bg-indigo-700 text-[40px] font-bold text-white ring-4 ring-card">
                {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
                <img src={portrait} alt="" className="absolute inset-0 size-full object-cover" />
                <span className="relative sr-only">{initials}</span>
              </span>

              <div className="min-w-[200px] flex-1 pb-1">
                <h1 className="m-0 flex items-center gap-2 text-headline-md tracking-[-0.025em]">
                  {talent.name}
                  {profile.verified ? (
                    <SealCheck size={26} weight="fill" className="shrink-0 text-primary" />
                  ) : null}
                </h1>
                <p className="m-0 mt-0.5 flex flex-wrap gap-3 text-sm text-muted-foreground">
                  <span>{CATEGORY_LABEL[profile.category]}</span>
                  <span>{compact(profile.followerCount)} fans</span>
                </p>
              </div>

              <div className="flex gap-2">
                <Link
                  href={`/talent/${talent.id}/request/personalised-video`}
                  className="flex h-11 items-center rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground"
                >
                  Request a video
                </Link>
                <Link
                  href="/community"
                  className="flex h-11 items-center gap-1.5 rounded-pill border border-input px-4 text-sm font-bold text-foreground hover:bg-accent"
                >
                  <UsersThree size={14} weight="bold" />
                  Fan club
                </Link>
              </div>
            </div>

            <p className="m-0 max-w-[680px] text-[15px] leading-[1.6] text-muted-foreground [text-wrap:pretty]">
              {profile.bio}
            </p>

            {/* The design links each handle; there's no socials field on the
                profile yet, so these are the platforms, not live links. */}
            <div className="flex gap-2">
              {SOCIALS.map((social) => (
                <span
                  key={social.label}
                  title={social.label}
                  className="grid size-10 place-items-center rounded-full bg-muted text-foreground"
                >
                  <social.icon size={18} weight="bold" />
                </span>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="book" className="flex flex-col gap-3">
          <h2 id="book" className="m-0 text-title-lg">
            Book {talent.name.split(" ")[0]}
          </h2>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            {services.map((service) => (
              <div
                key={service.type}
                className="flex flex-col gap-2.5 rounded-[20px] bg-card p-5 shadow-xs"
              >
                <span className="grid size-11 place-items-center rounded-[14px] bg-secondary text-secondary-foreground">
                  <service.icon size={20} weight="bold" />
                </span>
                <div>
                  <div className="text-[15px] font-bold">{service.label}</div>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">{service.note}</div>
                </div>
                <div className="mt-auto text-[17px] font-bold">
                  {service.price === 0 ? "On request" : `From ${money(service.price)}`}
                </div>
                <Link
                  href={`/talent/${talent.id}/request/${service.type}`}
                  className={`flex h-11 items-center justify-center rounded-pill text-sm font-bold ${
                    service.lead
                      ? "bg-cta text-cta-foreground"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {service.lead ? "Request a video" : "Enquire"}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="talent-events" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="talent-events" className="m-0 text-title-lg">
              Upcoming events
            </h2>
            <Link
              href="/events"
              className="flex shrink-0 items-center gap-1 text-sm font-bold text-link"
            >
              All events
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>

          {events.length === 0 ? (
            <EmptyState
              icon={<CalendarBlank size={26} />}
              title="Nothing on the calendar"
              body={`${talent.name} has no upcoming events right now.`}
            />
          ) : (
            <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))]">
              {events.map((event, index) => (
                <EventCard key={event.id} event={event} photo={eventPics[index]} />
              ))}
            </div>
          )}
        </section>

        {/* The design also shows sample videos, a top-fans board and
            reviews. None of the three has a model behind it yet; they
            arrive with Prisma, alongside Rewards and Community. */}
      </div>
    </AppShell>
  );
}
