import {
  ArrowRight,
  CalendarBlank,
  GraduationCap,
  Sparkle,
  Trophy,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Chip, ChipRow, EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { HeroPanel } from "@/components/home/HeroPanel";
import { LiveTicker } from "@/components/home/LiveTicker";
import { LevelCard } from "@/components/home/LevelCard";
import { HowItWorks } from "@/components/home/HowItWorks";
import { CommunityPosts } from "@/components/home/CommunityPosts";
import { Footer } from "@/components/layout/Footer";
import { CelebrityCard } from "@/components/cards/CelebrityCard";
import { EventCard } from "@/components/cards/EventCard";
import { fetchEvents } from "@/lib/api/events";
import { fetchTalentUsers } from "@/lib/api/talents";
import { eventPhotos, talentPhotos } from "@/lib/images";

/** The filter row beside "Top celebrities", per the design. */
const CELEB_FILTERS = ["All", "Music", "Comedy", "Film & TV", "Sports"];

/**
 * Rendered per request, not baked at build time: the home page lists live
 * catalog data (events and talent), so a static snapshot would go stale the
 * moment a talent creates an event. It also keeps `next build` from needing
 * to read the database at all.
 */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [events, talentUsers] = await Promise.all([fetchEvents(), fetchTalentUsers()]);
  const talents = talentUsers.filter((talent) => talent.talentProfile);

  // Assigned across each list rather than per record, so no two tiles in
  // the same grid fall back to the same photograph.
  const talentPics = talentPhotos(talents);
  const eventPics = eventPhotos(events);

  return (
    <AppShell
      level={12}
      rewardLabel="1,250 pts"
      unreadNotifications
      name="Ada Okafor"
      footer={<Footer />}
    >
      {/* The design's Discover rhythm: 56px between sections, with the
          ticker and level card pulled up tight under the hero. */}
      <div className="flex flex-col gap-[var(--discover-gap)]">
        <HeroPanel name="Ada Okafor" />
        <LiveTicker className="-mt-8" />

        {/* XP, level and streak aren't on the user record yet — the figures
            below are the design's, and move onto the model with Prisma. */}
        <LevelCard
          className="-mt-9"
          level={12}
          title="Superfan"
          xpIntoLevel={340}
          xpForLevel={1000}
          streakDays={6}
        />

        <section aria-labelledby="top-celebrities" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="top-celebrities" className="mb-1 text-headline-sm tracking-[-0.02em]">
                Top celebrities
              </h2>
              <p className="m-0 text-sm text-muted-foreground">
                Request a personal video or book them for your event.
              </p>
            </div>
            <ChipRow label="Filter celebrities by category" className="hidden sm:flex">
              {CELEB_FILTERS.map((label, index) => (
                <Chip key={label} selected={index === 0}>
                  {label}
                </Chip>
              ))}
            </ChipRow>
          </div>

          {talents.length === 0 ? (
            <EmptyState
              icon={<Sparkle size={26} />}
              title="No talent yet"
              body="Celebrities you can book will show up here."
            />
          ) : (
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr))]">
              {talents.map((talent, index) => (
                <CelebrityCard
                  key={talent.id}
                  talent={talent}
                  profile={talent.talentProfile!}
                  photo={talentPics[index]}
                />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="dont-miss" className="flex flex-col gap-5">
        <div className="flex items-baseline gap-4">
          <h2 id="dont-miss" className="text-headline-sm tracking-[-0.02em]">
            Don&rsquo;t miss these events
          </h2>
          <Link
            href="/events"
            className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-link"
          >
            See more
            <ArrowRight size={14} weight="bold" />
          </Link>
        </div>

        {events.length === 0 ? (
          <EmptyState
            icon={<CalendarBlank size={26} />}
            title="No events scheduled"
            body="When something is announced, it lands here first."
          />
        ) : (
          <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr))]">
            {events.map((event, index) => (
              <EventCard key={event.id} event={event} photo={eventPics[index]} />
            ))}
          </div>
        )}
        </section>

        {/* The design's other two listing kinds reach the fan from here. */}
        <section aria-labelledby="more-ways" className="flex flex-col gap-5">
          <h2 id="more-ways" className="text-headline-sm tracking-[-0.02em]">
            More ways to join in
          </h2>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
            <Link
              href="/challenges"
              className="flex items-center gap-4 rounded-3xl bg-card p-5 text-foreground shadow-xs transition-shadow hover:shadow-md"
            >
              <span className="grid size-12 flex-none place-items-center rounded-[16px] bg-cta text-cta-foreground">
                <Trophy size={24} weight="bold" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-title-md">Challenges</span>
                <span className="text-sm text-muted-foreground">
                  Free to enter. Finish the tasks, win cash prizes.
                </span>
              </span>
              <ArrowRight size={16} weight="bold" className="flex-none" />
            </Link>
            <Link
              href="/training/creator-bootcamp"
              className="flex items-center gap-4 rounded-3xl bg-card p-5 text-foreground shadow-xs transition-shadow hover:shadow-md"
            >
              <span className="grid size-12 flex-none place-items-center rounded-[16px] bg-accent text-accent-foreground">
                <GraduationCap size={24} weight="bold" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-title-md">Virtual training</span>
                <span className="text-sm text-muted-foreground">
                  Multi-week programmes with live sessions and a community.
                </span>
              </span>
              <ArrowRight size={16} weight="bold" className="flex-none" />
            </Link>
          </div>
        </section>

        <HowItWorks />
        <CommunityPosts />
      </div>
    </AppShell>
  );
}
