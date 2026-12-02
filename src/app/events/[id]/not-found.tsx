import { CalendarBlank } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";

export default function EventNotFound() {
  return (
    <AppShell>
      <EmptyState
        icon={<CalendarBlank size={26} />}
        title="Event not found"
        body="This event may have been removed, or the link is wrong."
        action={{ label: "Browse events", href: "/events" }}
      />
    </AppShell>
  );
}
