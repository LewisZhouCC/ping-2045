import { redirect } from "next/navigation";

export default function LegacyEventRedirect() {
  redirect("/events/ship-it-sunday");
}
