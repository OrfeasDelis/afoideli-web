// The system's model card, tpl.modelCard in bundle.js (ModelCard README; bundle.css section 11): one model, decor or
// piece in a listing, in a square frame with the save toggle over its corner. An isolated product or a drawing is
// contained on stone and never cropped; a context photograph covers the frame. Below it come the brand and what the
// model belongs to («Kronos · Kover Bathroom»), the model's name as the card's one link, its function line, the
// distinguishing facts and, when the source does not give availability, a neutral status line with the info icon. The
// card is a server component; its save toggle is the client SaveToggle (step 1.9), which saves the model with its page
// and image and renders unsaved until the saved list is read after the page loads.
import Link from "next/link";
import type { ReactElement } from "react";
import { Facts } from "@/components/ui/Facts";
import { cx } from "@/components/ui/html";
import { Icon } from "@/components/ui/Icon";
import { Media, SIZES_CARD_MODEL } from "@/components/ui/Media";
import { cardItem, SaveToggle } from "@/components/ui/SaveButton";
import type { ImageMode, ImageView, PreviewState } from "@/components/ui/types";

export interface ModelCardProps {
  /** The model's id: the saved list's key (SITE_PLAN.md 1.3, Ids). */
  readonly id: string;
  /** The manufacturer's name, as it writes it. */
  readonly brand: string;
  /** What the model belongs to, by name: its collection, or the system's programme. It follows the brand. */
  readonly collection?: string;
  /** The model's name, exactly as the manufacturer writes it: the card's one link, and the save label's item. */
  readonly name: string;
  /** The product page's final address. */
  readonly href: string;
  /** The function line, what the model is and how it is installed, in the page's language. */
  readonly type: string;
  /** The facts that tell the model apart, as the source states them; none leaves the line out. */
  readonly facts?: readonly string[];
  /** A neutral line for availability the source does not give, in the page's language; never «εξαντλημένο». */
  readonly status?: string;
  /** The square card image, or null when it is missing. Without alt text, the model's name names it. */
  readonly image: ImageView;
  readonly imageMode: ImageMode;
  readonly state?: PreviewState;
  /**
   * A prototype addition (round 15): the level of the name's heading, where the cards stand under a heading of their own
   * (the fittings page's groups, h3, put their products at h4). The system's h3 by default.
   */
  readonly headingLevel?: 3 | 4;
  /** A prototype addition (round 15, review): next/image's `sizes` for a grid that is not the system's; the model card's slot by default. */
  readonly sizes?: string;
}

/** The image with the model's name as its alt text when it has none, as the template names it: never decorative. */
function namedImage(image: ImageView, name: string): ImageView {
  return image && image.alt === "" ? { ...image, alt: name } : image;
}

export function ModelCard({
  id,
  brand,
  collection,
  name,
  href,
  type,
  facts = [],
  status,
  image,
  imageMode,
  state,
  headingLevel = 3,
  sizes = SIZES_CARD_MODEL,
}: ModelCardProps): ReactElement {
  const Name = headingLevel === 4 ? "h4" : "h3";
  return (
    <article className={cx("ad-card", "ad-card--model", state)}>
      <div className="ad-card__media">
        <Media image={namedImage(image, name)} ratio="1x1" contain={imageMode === "isolated"} sizes={sizes} />
        <SaveToggle item={cardItem("model", { id, name, brand, href, image })} />
      </div>
      <div className="ad-card__body">
        <p className="ad-card__brand">{collection ? `${brand} · ${collection}` : brand}</p>
        <Name className="ad-card__name">
          <Link href={href}>{name}</Link>
        </Name>
        <p className="ad-card__type">{type}</p>
        <Facts facts={facts} />
        {status ? (
          <p className="ad-status">
            <Icon name="info" className="ad-icon--sm" />
            <span>{status}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
