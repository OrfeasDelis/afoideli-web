// The Home sections between the opener and the brand band (round 9, task 6): the four spaces as entry tiles, the wide
// feature of the kitchen programme (SITE_PLAN.md 3.5, M-9) and the visit band with both showrooms on the clay surface.
// Everything is read from the data the other pages already show; nothing is written here but the labels of the sections.
import type { ReactElement } from "react";
import { demo } from "@/components/ds-preview/demo/data";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { ArrowLink, Button } from "@/components/ds/Button";
import { KeyFacts } from "@/components/ds/SpecTable";
import { Media } from "@/components/ds/Media";
import { SectionHead } from "@/components/ds/SectionHead";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { ImageView } from "@/components/ds/types";
import { EntryTile } from "@/components/site/EntryTile";
import { Figure } from "@/components/site/Figure";
import { HeadRow } from "@/components/site/HeadRow";
import type { ShowroomView } from "@/lib/content";
import type { ShowroomPhoto } from "@/lib/showroom-photos";
import { HREF, showroomHref } from "./nav";
import { showroomLinkLabel } from "./ShowroomEntry";
import { withPageLinks } from "./shown-links";

export interface SpaceTile {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** The tile's one line. */
  readonly line: string;
  readonly image: ImageView;
}

/** «Χώροι»: one entry tile per space, two across below 1024px and four across from it (.site-grid--four). */
export function SpaceTiles({ tiles }: { readonly tiles: readonly SpaceTile[] }): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-spaces">
      <HeadRow id="home-spaces" title="Χώροι" />
      <div className="ad-grid ad-grid--models site-grid--four">
        {tiles.map((tile, index) => (
          <EntryTile key={tile.id} href={tile.href} name={tile.label} line={tile.line} image={tile.image} eager={index < 2} />
        ))}
      </div>
    </section>
  );
}

/** The kitchen programme as a wide feature: its name, the photograph with what it shows, the summary and the facts. */
export function WideFeature(): ReactElement {
  const programme = compositionProps([demo.kitchen, { lang: "el" }]);
  const shown = withPageLinks(programme.shown ?? []);
  return (
    <section className="ad-wrap" aria-labelledby="home-feature">
      <HeadRow id="home-feature" title={programme.name} />
      <div className="ad-stack">
        <Figure image={programme.media.hero} ratio="wide" shown={shown} />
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
