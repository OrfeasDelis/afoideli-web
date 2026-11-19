// The system's collection card, tpl.collectionCard in bundle.js (CollectionCard README; bundle.css section 11): one
// collection in a listing. A 4:5 image covers its frame, with the save toggle over its corner. Below it come the
// manufacturer, the collection's name, one specific line, two or three facts and the colour strip. The name is the
// card's one link, and bundle.css stretches it over the card. Colours and sizes stay grouped in the card: never one card
// per colour or size. The card is a server component; its save toggle is the client SaveToggle (step 1.9), which saves
// the collection with its page and image and renders unsaved until the saved list is read after the page loads.
import Link from "next/link";
import type { ReactElement } from "react";
import { Facts } from "@/components/ds/Facts";
import { cx } from "@/components/ds/html";
import { Media, SIZES_CARD_THREE } from "@/components/ds/Media";
import { cardItem, SaveToggle } from "@/components/ds/SaveButton";
import { SwatchStrip, type SwatchStripColour } from "@/components/ds/SwatchStrip";
import type { ImageView, PreviewState } from "@/components/ds/types";

export interface CollectionCardProps {
  /** The collection's id: the saved list's key (SITE_PLAN.md 1.3, Ids). */
  readonly id: string;
  /** The manufacturer's name, as it writes it. */
  readonly brand: string;
  /** The collection's name, exactly as the manufacturer writes it: the card's one link, and the save label's item. */
  readonly name: string;
  /** The collection page's final address. */
  readonly href: string;
  /** What distinguishes the collection, at most two sentences, in the page's language. */
  readonly summary: string;
  /** Two or three counts and ranges from the source, in the page's language; none leaves the line out. */
  readonly facts: readonly string[];
  /** The colours for the strip, up to six then «+n»; none leaves the strip out. */
  readonly colours: readonly SwatchStripColour[];
  /** The 4:5 card image, a context or material photograph covering its frame, or null when it is missing. */
  readonly image: ImageView;
  /** Loads the image at once: the cards in the first view. */
  readonly eager?: boolean;
  readonly state?: PreviewState;
  /** A prototype addition (round 15): next/image's `sizes` for a grid that is not three across; the three-across slot by default. */
  readonly sizes?: string;
}

export function CollectionCard({
  id,
  brand,
  name,
  href,
  summary,
  facts,
  colours,
  image,
  eager,
  state,
  sizes = SIZES_CARD_THREE,
}: CollectionCardProps): ReactElement {
  return (
    <article className={cx("ad-card", "ad-card--collection", state)}>
      <div className="ad-card__media">
        <Media image={image} ratio="4x5" eager={eager} sizes={sizes} />
        <SaveToggle item={cardItem("collection", { id, name, brand, href, image })} />
      </div>
      <div className="ad-card__body">
        <p className="ad-card__brand">{brand}</p>
        <h3 className="ad-card__name">
          <Link href={href}>{name}</Link>
        </h3>
        <p className="ad-card__desc">{summary}</p>
        <Facts facts={facts} />
        <SwatchStrip colours={colours} />
      </div>
    </article>
  );
}
