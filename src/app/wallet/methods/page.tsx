import { redirect } from "next/navigation";

/** The design keeps withdrawing and adding a method on the wallet itself. */
export default function WalletRedirect() {
  redirect("/wallet");
}
