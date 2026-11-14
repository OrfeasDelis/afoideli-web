// The Showrooms index and a showroom's page (round 11, task 3; SITE_PLAN.md 3.3 «Pages without an artboard»). The values are
// the records' (recorded from afoideli.gr, status review); the intro and the description are seed placeholders and are
// shown with their [PLACEHOLDER] marker, as CLAUDE.md 4 says, so the client sees what copy is owed. No alt or caption is
// taken from the record's media: it has no file, and a real photograph from public/showrooms/ takes the scene alt.
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { Assist } from "@/components/ds/Assist";
import { BackLink } from "@/components/ds/BackLink";
import { ArrowLink } from "@/components/ds/Button";
import { Media } from "@/components/ds/Media";
import { SectionHead } from "@/components/ds/SectionHead";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { ImageView } from "@/components/ds/types";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import type { ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { EnquirySection } from "./EnquirySection";
import { HREF, showroomHref } from "./nav";
import { ShowroomEntry, showroomLinkLabel } from "./ShowroomEntry";

/** The index: the page intro with no sentence, both showrooms side by side, then the assist block. */
export function ShowroomsView({ showrooms, assist }: { readonly showrooms: readonly ShowroomView[]; readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Showrooms" />
        <div className="ad-cols">
          {showrooms.map((room) => (
            <ShowroomEntry key={room.id} room={room} enquiryHref={`${showroomHref(room.id)}#enquiry`} />
          ))}
        </div>
      </div>
      <div className="ad-wrap">
        <Assist title={assist.title} body={assist.body} visitHref={HREF.contact} />
      </div>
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

/** A showroom's page: back link, title row, photograph, card beside the description, the form, the other showroom. */
export function ShowroomPageView({ room, other, showrooms }: ShowroomPageViewProps): ReactElement {
  const photo = showroomPhoto(room.id);
  const image: ImageView = photo === null ? null : { ...photo, alt: `Το showroom στο ${room.name}` };
  return (
    <SiteMain>
      <div className="ad-wrap ad-stack">
        <BackLink href={HREF.showrooms}>Showrooms</BackLink>
        <TitleRow page="showroom" label="Showroom" name={room.name} intro={room.intro ?? ""} primary={{ label: "Κλείστε ραντεβού", href: "#enquiry" }} />
      </div>
      <div className="ad-wrap">
        {/* site-showroom: the frame is 3:2 below 1024px and the wide ratio from it, as on Home (styles/site.css). */}
        <div className="site-showroom">
          <Media image={image} ratio="3x2" eager />
        </div>
      </div>
      <div className="ad-wrap">
        <div className="ad-cols">
          <div className="ad-span-5">{card(room, "#enquiry")}</div>
          <div className="ad-span-6 ad-stack">
            {room.description.map((paragraph) => (
              <p key={paragraph} className="ad-body-lg">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>
      <EnquirySection
        type="showroom"
        title={`Κλείστε ραντεβού στο ${room.name}`}
        showroom={room.id}
        showrooms={showrooms.map((entry) => ({ id: entry.id, name: entry.name }))}
      />
      {other === null ? null : (
        <section className="ad-wrap" aria-labelledby="showroom-other">
          <SectionHead className="site-sechead" eyebrow="Showrooms" title={`Επισκεφθείτε και το showroom στο ${other.name}`} titleId="showroom-other" />
          <div className="ad-cols">
            <div className="ad-span-6 ad-stack">
              {card(other, `${showroomHref(other.id)}#enquiry`)}
              <ArrowLink href={showroomHref(other.id)}>{showroomLinkLabel(other.name)}</ArrowLink>
            </div>
          </div>
        </section>
      )}
    </SiteMain>
  );
}
