"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BellSimple,
  CalendarBlank,
  Ticket,
  VideoCamera,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchNotifications, markAllRead, markRead } from "@/lib/api/notifications";
import type { AppNotification, NotificationKind } from "@/lib/types";

const KIND_ICON: Record<NotificationKind, PhosphorIcon> = {
  request: VideoCamera,
  ticket: Ticket,
  wallet: Wallet,
  system: BellSimple,
  event: CalendarBlank,
};

/** The design gives each row's disc a tone drawn from what it's about. */
const KIND_TONE: Record<NotificationKind, string> = {
  request: "bg-cta text-cta-foreground",
  ticket: "bg-secondary text-secondary-foreground",
  event: "bg-secondary text-secondary-foreground",
  wallet: "bg-primary text-primary-foreground",
  system: "bg-muted text-muted-foreground",
};

/** What the row's link says, by what it leads to. */
const KIND_ACTION: Record<NotificationKind, string> = {
  request: "View request",
  ticket: "View tickets",
  event: "Get tickets",
  wallet: "Open wallet",
  system: "See details",
};

const RELATIVE = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/**
 * Safe to read the clock here: the list only renders after its data
 * arrives in an effect, so nothing time-dependent is server-rendered.
 */
function relativeTime(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (Math.abs(diffDays) >= 1) return RELATIVE.format(diffDays, "day");
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  return RELATIVE.format(diffHours, "hour");
}

function isToday(iso: string) {
  const then = new Date(iso);
  const now = new Date();
  return (
    then.getFullYear() === now.getFullYear() &&
    then.getMonth() === now.getMonth() &&
    then.getDate() === now.getDate()
  );
}

export function NotificationList({ scope }: { scope: "fan" | "talent" }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!user) return;
    fetchNotifications(user.id, scope).then(setNotifications);
  }, [user, scope]);

  if (!user || notifications === null) {
    return <p className="py-10 text-center text-body-md text-muted-foreground">Loading…</p>;
  }

  const shown = filter === "all" ? notifications : notifications.filter((n) => !n.read);
  const groups = [
    { title: "Today", items: shown.filter((n) => isToday(n.createdAt)) },
    { title: "Earlier", items: shown.filter((n) => !isToday(n.createdAt)) },
  ].filter((group) => group.items.length > 0);

  function open(notification: AppNotification) {
    if (notification.read) return;
    markRead(notification.id);
    setNotifications(
      (prev) => prev?.map((n) => (n.id === notification.id ? { ...n, read: true } : n)) ?? prev,
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-between gap-2">
        {/* The design also offers a Fan/Creator switch; here the route
            already decides whose notifications these are. */}
        <div className="flex rounded-pill bg-card p-1 shadow-xs" role="tablist" aria-label="Filter">
          {(["all", "unread"] as const).map((id) => {
            const on = filter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(id)}
                className={`h-9 rounded-pill px-4 text-[13px] font-bold capitalize ${
                  on ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {id}
              </button>
            );
          })}
        </div>

        {notifications.some((n) => !n.read) ? (
          <button
            type="button"
            onClick={async () => {
              await markAllRead(user.id);
              setNotifications((prev) => prev?.map((n) => ({ ...n, read: true })) ?? prev);
            }}
            className="text-sm font-bold text-link"
          >
            Mark all as read
          </button>
        ) : null}
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <BellSimple size={32} weight="bold" className="text-muted-foreground" />
          <p className="m-0 font-bold">You&rsquo;re all caught up</p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.title} className="flex flex-col gap-2">
            <h2 className="mt-2 text-[13px] font-bold text-muted-foreground">{group.title}</h2>
            <ul className="flex flex-col rounded-3xl bg-card p-2 shadow-sm">
              {group.items.map((notification) => {
                const Icon = KIND_ICON[notification.kind];
                return (
                  <li key={notification.id}>
                    <Link
                      href={notification.href ?? "#"}
                      onClick={() => open(notification)}
                      className={`flex items-start gap-3 rounded-xl p-3 ${
                        notification.read ? "" : "bg-accent"
                      }`}
                    >
                      <span
                        className={`grid size-11 shrink-0 place-items-center rounded-full ${
                          KIND_TONE[notification.kind]
                        }`}
                      >
                        <Icon size={20} weight="bold" />
                      </span>

                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="text-sm leading-[1.45]">
                          <strong>{notification.title}</strong> {notification.body}
                        </span>
                        <span className="flex flex-wrap items-center gap-3">
                          <span className="text-xs text-muted-foreground">
                            {relativeTime(notification.createdAt)}
                          </span>
                          {notification.href ? (
                            <span className="text-[13px] font-bold text-link">
                              {KIND_ACTION[notification.kind]}
                            </span>
                          ) : null}
                        </span>
                      </span>

                      <span
                        aria-label={notification.read ? undefined : "Unread"}
                        className={`mt-1.5 size-2 shrink-0 rounded-full bg-primary ${
                          notification.read ? "opacity-0" : ""
                        }`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
