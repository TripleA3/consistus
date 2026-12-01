import type { Icon } from "@phosphor-icons/react";
import {
  Compass,
  Ticket,
  UsersThree,
  VideoCamera,
  CalendarBlank,
  Wallet,
  ChartLineUp,
  PaperPlaneTilt,
  Scan,
} from "@phosphor-icons/react/dist/ssr";

export type Role = "fan" | "talent" | "organizer";

export const ROLES: Role[] = ["fan", "talent", "organizer"];

export type NavItem = {
  href: string;
  label: string;
  /** Bottom-tab label, which drops the possessive the top nav can afford. */
  short?: string;
  icon: Icon;
  /** Marks the tab active for any route beneath it, not just an exact match. */
  match?: (pathname: string) => boolean;
};

const discover: NavItem = {
  href: "/",
  label: "Discover",
  icon: Compass,
  match: (p) => p === "/",
};

const community: NavItem = { href: "/community", label: "Community", icon: UsersThree };
const wallet: NavItem = { href: "/wallet", label: "Wallet", icon: Wallet };
const analytics: NavItem = { href: "/analytics", label: "Analytics", icon: ChartLineUp };

/**
 * Tabs per role, exactly as the Shell component defines them. Talent and
 * organizer carry five, and the tab bar shows the first four either side of
 * the Create FAB — Analytics is reachable from the desktop nav only.
 */
export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  fan: [
    discover,
    { href: "/events", label: "Events", icon: CalendarBlank },
    { href: "/tickets", label: "Tickets", icon: Ticket },
    community,
    { href: "/requests", label: "Requests", icon: PaperPlaneTilt },
  ],
  talent: [
    discover,
    { href: "/talent/requests", label: "Requests", icon: VideoCamera },
    community,
    wallet,
    analytics,
  ],
  organizer: [
    discover,
    {
      href: "/events?tab=hosting",
      label: "My events",
      short: "Events",
      icon: CalendarBlank,
      match: (p) => p.startsWith("/events"),
    },
    {
      href: "/tickets?mode=scan",
      label: "Check-in",
      icon: Scan,
      match: (p) => p.startsWith("/tickets"),
    },
    wallet,
    analytics,
  ],
};

/** Only talent and organizer create things, so only they get the FAB. */
export function hasCreateFab(role: Role) {
  return role === "talent" || role === "organizer";
}

/** Where the centre FAB goes: straight to the organizer's own event list. */
export const CREATE_HREF = "/events?tab=hosting";

export function isActive(item: NavItem, pathname: string) {
  if (item.match) return item.match(pathname);
  const href = item.href.split("?")[0];
  return pathname === href || pathname.startsWith(`${href}/`);
}
