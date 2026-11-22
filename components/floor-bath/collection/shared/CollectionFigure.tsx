// A photograph of a collection page in a frame of the system's ratio, with what it shows under it: the record's caption
// and the «Στη φωτογραφία» rows, by role (round 15). The tile layout's about split and band, the row of photographs and
// the fittings layout's head take it (its styles are collection-tile.css's .fb-tile-figure). A photograph covers its
// frame from the position the record gives; no motion, no fixed background.
import type { ReactElement } from "react";
import { Media, type MediaRatio } from "@/components/ds/Media";
import { Shown } from "@/components/ds/Shown";
import type { ImageView } from "@/lib/content";

export interface CollectionFigureProps {
  readonly image: ImageView;
  readonly ratio: MediaRatio;
  /** next/image's `sizes`: the slot's width. */
  readonly sizes: string;
  readonly className?: string;
  /** Loads the photograph at once, as the system's Media does for the first view; lazily otherwise. */
  readonly eager?: boolean;
  /** Round 17, wave 6: contains the picture whole with the system's inset, never cut (a colour chart, fittings/ChartRow.tsx). */
  readonly contain?: boolean;
  /**
   * Round 17, wave 8: the picture is a plain link (a colour chart's own file, which the browser opens at its size), named by
   * `label`; the caption stays outside it.
   */
  readonly link?: { readonly href: string; readonly label: string };
}

export function CollectionFigure({ image, ratio, sizes, className, eager, contain = false, link }: CollectionFigureProps): ReactElement {
  const shown = image.shown ?? [];
  const media = <Media image={image} ratio={ratio} sizes={sizes} eager={eager} contain={contain} />;
  return (
    <figure className={className === undefined ? "fb-tile-figure" : `fb-tile-figure ${className}`}>
      {link === undefined ? (
        media
      ) : (
        <a className="fb-tile-figure__link" href={link.href} aria-label={link.label}>
          {media}
        </a>
      )}
      {image.caption === undefined && shown.length === 0 ? null : (
        <figcaption className="fb-tile-figure__caption">
          {image.caption === undefined ? null : <p className="fb-collection-caption">{image.caption}</p>}
          <Shown items={shown} />
        </figcaption>
      )}
    </figure>
  );
}
