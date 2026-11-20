// One showroom as the Contact page and the Showrooms index draw it (round 11, task 3): the photograph in a 3:2 frame (the
// client's file from public/showrooms/, else the system's «Εικόνα σε αναμονή» frame), the system's card, then an arrow link to
// the showroom's own page. Home's visit band draws its own (no pending frame there). `enquiryHref` is where the card's
// «Κλείστε ραντεβού» leads: the page's own form on Contact, the showroom's page form on the index.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { ArrowLink } from "@/components/ds/Button";
import { Media } from "@/components/ds/Media";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { ImageView } from "@/components/ds/types";
import { useSiteLocale } from "@/components/site/i18n";
import type { ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { showroomHref } from "./nav";

/** «02»: a showroom's number in the list, as the design's showroom cards write it after «Showroom». */
export const showroomNumber = (index: number): string => String(index + 1).padStart(2, "0");

export function ShowroomEntry({ room, enquiryHref, index }: { readonly room: ShowroomView; readonly enquiryHref: string; readonly index: number }): ReactElement {
  const t = useTranslations("site.common");
  const locale = useSiteLocale();
  const photo = showroomPhoto(room.id);
  const image: ImageView = photo === null ? null : { ...photo, alt: t("showroomAlt", { name: room.name }) };
  return (
    <article className="ad-span-6 site-showroom">
      <Media image={image} ratio="3x2" />
      <div className="showroom-card-meta">
        <span>{t("showroomNumber", { number: showroomNumber(index) })}</span>
        <span>{room.address[room.address.length - 1] ?? room.name}</span>
      </div>
      <ShowroomCard
        name={room.name}
        address={room.address}
        hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
        phones={room.phones.map(phoneLink)}
        email={emailLink(room.email)}
        maps={room.maps}
        enquiryHref={enquiryHref}
      />
      <ArrowLink href={showroomHref(room.id, locale)}>{t("showroomLink", { name: room.name })}</ArrowLink>
    </article>
  );
}
