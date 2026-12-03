import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import { fetchEvents } from "@/lib/api/events";

export const dynamic = "force-dynamic";

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const { category, tab } = await searchParams;
  const events = await fetchEvents();

  return (
    <AppShell>
      <Link
        href="/"
        className="mb-2 flex w-fit items-center gap-1.5 text-sm font-bold text-link"
      >
        <ArrowLeft size={14} weight="bold" />
        Discover
      </Link>
      <EventsBrowser
        events={events}
        initialCategory={typeof category === "string" ? category : "all"}
        initialTab={tab === "hosting" ? "hosting" : "discover"}
      />
    </AppShell>
  );
}
