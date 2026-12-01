"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import {
  NAV_BY_ROLE,
  CREATE_HREF,
  hasCreateFab,
  isActive,
  type NavItem,
} from "@/lib/roles";
import { useRole } from "@/components/shell/useRole";

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] whitespace-nowrap text-[11px] font-bold ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {/* The pill sits behind the icon, not the label. */}
      <span
        className={`grid h-[30px] w-14 place-items-center rounded-pill transition-colors ${
          active ? "bg-accent" : ""
        }`}
      >
        <Icon size={21} weight={active ? "fill" : "bold"} />
      </span>
      {item.short ?? item.label}
    </Link>
  );
}

export function BottomTabBar() {
  const pathname = usePathname();
  const { role } = useRole();
  const items = NAV_BY_ROLE[role];
  const showFab = hasCreateFab(role);

  // Talent and organizer carry five tabs but the bar fits four plus the FAB,
  // so the fifth (Analytics) lives in the desktop nav alone.
  const left = showFab ? items.slice(0, 2) : items;
  const right = showFab ? items.slice(2, 4) : [];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] flex items-end border-t border-border px-1 pt-1.5 backdrop-blur-[16px] min-[900px]:hidden"
      style={{
        // 92% card so the blur reads through it.
        background: "color-mix(in oklab, var(--card) 92%, transparent)",
        paddingBottom: "calc(6px + env(safe-area-inset-bottom))",
      }}
    >
      {left.map((item) => (
        <Tab key={item.href} item={item} active={isActive(item, pathname)} />
      ))}

      {showFab ? (
        <Link
          href={CREATE_HREF}
          aria-label="Create"
          className="flex flex-1 flex-col items-center gap-0.5 text-[11px] font-bold text-foreground"
        >
          <span className="-mt-[22px] grid size-[52px] place-items-center rounded-[18px] bg-cta text-cta-foreground shadow-md">
            <Plus size={24} weight="bold" />
          </span>
          Create
        </Link>
      ) : null}

      {right.map((item) => (
        <Tab key={item.href} item={item} active={isActive(item, pathname)} />
      ))}
    </nav>
  );
}
