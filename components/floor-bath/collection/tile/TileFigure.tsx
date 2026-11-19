// A photograph of the tile page in a frame of the system's ratio, with what it shows under it: the record's caption and
// the «Στη φωτογραφία» rows, by role (round 15). The about split and the row of photographs take it; the band is one
// landscape photograph to the window's edges, 3:2 and the system's wide frame (21:9) from 1051px, its caption in the
// page's column. A photograph covers its frame from the position the record gives; no motion, no fixed background.
import type { ReactElement } from "react";
import { Media, SIZES_FULL, type MediaRatio } from "@/components/ds/Media";
import { Shown } from "@/components/ds/Shown";
import type { ImageView } from "@/lib/content";

export interface TileFigureProps {
  readonly image: ImageView;
  readonly ratio: MediaRatio;
  /** next/image's `sizes`: the slot's width. */
  readonly sizes: string;
  readonly className?: string;
}

export function TileFigure({ image, ratio, sizes, className }: TileFigureProps): ReactElement {
  const shown = image.shown ?? [];
  return (
    <figure className={className === undefined ? "fb-tile-figure" : `fb-tile-figure ${className}`}>
      <Media image={image} ratio={ratio} sizes={sizes} />
      {image.caption === undefined && shown.length === 0 ? null : (
        <figcaption className="fb-tile-figure__caption">
          {image.caption === undefined ? null : <p className="fb-collection-caption">{image.caption}</p>}
          <Shown items={shown} />
        </figcaption>
      )}
    </figure>
  );
}

/** One landscape photograph across the window (tilePhotos chooses it only when a wide crop keeps most of it). */
export function TileBand({ image }: { readonly image: ImageView }): ReactElement {
  return <TileFigure image={image} ratio="3x2" sizes={SIZES_FULL} className="fb-tile-band" />;
}
