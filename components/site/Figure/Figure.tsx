// The captioned figure the site's pieces share (SITE_PLAN.md 3.5: M-7, M-9, M-10), as the system writes a figure under
// its composition (tpl.composition: figure, tpl.media, figcaption.ad-figcaption holding tpl.shown): the image in the
// system's media frame of the given ratio, then a caption that says what the photograph shows, by role (CLAUDE.md,
// Imagery): the image record's caption line, then its «Στη φωτογραφία» rows. A figure with neither has no caption. A
// missing image shows the system's dot grid and its label (Media).
import type { ReactElement } from "react";
import { Media, SIZES_FULL, SIZES_HALF, type MediaRatio } from "@/components/ds/Media";
import { Shown, type ShownItem } from "@/components/ds/Shown";
import type { ImageView } from "@/components/ds/types";

/** A photograph as a view gives it (SITE_PLAN.md 2.2, ImageRef): the image, its caption line and what it shows. */
export interface FigureView {
  /** The photograph, covering its frame from its position; null shows the system's placeholder. */
  readonly image: ImageView;
  /** The caption line, in the page's language. */
  readonly caption?: string;
  /** What the photograph shows, by role. */
  readonly shown?: readonly ShownItem[];
}

export interface FigureProps extends FigureView {
  readonly ratio: MediaRatio;
  /** A column class of the grid the figure sits in (.ad-span-7). */
  readonly className?: string;
  /** Loads the image at once: a photograph in the first view. */
  readonly eager?: boolean;
  /** The image's `sizes` (ds/Media/sizes.ts): the page's width for a wide figure, about half of it otherwise. */
  readonly sizes?: string;
}

export function Figure({ image, caption, shown = [], ratio, className, eager, sizes }: FigureProps): ReactElement {
  return (
    <figure className={className}>
      <Media image={image} ratio={ratio} eager={eager} sizes={sizes ?? (ratio === "wide" && className === undefined ? SIZES_FULL : SIZES_HALF)} />
      {caption || shown.length > 0 ? (
        <figcaption className="ad-figcaption">
          {caption ? <p className="ad-caption">{caption}</p> : null}
          <Shown items={shown} />
        </figcaption>
      ) : null}
    </figure>
  );
}
