import type { ReactNode } from "react";
import { TopBar } from "@/components/shell/TopBar";
import { BottomTabBar } from "@/components/shell/BottomTabBar";

type AppShellProps = {
  children: ReactNode;
  /** Passed through to the top bar's rewards chip, bell and avatar. */
  level?: number;
  rewardLabel?: string;
  unreadNotifications?: boolean;
  avatarUrl?: string;
  name?: string;
  /** Full-bleed content below the page gutter, for the site footer. */
  footer?: ReactNode;
};

/**
 * The shared frame every screen sits in: top bar on all sizes, bottom tab
 * bar below 900px. Navigation and the Create FAB follow the viewer's role.
 *
 * `main` carries the page gutter and, on phones, bottom padding that clears
 * the tab bar and the home indicator (see tokens/mobile.css).
 */
export function AppShell({ children, footer, ...bar }: AppShellProps) {
  return (
    <>
      <TopBar {...bar} />
      {/* 24px top and 96px bottom, as every screen in the design has it —
          the bottom also clears the tab bar, which shows up to 900px. */}
      <main className="mx-auto w-full max-w-[var(--page-max)] flex-1 px-[var(--gutter)] pb-24 pt-6">
        {children}
      </main>
      {footer}
      <BottomTabBar />
    </>
  );
}
