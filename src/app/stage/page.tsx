import { redirect } from "next/navigation";

export default async function LegacyStageRedirect({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const sp = await searchParams;
  const slug = sp?.event?.trim() || "ship-it-sunday";
  redirect(`/events/${slug}`);
}
