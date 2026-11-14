// The Home sections around the browser (round 9, task 6, reshaped in round 12 after the reference): the statement under the
// opener, the collections rail, the wide feature of the kitchen programme as the photograph between sections (SITE_PLAN.md
// 3.5, M-9) and the visit band with both showrooms on the clay surface. Everything is read from the data the other pages
// already show; nothing is written here but the labels of the sections.
import type { ReactElement } from "react";
import { demo } from "@/components/ds-preview/demo/data";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { ArrowLink, Button } from "@/components/ds/Button";
import { Eyebrow } from "@/components/ds/Eyebrow";
import { KeyFacts } from "@/components/ds/SpecTable";
import { Media, SIZES_FULL } from "@/components/ds/Media";
import { SectionHead } from "@/components/ds/SectionHead";
import { Shown } from "@/components/ds/Shown";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { LinkView } from "@/components/ds/types";
import { CentreHead } from "@/components/site/CentreHead";
import { HeadRow } from "@/components/site/HeadRow";
import { Rail } from "@/components/site/Rail";
import type { ShowroomView } from "@/lib/content";
import type { ShowroomPhoto } from "@/lib/showroom-photos";
import { HREF, showroomHref } from "./nav";
import { showroomLinkLabel } from "./ShowroomEntry";
import { withPageLinks } from "./shown-links";

export interface HomeStatementProps {
  readonly eyebrow: string;
  /** The page's one h1. */
  readonly title: string;
  readonly body: string;
  /** The page's one primary action. */
  readonly primary: LinkView;
  readonly secondary: LinkView;
}

/**
 * The statement under the opener (round 12): air above and below, then two columns, the eyebrow and the page's h1 in the
 * first four, the paragraph and the buttons in columns 7 to 12; stacked below 1024px. The page's one h1 and one primary action.
 */
export function HomeStatement({ eyebrow, title, body, primary, secondary }: HomeStatementProps): ReactElement {
  return (
    <section className="site-flush site-statement--home" id="intro" aria-labelledby="home-title">
      <div className="ad-wrap">
        <div className="ad-cols">
          <div className="ad-span-4 ad-stack">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="ad-h1" id="home-title">
              {title}
            </h1>
          </div>
          <div className="ad-span-6 ad-start-7 ad-stack">
            <p className="ad-body-lg">{body}</p>
            <div className="ad-btnrow">
              <Button variant="primary" href={primary.href}>
                {primary.label}
              </Button>
              <Button variant="secondary" href={secondary.href}>
                {secondary.label}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;

/** «Συλλογές»: the centred head with the count, the rail of every collection's card, and the one button to the index. */
export function HomeCollections({ cards }: { readonly cards: readonly ReactElement[] }): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-collections">
      <CentreHead id="home-collections" title="Συλλογές">
        <p className="ad-resultcount">
          <strong>{cards.length}</strong>
          {` ${cards.length === 1 ? COLLECTIONS.one : COLLECTIONS.other}`}
        </p>
      </CentreHead>
      <Rail label="Συλλογές" size="card">
        {cards}
      </Rail>
      <div className="site-centreaction">
        <Button variant="secondary" href={HREF.collections}>
          Όλες οι συλλογές
        </Button>
      </div>
    </section>
  );
}

/**
 * The kitchen programme as a wide feature, after the reference's photograph between sections: the photograph runs from window
 * edge to window edge (3:2 below 1024px, the wide ratio from it), and under it, inside the page width, what it shows, the
 * programme's name, the summary, the facts and the link.
 */
export function WideFeature(): ReactElement {
  const programme = compositionProps([demo.kitchen, { lang: "el" }]);
  const shown = withPageLinks(programme.shown ?? []);
  return (
    <section className="site-pause" aria-labelledby="home-feature">
      <figure>
        <Media image={programme.media.hero} ratio="3x2" sizes={SIZES_FULL} />
        {shown.length > 0 ? (
          <figcaption className="ad-wrap ad-figcaption">
            <Shown items={shown} />
          </figcaption>
        ) : null}
      </figure>
      <div className="ad-wrap site-pause__body">
        <HeadRow id="home-feature" title={programme.name} />
        <div className="ad-cols">
          <p className="ad-body-lg ad-span-6">{programme.summary}</p>
          <div className="ad-span-5 ad-start-8 ad-stack">
            <KeyFacts rows={programme.facts} compact />
            <ArrowLink href={HREF.kitchen}>{`Δείτε το ${programme.name}`}</ArrowLink>
          </div>
        </div>
      </div>
    </section>
  );
}

export interface VisitShowroom {
  readonly room: ShowroomView;
  /** The photograph supplied for the showroom, or null: then it has no frame at all (no placeholder on Home). */
  readonly photo: ShowroomPhoto | null;
}

/** The invitation to visit: the clay band with the one primary button, over both showrooms. */
export function VisitBand({ showrooms }: { readonly showrooms: readonly VisitShowroom[] }): ReactElement {
  return (
    <section className="ad-section site-section--request" aria-labelledby="home-showrooms">
      <div className="ad-wrap">
        <div>
          <SectionHead className="site-sechead" eyebrow="Showrooms" title="Κλείστε ραντεβού σε showroom" titleId="home-showrooms">
            <p className="ad-body">Δύο showrooms, στο Περιστέρι και στο Κολωνάκι.</p>
            <div>
              <Button variant="primary" href={`${HREF.contact}#enquiry`}>
                Κλείστε ραντεβού
              </Button>
            </div>
          </SectionHead>
          <div className="ad-cols">
            {showrooms.map(({ room, photo }) => (
              <article key={room.id} className="ad-span-6 site-showroom">
                {photo === null ? null : (
                  <div className="site-showroom__media">
                    <Media image={{ ...photo, alt: `Το showroom στο ${room.name}` }} ratio="3x2" />
                    <p className="site-showroom__tag ad-h3">{room.name}</p>
                  </div>
                )}
                <ShowroomCard
                  name={room.name}
                  address={room.address}
                  hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
                  phones={room.phones.map(phoneLink)}
                  email={emailLink(room.email)}
                  maps={room.maps}
                  enquiryHref={`${HREF.contact}#enquiry`}
                />
                <ArrowLink href={showroomHref(room.id)}>{showroomLinkLabel(room.name)}</ArrowLink>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
