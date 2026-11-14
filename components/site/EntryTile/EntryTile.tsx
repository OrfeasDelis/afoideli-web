// M-5 Entry tile (SITE_PLAN.md 3.5): the system card reduced to a 4:5 image, a name that links over the whole card and
// one line. No save toggle, facts or swatches. Five of them sit across on Home (.site-grid--five, deviation 2).
import Link from "next/link";
import type { ReactElement } from "react";
import { Media, SIZES_CARD_THREE } from "@/components/ds/Media";
import type { ImageView } from "@/components/ds/types";

export interface EntryTileProps {
  readonly href: string;
  readonly name: string;
  /** The one line under the name, in the page's language. */
  readonly line?: string;
  /** The photograph; null shows the system's placeholder. */
  readonly image: ImageView;
  readonly eager?: boolean;
}

export function EntryTile({ href, name, line, image, eager }: EntryTileProps): ReactElement {
  return (
    <article className="ad-card ad-card--model">
      <div className="ad-card__media">
        <Media image={image} ratio="4x5" eager={eager} sizes={SIZES_CARD_THREE} />
      </div>
      <div className="ad-card__body">
        <h3 className="ad-card__name">
          <Link href={href}>{name}</Link>
        </h3>
        {line ? <p className="ad-card__type">{line}</p> : null}
      </div>
    </article>
  );
}
