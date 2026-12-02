import { redirect } from "next/navigation";

/** Settings is a tab on /account in the design, not a page of its own. */
export default function SettingsPage() {
  redirect("/account?tab=settings");
}
