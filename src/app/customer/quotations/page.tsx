import { redirect } from "next/navigation";

/** The customer portal is the chat only; old links to this list lead there. */
export default function CustomerQuotationsPage() {
  redirect("/customer");
}
