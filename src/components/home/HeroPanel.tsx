"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import {
  CalendarBlank,
  MagnifyingGlass,
  MusicNote,
  Play,
  Smiley,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Button } from "@/components/kit";
import { useAuth } from "@/lib/auth/AuthContext";

const QUICK: { label: string; icon: PhosphorIcon; href: string }[] = [
  { label: "Concerts", icon: MusicNote, href: "/events?category=concerts" },
  { label: "Comedy", icon: Smiley, href: "/events?category=nightlife" },
  { label: "Video shoutouts", icon: VideoCamera, href: "/" },
  { label: "This weekend", icon: CalendarBlank, href: "/events" },
];

/**
 * The indigo hero from the design: greeting, headline with its one serif
 * accent, a search pill carrying the lime Search button, quick filters,
 * and the photo panel with its delivery card. The panel is hidden below
 * lg, where the design stacks to the copy alone.
 */
/** `name` is optional: with none, the greeting follows the signed-in user. */
export function HeroPanel({ name }: { name?: string }) {
  const { user } = useAuth();
  const greeting = name ?? user?.name ?? "there";
  const router = useRouter();

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get("q");
    router.push(q ? `/events?q=${encodeURIComponent(String(q))}` : "/events");
  }

  return (
    <section
      data-no-reveal
      className="relative grid items-center overflow-hidden rounded-[28px] bg-surface-brand text-on-brand [grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))]"
    >
      <div className="relative z-10 flex flex-col gap-6 p-[clamp(24px,5vw,56px)]">
        <p className="flex items-center gap-3 text-label-lg">
          <span className="h-0.5 w-7 rounded-pill bg-cta" />
          Good evening, {greeting.split(" ")[0]}
        </p>

        <h1 className="text-display-sm leading-[1.08] tracking-[-0.03em] [text-wrap:balance]">
          Get closer to
          <br />
          the stars you <span className="font-accent font-normal italic">love.</span>
        </h1>

        <form
          onSubmit={onSearch}
          className="flex h-14 w-full max-w-[480px] items-center gap-2.5 rounded-pill bg-card pl-5 pr-2"
        >
          <MagnifyingGlass size={18} weight="bold" className="shrink-0 text-muted-foreground" />
          <input
            name="q"
            aria-label="Search celebrities or events"
            placeholder="Search celebrities or events"
            className="min-w-0 flex-1 bg-transparent text-control text-foreground outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" className="h-10 shrink-0 px-5">
            Search
          </Button>
        </form>

        <div data-chip-row className="flex flex-wrap gap-2">
          {QUICK.map((item) => (
            <a
              key={item.label}
              href={item.href}
              data-pill
              className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-pill border border-indigo-700 px-3.5 text-[13px] font-semibold text-indigo-100 hover:bg-indigo-800 hover:text-white"
            >
              <item.icon size={15} weight="bold" />
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Photo panel: stripes behind, the photo in its own frame, the
          delivery card floating over the corner. */}
      <div className="relative hidden min-h-[320px] self-stretch min-[820px]:block">
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-[70%]"
          style={{
            background:
              "repeating-linear-gradient(-45deg,var(--lime-400) 0 18px,transparent 18px 44px,var(--indigo-500) 44px 58px,transparent 58px 84px)",
            clipPath: "polygon(35% 0,100% 0,100% 100%,0 100%)",
          }}
        />

        <div className="absolute bottom-0 left-[12%] right-[12%] top-8 overflow-hidden rounded-t-3xl bg-indigo-700">
          {/* eslint-disable-next-line @next/next/no-img-element -- static design asset */}
          <img
            src="/images/hero.png"
            alt=""
            className="size-full object-cover object-top"
          />
        </div>

        <div
          data-float="1"
          className="pointer-events-none absolute bottom-7 left-[4%] z-10 flex items-center gap-2.5 rounded-2xl bg-card py-2.5 pl-2.5 pr-3.5 text-card-foreground shadow-md"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cta text-cta-foreground">
            <Play size={16} weight="fill" />
          </span>
          <span className="min-w-0 leading-[1.25]">
            <span className="block whitespace-nowrap text-[13px] font-bold">
              Your video from Nia Kalu
            </span>
            <span className="block text-xs text-muted-foreground">Delivered in 2 days</span>
          </span>
        </div>
      </div>

    </section>
  );
}
