import Link from "next/link";
import {
  InstagramLogo,
  Star,
  TiktokLogo,
  WhatsappLogo,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Discover",
    links: [
      { label: "Events", href: "/events" },
      { label: "Celebrities", href: "/" },
      { label: "Communities", href: "/community" },
      { label: "Rewards", href: "/rewards" },
    ],
  },
  {
    title: "For talent",
    links: [
      { label: "Join as talent", href: "/talent/onboarding" },
      { label: "Creator tiers", href: "/rewards" },
      { label: "Payouts", href: "/wallet" },
    ],
  },
  {
    title: "For organisers",
    links: [
      { label: "Create an event", href: "/talent/events/new" },
      { label: "Book a talent", href: "/" },
      { label: "Analytics", href: "/analytics" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help center", href: "/help" },
      { label: "Safety", href: "/help" },
      { label: "Terms", href: "/help" },
      { label: "Privacy", href: "/help" },
    ],
  },
];

const SOCIALS: { label: string; icon: Icon }[] = [
  { label: "Instagram", icon: InstagramLogo },
  { label: "X", icon: XLogo },
  { label: "TikTok", icon: TiktokLogo },
  { label: "YouTube", icon: YoutubeLogo },
  { label: "WhatsApp", icon: WhatsappLogo },
];

/** The indigo site footer, with the brand's stripe motif in the corner. */
export function Footer() {
  return (
    <footer className="relative mt-6 overflow-hidden bg-indigo-900 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 size-[320px] opacity-90"
        style={{
          background:
            "repeating-linear-gradient(45deg,var(--lime-400) 0 14px,transparent 14px 34px,var(--indigo-700) 34px 48px,transparent 48px 68px)",
          clipPath: "polygon(40% 0,100% 0,100% 60%)",
        }}
      />

      <div className="relative mx-auto flex max-w-[var(--page-max)] flex-col gap-10 px-[var(--gutter)] pb-24 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="flex max-w-[380px] flex-col gap-3.5">
            <Link
              href="/"
              className="flex items-center gap-2 text-[22px] font-extrabold tracking-[-0.03em] text-white"
            >
              <span className="grid size-9 place-items-center rounded-[10px] bg-cta text-cta-foreground">
                <Star size={18} weight="bold" />
              </span>
              Fannero
            </Link>
            <p className="m-0 text-[15px] leading-[1.55] text-indigo-200">
              Tickets, personal videos and fan communities with the people you love.
            </p>
          </div>

          <form className="flex min-w-[min(100%,280px)] flex-[0_1_420px] flex-col gap-2.5">
            <span className="text-sm font-bold">Get first dibs on ticket drops</span>
            <div className="flex gap-2 rounded-pill bg-indigo-800 p-1.5">
              <input
                type="email"
                name="email"
                aria-label="Email address"
                placeholder="you@email.com"
                className="h-10 min-w-0 flex-1 bg-transparent px-3.5 text-[15px] text-white outline-none placeholder:text-indigo-200"
              />
              <button
                type="submit"
                className="h-10 shrink-0 rounded-pill bg-cta px-[18px] text-sm font-bold text-cta-foreground hover:bg-lime-300"
              >
                Subscribe
              </button>
            </div>
          </form>
        </div>

        <div className="grid gap-7 border-t border-indigo-700 pt-8 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <span className="text-[13px] font-bold text-lime-400">{column.title}</span>
              {column.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-sm text-indigo-100 hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-indigo-700 pt-6">
          <span className="text-[13px] text-indigo-200">
            © {new Date().getFullYear()} Fannero. All rights reserved.
          </span>
          <div className="flex gap-2">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                href="#"
                aria-label={social.label}
                className="grid size-10 place-items-center rounded-full bg-indigo-800 text-white hover:bg-cta hover:text-cta-foreground"
              >
                <social.icon size={18} weight="bold" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
