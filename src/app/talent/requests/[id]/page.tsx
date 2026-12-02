import { redirect } from "next/navigation";

/** The design keeps the detail beside the list, not on its own page. */
export default function TalentRequestDetailPage() {
  redirect("/talent/requests");
}
