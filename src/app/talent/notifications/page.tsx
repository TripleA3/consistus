"use client";

import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { NotificationList } from "@/components/notifications/NotificationList";

export default function TalentNotificationsPage() {
  return (
    <RequireAuth role="talent">
      <AppShell>
        <div className="flex flex-col gap-4">
          <h1 className="text-headline-lg tracking-[-0.025em]">Notifications</h1>
          <NotificationList scope="talent" />
        </div>
      </AppShell>
    </RequireAuth>
  );
}
