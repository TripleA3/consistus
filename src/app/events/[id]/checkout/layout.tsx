import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { CheckoutProvider } from "@/lib/checkout/CheckoutContext";
import { fetchEventById } from "@/lib/api/events";

export default async function CheckoutLayout({
  children,
  params,
}: LayoutProps<"/events/[id]/checkout">) {
  const { id } = await params;
  const event = await fetchEventById(id);

  if (!event) {
    notFound();
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <Link
          href={`/events/${event.id}`}
          className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
        >
          <ArrowLeft size={14} weight="bold" />
          Back to event
        </Link>
        <CheckoutProvider event={event}>{children}</CheckoutProvider>
      </div>
    </AppShell>
  );
}
