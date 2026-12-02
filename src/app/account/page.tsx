"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CaretRight,
  ChatCircle,
  DeviceMobile,
  InstagramLogo,
  Laptop,
  MagnifyingGlass,
  Moon,
  Prohibit,
  RocketLaunch,
  ShieldCheck,
  SignOut,
  Star,
  Sun,
  Ticket,
  TiktokLogo,
  VideoCamera,
  Wallet,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { SecurityChangeFlow, type SecurityField } from "@/components/account/SecurityChangeFlow";
import { useTheme, type Theme } from "@/components/theme/useTheme";
import { useAuth } from "@/lib/auth/AuthContext";

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "settings", label: "Settings" },
  { id: "help", label: "Help center" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const SOCIALS: { label: string; icon: Icon }[] = [
  { label: "Instagram", icon: InstagramLogo },
  { label: "X", icon: XLogo },
  { label: "TikTok", icon: TiktokLogo },
  { label: "YouTube", icon: YoutubeLogo },
];

const THEMES: { id: Theme; label: string; icon: Icon }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: DeviceMobile },
];

const PREFS = [
  { id: "requests", label: "Request updates", sub: "Accepted, declined and delivered", on: true },
  { id: "events", label: "Event reminders", sub: "A day and an hour before", on: true },
  { id: "creators", label: "New from creators you follow", sub: "Posts, events and lives", on: true },
  { id: "marketing", label: "Marketing emails", sub: "Offers and product news", on: false },
  { id: "payments", label: "Payments", sub: "Receipts and payouts", on: true },
];

const HELP: { label: string; sub: string; icon: Icon }[] = [
  { label: "Getting started", sub: "Set up your account and profile", icon: RocketLaunch },
  { label: "Video requests", sub: "Sending, receiving and refunds", icon: VideoCamera },
  { label: "Events & tickets", sub: "Buying, transfers and entry", icon: Ticket },
  { label: "Payments & wallet", sub: "Checkout, payouts and fees", icon: Wallet },
  { label: "Safety & privacy", sub: "Blocking, reporting and data", icon: ShieldCheck },
];

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";

const CARD = "flex flex-col rounded-3xl bg-card p-6 shadow-sm";

export default function AccountPage() {
  return (
    <RequireAuth>
      <Suspense fallback={null}>
        <AccountView />
      </Suspense>
    </RequireAuth>
  );
}

function AccountView() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const fromUrl = params.get("tab");
  const [tab, setTab] = useState<Tab>(
    TABS.some((t) => t.id === fromUrl) ? (fromUrl as Tab) : "profile",
  );

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <h1 className="text-headline-lg tracking-[-0.025em]">Account</h1>

        <div
          role="tablist"
          aria-label="Account sections"
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {TABS.map((item) => {
            const on = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={on}
                type="button"
                onClick={() => setTab(item.id)}
                className={`-mb-px h-11 shrink-0 border-b-[3px] px-4 text-sm font-bold ${
                  on
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "profile" ? (
          <Profile user={user} initials={initials} onSignOut={() => {
            signOut();
            router.push("/");
          }} />
        ) : null}

        {tab === "settings" ? <Settings email={user.email} /> : null}

        {tab === "help" ? <Help /> : null}
      </div>
    </AppShell>
  );
}

function Profile({
  user,
  initials,
  onSignOut,
}: {
  user: { name: string; email: string; avatarUrl?: string; talentProfile?: unknown };
  initials: string;
  onSignOut: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [first = "", ...rest] = user.name.split(" ");

  return (
    <section className={`${CARD} gap-5`}>
      <div className="flex flex-wrap items-center gap-4">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar URLs are arbitrary remote hosts
          <img src={user.avatarUrl} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          <span className="grid size-20 place-items-center rounded-full bg-secondary text-[26px] font-extrabold text-secondary-foreground">
            {initials}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="h-10 rounded-pill bg-secondary px-4 text-[13px] font-bold text-secondary-foreground"
          >
            Change photo
          </button>
          <button
            type="button"
            className="h-10 rounded-pill px-4 text-[13px] font-bold text-muted-foreground"
          >
            Remove
          </button>
        </div>
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          First name
          <input defaultValue={first} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Last name
          <input defaultValue={rest.join(" ")} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Username
          <input
            defaultValue={`@${user.email.split("@")[0]}`}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Phone
          <input defaultValue="" placeholder="+234 801 234 4410" className={FIELD} />
        </label>
        <label className="col-span-full flex flex-col gap-1.5 text-[13px] font-semibold">
          Bio
          <textarea
            rows={3}
            defaultValue=""
            placeholder="Afrobeats fan, concert chaser, Lagos → London."
            className="resize-y rounded-xl border border-input bg-card px-4 py-3 text-[15px] leading-[1.5] text-foreground outline-none focus-visible:border-primary"
          />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-title-md">Linked socials</h2>
        {SOCIALS.map((social, i) => {
          const linked = i < 2;
          return (
            <div
              key={social.label}
              className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3"
            >
              <social.icon size={20} weight="bold" />
              <span className="flex-1 text-sm font-semibold">{social.label}</span>
              <span
                className={`text-[13px] font-bold ${linked ? "text-success" : "text-link"}`}
              >
                {linked ? "Connected" : "Connect"}
              </span>
            </div>
          );
        })}
      </div>

      {user.talentProfile ? (
        <Link
          href="/rewards"
          className="flex h-11 w-fit items-center gap-2 rounded-pill border border-input px-4 text-sm font-bold text-foreground"
        >
          <Star size={16} weight="fill" />
          View my creator tier
        </Link>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onSignOut}
          className="flex items-center gap-2 text-sm font-bold text-destructive"
        >
          <SignOut size={16} weight="bold" />
          Sign out
        </button>
        <button
          type="button"
          onClick={() => setSaved(true)}
          className="h-12 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground"
        >
          {saved ? "Saved" : "Save changes"}
        </button>
      </div>
    </section>
  );
}

function Settings({ email }: { email: string }) {
  const { theme, setTheme } = useTheme();
  const [flow, setFlow] = useState<SecurityField | null>(null);
  const [prefs, setPrefs] = useState(() =>
    Object.fromEntries(PREFS.map((pref) => [pref.id, pref.on])),
  );

  const rows: { id: SecurityField; label: string; value: string }[] = [
    { id: "email", label: "Email", value: email },
    { id: "password", label: "Password", value: "Last changed 3 months ago" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className={`${CARD} gap-2`}>
        <h2 className="mb-2 text-title-lg">Sign-in &amp; security</h2>
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-3 border-b border-border py-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">{row.label}</div>
              <div className="truncate text-[13px] text-muted-foreground">{row.value}</div>
            </div>
            <button
              type="button"
              onClick={() => setFlow(row.id)}
              className="h-10 rounded-pill border border-input px-4 text-[13px] font-bold text-foreground"
            >
              Change
            </button>
          </div>
        ))}
        {flow ? (
          <SecurityChangeFlow field={flow} email={email} onClose={() => setFlow(null)} />
        ) : null}
      </section>

      <section className={`${CARD} gap-3`}>
        <h2 className="text-title-lg">Appearance</h2>
        <div className="flex max-w-[420px] rounded-pill bg-muted p-1">
          {THEMES.map((option) => {
            const on = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={on}
                onClick={() => setTheme(option.id)}
                className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-pill text-[13px] font-bold ${
                  on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                }`}
              >
                <option.icon size={14} weight="bold" />
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD}>
        <h2 className="mb-2 text-title-lg">Notifications</h2>
        {PREFS.map((pref) => {
          const on = prefs[pref.id];
          return (
            <div
              key={pref.id}
              className="flex items-center gap-3 border-b border-border py-3"
            >
              <span className="flex-1 text-sm">
                <span className="block font-bold">{pref.label}</span>
                <span className="text-[13px] text-muted-foreground">{pref.sub}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={pref.label}
                onClick={() => setPrefs((all) => ({ ...all, [pref.id]: !all[pref.id] }))}
                className={`relative h-8 w-13 shrink-0 rounded-pill transition-colors ${
                  on ? "bg-primary" : "bg-input"
                }`}
              >
                <span
                  className={`absolute top-1 size-6 rounded-full bg-white shadow-xs transition-[left] ${
                    on ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </section>

      <section className={`${CARD} gap-2`}>
        <h2 className="mb-2 text-title-lg">Devices &amp; privacy</h2>
        <div className="flex items-center gap-3 border-b border-border py-3">
          <Laptop size={22} weight="bold" />
          <div className="flex-1">
            <div className="text-sm font-bold">MacBook Air · Chrome</div>
            <div className="text-[13px] text-muted-foreground">Lagos · This device</div>
          </div>
        </div>
        <div className="flex items-center gap-3 border-b border-border py-3">
          <DeviceMobile size={22} weight="bold" />
          <div className="flex-1">
            <div className="text-sm font-bold">iPhone 15 · Fannero app</div>
            <div className="text-[13px] text-muted-foreground">Lagos · 2 days ago</div>
          </div>
          <button type="button" className="text-[13px] font-bold text-destructive">
            Sign out
          </button>
        </div>
        <div className="flex items-center gap-3 py-3">
          <Prohibit size={22} weight="bold" />
          <div className="flex-1">
            <div className="text-sm font-bold">Blocked accounts</div>
            <div className="text-[13px] text-muted-foreground">2 accounts</div>
          </div>
          <CaretRight size={14} weight="bold" className="text-muted-foreground" />
        </div>
      </section>
    </div>
  );
}

function Help() {
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col items-center gap-4 py-4 text-center">
        <h2 className="text-headline-md tracking-[-0.025em]">What can we help you with?</h2>
        <label className="flex h-13 w-full max-w-[520px] items-center gap-2.5 rounded-pill bg-card px-5 shadow-sm">
          <MagnifyingGlass size={16} weight="bold" className="shrink-0 text-muted-foreground" />
          <input
            placeholder="Search help articles"
            aria-label="Search help articles"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none"
          />
        </label>
      </section>

      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {HELP.map((item) => (
          <div
            key={item.label}
            className="flex flex-col gap-2 rounded-[18px] bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
              <item.icon size={20} weight="bold" />
            </span>
            <span className="text-[15px] font-bold">{item.label}</span>
            <span className="text-[13px] leading-[1.45] text-muted-foreground">{item.sub}</span>
          </div>
        ))}
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-indigo-900 p-6 text-white">
        <div>
          <div className="text-lg font-bold">Can&rsquo;t find what you need?</div>
          <div className="text-sm text-indigo-200">
            Our team usually replies within a few hours.
          </div>
        </div>
        <a
          href="mailto:support@fannero.app"
          className="flex h-12 items-center gap-2 rounded-pill bg-cta px-6 text-sm font-bold text-cta-foreground"
        >
          <ChatCircle size={16} weight="bold" />
          Contact support
        </a>
      </section>
    </div>
  );
}
