import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { showroomHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";
import { ShowroomStructuredData } from "@/components/pages/ShowroomStructuredData";
import { ShowroomPageView } from "@/components/pages/ShowroomViews";
import { getShowroom, listShowrooms } from "@/lib/content";

export async function generateStaticParams() {
  const showrooms = await listShowrooms("el");
  return showrooms.items.map((room) => ({ showroom: room.slug }));
}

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
  // The showroom's structured data (schema.org Store), for a published record only
  // (components/pages/ShowroomStructuredData.tsx).
  return (
    <>
      <ShowroomStructuredData room={room} locale={locale} />
      <ShowroomPageView room={room} other={other} showrooms={all.items} />
    </>
  );
}
