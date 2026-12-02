import { redirect } from "next/navigation";

/** The change flow runs inline in Settings now. */
export default function ChangePasswordPage() {
  redirect("/account?tab=settings");
}
