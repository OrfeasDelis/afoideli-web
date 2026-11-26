// The fittings page's opener (round 15), after the reference's first view: the record's hero photograph across the
// window, edge to edge, with no word and no control on it; only a hero that frame suits, landscape and wide enough
// (fittingsPhotos, openerShape), opens the page. The name and the actions follow it, in the head on the page's
// own ground, so nothing needs a band over the photograph (CLAUDE.md, Imagery). The frame is the system's editorial
// ratio, and its wide ratio from 1051px (collection-fittings.css), so a landscape hero keeps the products it shows; a hero
// wider than 3:2 keeps its own shape below 1051px (heroKeepsShape), so the 3:2 frame cuts nothing at its sides. What the
// hero shows, by role, is named under it in the page's column. The header stays the site's sticky one, as on every page
// but Home.
import Image from "next/image";
import type { ReactElement } from "react";
import { Shown } from "@/components/ui/Shown";
import type { ImageView } from "@/lib/content";
import { heroRatio, heroWidth } from "../shared/hero-ratio";
import { heroKeepsShape } from "./model";

export function FittingsOpener({ image }: { readonly image: ImageView }): ReactElement {
  const shown = image.shown ?? [];
  return (
    <figure className="fb-fit-opener">
      <div className="fb-fit-opener__media" style={{ ...(heroKeepsShape(image) ? heroRatio(image) : {}), ...heroWidth(image) }}>
        <Image src={image.src} alt={image.alt} fill preload sizes="100vw" style={image.position === undefined ? undefined : { objectPosition: image.position }} />
      </div>
      {image.caption === undefined && shown.length === 0 ? null : (
        <figcaption className="shell fb-fit-opener__shown">
          {image.caption === undefined ? null : <p className="fb-collection-caption">{image.caption}</p>}
          <Shown items={shown} />
        </figcaption>
      )}
    </figure>
  );
}
