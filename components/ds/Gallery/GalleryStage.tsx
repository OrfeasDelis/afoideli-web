// The gallery's stage, as tpl.gallery writes it (Gallery README; bundle.css .ad-gallery__stage): the image shown,
// covering the system's 4:5 frame from its position; its number of the total, «2 / 5», in tabular figures and hidden
// from assistive technology, which hears the announcement instead; and the previous and next buttons over the lower
// right corner. The image is next/image, loaded at once since the stage opens the product page; it stays one element
// while the gallery steps, so the browser keeps showing it until the next file has loaded. Round 17, wave 4: it marks the
// stage data-light for a large, light object on white (ContainedImage), which a contained gallery keeps unblended.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { IconButton } from "@/components/ds/Button";
import { SIZES_FULL } from "@/components/ds/Media";
import { ContainedImage } from "@/components/ds/Media/ContainedImage";
import type { ButtonBehaviour } from "@/components/ds/types";
import type { GalleryImage } from "./types";

export interface GalleryStageProps {
  readonly image: GalleryImage["image"];
  /** The image's number, from 1. */
  readonly position: number;
  readonly total: number;
  /** What the gallery's buttons do (step 1.9). */
  readonly previous?: ButtonBehaviour;
  readonly next?: ButtonBehaviour;
}

export function GalleryStage({ image, position, total, previous, next }: GalleryStageProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <div className="ad-gallery__stage">
      <ContainedImage
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={SIZES_FULL}
        loading="eager"
        style={image.position ? { objectPosition: image.position } : undefined}
      />
      <span className="ad-gallery__counter" aria-hidden="true">
        {`${position} / ${total}`}
      </span>
      <div className="ad-gallery__nav">
        <IconButton icon="chevron-left" label={t("prev")} behaviour={previous} />
        <IconButton icon="chevron-right" label={t("next")} behaviour={next} />
      </div>
    </div>
  );
}
