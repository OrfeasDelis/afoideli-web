import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { titleMeta } from "@/components/prototype/page-titles";
import { ShowroomPageView } from "@/components/prototype/ShowroomViews";
import { getShowroom, listShowrooms } from "@/lib/content";

export async function generateStaticParams() {
  const showrooms = await listShowrooms("el");
  return showrooms.items.map((room) => ({ showroom: room.slug }));
}

export const dynamicParams = false;

type ShowroomProps = { params: Promise<{ locale: string; showroom: string }> };

export async function generateMetadata({ params }: ShowroomProps): Promise<Metadata> {
  const { showroom } = await params;
  return titleMeta((await getShowroom("el", showroom))?.name);
}

export default async function ShowroomPage({ params }: ShowroomProps) {
  const { locale, showroom } = await params;
  setRequestLocale(locale);
  const [room, all] = await Promise.all([getShowroom("el", showroom), listShowrooms("el")]);
  if (room === null) notFound();
  const other = all.items.find((entry) => entry.id !== room.id) ?? null;
  return <ShowroomPageView room={room} other={other} showrooms={all.items} />;
}
