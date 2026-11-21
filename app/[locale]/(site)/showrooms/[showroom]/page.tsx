import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { showroomHref } from "@/components/prototype/nav";
import { pageLocale } from "@/components/prototype/page-locale";
import { pageMeta } from "@/components/prototype/page-titles";
import { ShowroomStructuredData } from "@/components/prototype/ShowroomStructuredData";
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
  const locale = pageLocale((await params).locale);
  const room = await getShowroom(locale, showroom);
  return room === null ? {} : pageMeta(room.name, showroomHref(room.slug, "el"), locale, room.seo.description);
}

export default async function ShowroomPage({ params }: ShowroomProps) {
  const { showroom } = await params;
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const [room, all] = await Promise.all([getShowroom(locale, showroom), listShowrooms(locale)]);
  if (room === null) notFound();
  const other = all.items.find((entry) => entry.id !== room.id) ?? null;
  // Round 17 (D-11): the showroom's structured data, for a published record only (ShowroomStructuredData.tsx).
  return (
    <>
      <ShowroomStructuredData room={room} locale={locale} />
      <ShowroomPageView room={room} other={other} showrooms={all.items} />
    </>
  );
}
