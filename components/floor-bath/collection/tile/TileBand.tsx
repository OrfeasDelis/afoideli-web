// The tile page's band (round 15): one landscape photograph to the window's edges, 3:2 and the system's wide frame
// (21:9) from 1051px, its caption in the page's column (collection-tile.css, .fb-tile-band).
import type { ReactElement } from "react";
import { SIZES_FULL } from "@/components/ds/Media";
import type { ImageView } from "@/lib/content";
import { CollectionFigure } from "../shared/CollectionFigure";

/** One landscape photograph across the window (tilePhotos chooses it only when a wide crop keeps most of it). */
export function TileBand({ image }: { readonly image: ImageView }): ReactElement {
  return <CollectionFigure image={image} ratio="3x2" sizes={SIZES_FULL} className="fb-tile-band" />;
}
