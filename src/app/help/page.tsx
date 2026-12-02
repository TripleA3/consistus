import { redirect } from "next/navigation";

/** The help centre is a tab on /account in the design. */
export default function HelpPage() {
  redirect("/account?tab=help");
}
