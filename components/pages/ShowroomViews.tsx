// The Showrooms index and a showroom's page. The values are the records' (recorded from afoideli.gr, status review);
// the intro and the description are seed placeholders and are shown with their [PLACEHOLDER] marker in the review
// stage, as the content rules require, so the owner sees what copy is owed; at the production stage such copy is left
// out, and so are the deck and the paragraphs it leaves empty. No alt or caption is taken from the record's media: it
// has no file, and a real photograph from public/showrooms/ takes the scene alt.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ui/Button";
import { Media } from "@/components/ui/Media";
import { ShowroomCard } from "@/components/ui/ShowroomCard";
import type { ImageView } from "@/components/ui/types";
import { PageHero } from "@/components/templates/PageHero";
import { SectionHeading } from "@/components/templates/SectionHeading";
import { emailLink, phoneLink } from "@/components/site/contact-links";
import { SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import type { ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { EnquirySection } from "./EnquirySection";
import { pageHref, showroomHref } from "./nav";
import { ShowroomEntry } from "./ShowroomEntry";
import { SiteAssist } from "./SiteAssist";
import { homeTrail, showroomsTrail } from "./trails";

/** The index: the page intro with no sentence, both showrooms side by side, then the assist block. */
export function ShowroomsView({ showrooms, assist }: { readonly showrooms: readonly ShowroomView[]; readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  const t = useTranslations("site.showroomsPage");
  const common = useTranslations("site.common");
  const contact = useTranslations("site.contactPage");
  const locale = useSiteLocale();
  return (
    <SiteMain>
      {showrooms.length === 0 ? (
        // No showroom served (the production stage before the showrooms are published): said plainly, with no count, in
        // the empty Collections page's arrangement, which stands the sentence under the title on a phone.
        <PageHero variant="split" trail={homeTrail(locale, common)} title={common("showrooms")} deck={t("notListed")} />
      ) : (
        <PageHero trail={homeTrail(locale, common)} kicker={t("kicker", { count: showrooms.length })} title={common("showrooms")} deck={t("deck")} />
      )}
      {showrooms.length === 0 ? null : (
        <section className="shell showroom-grid showroom-grid-equal fb-showroom-grid" aria-label={common("showrooms")}>
          {/* The cards' h2, in the words Contact titles its showrooms with; hidden, since the h1 says what the page
              holds. Without it the cards' h3 would follow the h1, and a screen reader would announce a missing
              section. */}
          <h2 className="ad-sr">{contact("details")}</h2>
          {showrooms.map((room, index) => (
            <ShowroomEntry key={room.id} room={room} index={index} enquiryHref={`${showroomHref(room.id, locale)}#enquiry`} />
          ))}
        </section>
      )}
      <SiteAssist assist={assist} visitHref={pageHref("contact", locale)} />
    </SiteMain>
  );
}

interface ShowroomPageViewProps {
  readonly room: ShowroomView;
  /** The other showroom, offered at the page's end; none when the site has only this one. */
  readonly other: ShowroomView | null;
  /** Every showroom, for the form's showroom select. */
  readonly showrooms: readonly ShowroomView[];
}

function card(room: ShowroomView, enquiryHref: string): ReactElement {
  return (
    <ShowroomCard
      name={room.name}
      address={room.address}
      hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
      phones={room.phones.map(phoneLink)}
      email={emailLink(room.email)}
      maps={room.maps}
      enquiryHref={enquiryHref}
    />
  );
}

/** A showroom's page: the trail and title row, photograph, card beside the description, form, the other showroom. */
export function ShowroomPageView({ room, other, showrooms }: ShowroomPageViewProps): ReactElement {
  const t = useTranslations("site.showroomsPage");
  const common = useTranslations("site.common");
  const contact = useTranslations("site.contactPage");
  const ds = useTranslations("ds");
  const locale = useSiteLocale();
  const photo = showroomPhoto(room.id);
  const image: ImageView = photo === null ? null : { ...photo, alt: common("showroomAlt", { name: room.name }) };
  return (
    <SiteMain>
      <PageHero trail={showroomsTrail(locale, common)} kicker={common("showroom")} title={room.name} {...(room.intro === undefined || room.intro === "" ? {} : { deck: room.intro })}>
        <a className="button" href="#enquiry">
          {ds("book")}
        </a>
      </PageHero>
      <div className="ad-wrap">
        {/* site-showroom: the frame is 3:2 below 1024px and the wide ratio from it, as on Home (the stylesheet). */}
        <div className="site-showroom">
          <Media image={image} ratio="3x2" eager />
        </div>
      </div>
      <div className="ad-wrap">
        <div className="ad-cols">
          <div className="ad-span-5">
            {/* The card's h2, in the words Contact titles its showrooms with; hidden, since the h1 names the showroom
                already. Without it the card's h3 would follow the h1, and a screen reader would announce a missing
                section. */}
            <h2 className="ad-sr">{contact("details")}</h2>
            {card(room, "#enquiry")}
          </div>
          <div className="ad-span-6 ad-stack">
            {room.description.filter((paragraph) => paragraph.trim() !== "").map((paragraph) => (
              <p key={paragraph} className="ad-body-lg">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>
      <EnquirySection type="showroom" title={t("bookAt", { name: room.name })} showroom={room.id} showrooms={showrooms.map((entry) => ({ id: entry.id, name: entry.name }))} />
      {other === null ? null : (
        <section className="shell fb-showroom-other" aria-labelledby="showroom-other">
          <SectionHeading id="showroom-other" kicker={common("showrooms")} title={t("alsoVisit", { name: other.name })} />
          <div className="ad-cols">
            <div className="ad-span-6 ad-stack">
              {card(other, `${showroomHref(other.id, locale)}#enquiry`)}
              <ArrowLink href={showroomHref(other.id, locale)}>{common("showroomLink", { name: other.name })}</ArrowLink>
            </div>
          </div>
        </section>
      )}
    </SiteMain>
  );
}
