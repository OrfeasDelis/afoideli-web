// The tile page's opener (round 15), after the reference's first view: the record's hero photograph to the window's
// edges, tall, and at its foot a panel on the page's own ground holding the brand and the place, the collection's name
// as the page's one h1, the lead (the introduction, else the summary), and the one primary action with the save toggle.
// No word lies on the photograph: the panel is the page's paper, so it reads at the page's own contrast over any
// photograph (CLAUDE.md, Imagery: text over a photograph sits on a solid band). The header stays the site's sticky one,
// as on every page but Home. Below 761px the panel follows the photograph (collection-tile.css). A record without a hero
// opens on the page's ground with the panel alone: the system's placeholder is for a frame, not for a window. What the
// hero shows, by role, is named under the opener.
import Image from "next/image";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ds/Button";
import { SaveToggle } from "@/components/ds/SaveButton";
import { Shown } from "@/components/ds/Shown";
import type { CollectionView, EnquiryType, ImageView } from "@/lib/content";
import { BrandKicker, useActionLabel } from "../HeadParts";

export interface TileOpenerProps {
  readonly view: CollectionView;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
  readonly request: EnquiryType;
  /** The hero, or null for an opener without a photograph. */
  readonly image: ImageView | null;
}

const TITLE_ID = "collection-title";

/** The hero's caption and its «Στη φωτογραφία» rows, in the page's column under the opener; nothing when it has none. */
function OpenerShown({ image }: { readonly image: ImageView }): ReactElement | null {
  const shown = image.shown ?? [];
  if (image.caption === undefined && shown.length === 0) return null;
  return (
    <div className="shell fb-tile-opener__shown">
      {image.caption === undefined ? null : <p className="fb-collection-caption">{image.caption}</p>}
      <Shown items={shown} />
    </div>
  );
}

export function TileOpener({ view, place, request, image }: TileOpenerProps): ReactElement {
  const action = useActionLabel(request, view.name);
  const lead = view.intro === "" ? view.summary : view.intro;
  const cover = image ?? view.media.card;
  return (
    <section className={image === null ? "fb-tile-opener fb-tile-opener--plain" : "fb-tile-opener"} aria-labelledby={TITLE_ID}>
      {image === null ? null : (
        <div className="fb-tile-opener__media">
          <Image src={image.src} alt={image.alt} fill preload sizes="100vw" style={image.position === undefined ? undefined : { objectPosition: image.position }} />
        </div>
      )}
      <div className="fb-tile-opener__panel">
        <BrandKicker brand={view.brand} place={place} />
        <h1 id={TITLE_ID}>{view.name}</h1>
        {lead === "" ? null : <p className="fb-tile-opener__lead">{lead}</p>}
        <div className="fb-actions">
          <EnquiryAction variant="primary" enquiryHref={view.enquiry.href}>
            {action}
          </EnquiryAction>
          <SaveToggle
            variant="secondary"
            item={{ id: view.id, kind: "collection", name: view.name, brand: view.brand.name, href: view.href, ...(cover === null ? {} : { image: cover.src }) }}
          />
        </div>
      </div>
      {image === null ? null : <OpenerShown image={image} />}
    </section>
  );
}
