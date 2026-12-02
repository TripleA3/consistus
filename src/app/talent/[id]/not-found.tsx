import { UserCircle } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";

export default function TalentNotFound() {
  return (
    <AppShell>
      <EmptyState
        icon={<UserCircle size={26} />}
        title="Profile not found"
        body="This celebrity may have left, or the link is wrong."
        action={{ label: "Back to Discover", href: "/" }}
      />
    </AppShell>
  );
}
