// The tile page's opener (round 15), after the reference's first view: the record's hero photograph and a panel on the
// page's own ground holding the brand and the place, the collection's name as the page's one h1, the lead (the
// introduction, else the summary), and the one primary action with the save toggle. The hero's shape and size decide the
// layout (openerShape, ../shared/model.ts): a landscape hero wide enough runs to the window's edges in a frame of its own
// shape and the panel straddles its foot; a portrait, square or small one stands beside the panel in the system's 4:5
// frame, so that no narrow slice or small file of it is stretched across the window (collection-tile-opener.css). No
// word lies on the photograph: the panel is the page's paper, so it reads at the page's own contrast (CLAUDE.md,
// Imagery: text over a photograph sits on a solid band). Below 761px the photograph comes first. A record without a
// hero opens on the page's ground with the panel alone: the system's placeholder is for a frame, not for a window. What
// the hero shows, by role, is named under it. Round 17 (A-09): a split opener's panel also carries the head's statements
// (the fact sentences, the facts as label and value, the line on what the source does not give), so the first view
// holds them beside the photograph, as the standard head does; the about split then keeps only what it still has.
import Image from "next/image";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ui/Button";
import { SaveToggle } from "@/components/ui/SaveButton";
import { Shown } from "@/components/ui/Shown";
import type { CollectionView, EnquiryType, ImageView, ProductCard } from "@/lib/content";
import { BrandKicker, FactList, NoteList, useActionLabel } from "../HeadParts";
import type { HeadStatements } from "../model";
import { heroRatio, heroWidth } from "../shared/hero-ratio";
import { openerShape, type OpenerShape } from "../shared/model";
import { OPENER_SIZES } from "./model";
import { ElementLink } from "./TileAbout";

export interface TileOpenerProps {
  readonly view: CollectionView;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
  readonly request: EnquiryType;
  /** The hero, or null for an opener without a photograph. */
  readonly image: ImageView | null;
  /** The head's statements, drawn in the panel when the opener is a split (splitStatements). */
  readonly statements?: HeadStatements;
  /** The line on what the source does not give, with the statements. */
  readonly note?: string;
  /** The one element a collection is (round 17, wave 5), named with the statements when the panel carries them. */
  readonly element?: ProductCard;
}

const TITLE_ID = "collection-title";

/** The hero in its frame: its own shape across the window, or the system's 4:5 beside the panel. */
function OpenerMedia({ image, shape }: { readonly image: ImageView; readonly shape: OpenerShape }): ReactElement {
  return (
    <div className="fb-tile-opener__media" style={shape === "wide" ? { ...heroRatio(image), ...heroWidth(image) } : undefined}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        preload
        sizes={OPENER_SIZES[shape]}
        style={image.position === undefined ? undefined : { objectPosition: image.position }}
      />
    </div>
  );
}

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

interface OpenerPanelProps {
  readonly view: CollectionView;
  readonly place?: string;
  readonly request: EnquiryType;
  /** The photograph the saved list shows for the collection. */
  readonly cover: ImageView | null;
  readonly statements?: HeadStatements;
  readonly note?: string;
  readonly element?: ProductCard;
}

function OpenerPanel({ view, place, request, cover, statements, note, element }: OpenerPanelProps): ReactElement {
  const action = useActionLabel(request, view.name);
  const lead = view.intro === "" ? view.summary : view.intro;
  return (
    <div className="fb-tile-opener__panel">
      <BrandKicker brand={view.brand} place={place} />
      <h1 id={TITLE_ID}>{view.name}</h1>
      {lead === "" ? null : <p className="fb-tile-opener__lead">{lead}</p>}
      {statements === undefined ? null : <NoteList notes={statements.notes} />}
      {statements === undefined ? null : <FactList facts={statements.facts} />}
      {note === undefined ? null : <p className="fb-tile-opener__note">{note}</p>}
      {element === undefined ? null : <ElementLink element={element} />}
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
  );
}

/** Whether the opener carries the head's statements: only a split, whose panel stands beside the photograph. */
export function splitStatements(image: ImageView | null): boolean {
  return image !== null && openerShape(image) === "split";
}

export function TileOpener({ view, place, request, image, statements, note, element }: TileOpenerProps): ReactElement {
  const carries = splitStatements(image);
  const panel = (
    <OpenerPanel
      view={view}
      place={place}
      request={request}
      cover={image ?? view.media.card}
      {...(carries && statements !== undefined ? { statements } : {})}
      {...(carries && note !== undefined ? { note } : {})}
      {...(carries && element !== undefined ? { element } : {})}
    />
  );
  if (image === null) {
    return (
      <section className="fb-tile-opener fb-tile-opener--plain" aria-labelledby={TITLE_ID}>
        {panel}
      </section>
    );
  }
  const shape = openerShape(image);
  return (
    <section className={`fb-tile-opener fb-tile-opener--${shape}`} aria-labelledby={TITLE_ID}>
      <OpenerMedia image={image} shape={shape} />
      {panel}
      <OpenerShown image={image} />
    </section>
  );
}
