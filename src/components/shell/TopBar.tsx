"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { Bell } from "@phosphor-icons/react/dist/ssr";
import { NAV_BY_ROLE, isActive, type Role } from "@/lib/roles";
import { useRole } from "@/components/shell/useRole";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { BrandLogo } from "@/components/kit/BrandLogo";

/**
 * What the rewards chip reads by default, as the Shell component has it.
 * XP and points aren't on the user record yet; they arrive with Prisma.
 */
const REWARD: Record<Role, { level: number; label: string }> = {
  fan: { level: 12, label: "1,250 pts" },
  talent: { level: 2, label: "Rising star" },
  organizer: { level: 12, label: "1,250 pts" },
};

type TopBarProps = {
  /** Shown on the rewards chip; defaults to the viewer's role. */
  level?: number;
  /** The chip's label, which only appears once the bar has room for it. */
  rewardLabel?: string;
  unreadNotifications?: boolean;
  avatarUrl?: string;
  name?: string;
};

export function TopBar({
  level,
  rewardLabel,
  unreadNotifications = false,
  avatarUrl,
  name,
}: TopBarProps) {
  const pathname = usePathname();
  const { role } = useRole();
  const { user } = useAuth();
  // Screens that know the viewer pass a name; the rest fall back to the
  // signed-in account, so the avatar is never a stranger's initial.
  const shownName = name ?? user?.name ?? "You";
  const shownAvatar = avatarUrl ?? user?.avatarUrl;
  const items = NAV_BY_ROLE[role];
  const reward = REWARD[role];
  const shownLevel = level ?? reward.level;
  const shownLabel = rewardLabel ?? reward.label;

  return (
    <header
      data-header
      className="sticky top-0 z-[var(--z-sticky)] bg-card shadow-xs"
    >
      <div className="mx-auto flex min-h-14 max-w-[var(--page-max)] items-center gap-4 px-3 py-2 min-[600px]:min-h-16 min-[600px]:px-[var(--gutter)] min-[600px]:py-3">
        <Link
          href="/"
          className="flex shrink-0 items-center"
          aria-label="Fannero home"
        >
          <BrandLogo size={32} />
        </Link>

        {/* Desktop pill nav. The bottom tab bar takes over below 900px. */}
        <nav className="ml-2 hidden min-w-0 gap-1 overflow-hidden min-[900px]:flex">
          {items.map((item) => {
            const active = isActive(item, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-pill
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-pill px-3 text-sm transition-colors min-[1080px]:px-4 ${
                  active
                    ? "bg-cta font-bold text-cta-foreground"
                    : "font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon size={14} weight={active ? "fill" : "bold"} />
                {/* Labels drop out before the bar gets crowded. */}
                <span className="hidden min-[1080px]:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* A lime pill carrying the level in an indigo disc. The standing
              label only appears once the bar is wide enough for it. */}
          <Link
            href="/rewards"
            data-pill
            aria-label={`Rewards: ${shownLabel}`}
            className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill bg-cta pl-1.5 pr-1.5 text-sm font-bold text-cta-foreground min-[1180px]:pr-3.5"
          >
            <span className="grid size-7 place-items-center rounded-full bg-indigo-900 text-xs font-extrabold text-lime-400">
              {shownLevel}
            </span>
            <span className="hidden min-[1180px]:inline">{shownLabel}</span>
          </Link>

          {/* On phones the theme toggle lives in Account → Settings → Appearance. */}
          <span className="hidden min-[600px]:inline-flex">
            <ThemeToggle />
          </span>

          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative grid size-10 shrink-0 place-items-center rounded-full bg-muted text-foreground hover:bg-secondary"
          >
            <Bell size={18} weight="bold" />
            {unreadNotifications ? (
              <span
                aria-label="unread"
                className="absolute right-[9px] top-2 size-2 rounded-full bg-destructive ring-2 ring-muted"
              />
            ) : null}
          </Link>

          <Link href="/account" aria-label="Account" className="shrink-0">
            {shownAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar URLs are arbitrary remote hosts
              <img
                src={shownAvatar}
                alt={shownName}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-10 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                {shownName.charAt(0).toUpperCase()}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
