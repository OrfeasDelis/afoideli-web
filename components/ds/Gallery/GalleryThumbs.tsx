// The gallery's thumbnails, as tpl.gallery writes them (30-accessibility.md: «thumbnails are buttons with
// aria-current»; bundle.css .ad-gallery__thumbs): a list of buttons, each named «Εικόνα 2 από 5: <alt text>», the
// current one carrying aria-current="true", which bundle.css outlines in ink and brightens. The images are decorative,
// since each button carries the name, and load lazily, as the template's do. Round 17, wave 4: each marks its button
// data-light for a large, light object on white (ContainedImage), which a contained gallery keeps unblended.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ariaFlag } from "@/components/ds/html";
import { SIZES_THUMB } from "@/components/ds/Media";
import { ContainedImage } from "@/components/ds/Media/ContainedImage";
import type { GalleryImage } from "./types";

export interface GalleryThumbsProps {
  readonly images: readonly GalleryImage[];
  /** The current image's index, from 0. */
  readonly current: number;
  /** Shows the image of a thumbnail, by its index (step 1.9). */
  readonly onSelect: (index: number) => void;
}

export function GalleryThumbs({ images, current, onSelect }: GalleryThumbsProps): ReactElement {
  const t = useTranslations("tpl.gallery");
  const total = String(images.length);
  return (
    <div className="ad-gallery__thumbs" role="list">
      {images.map(({ image }, index) => (
        <div role="listitem" key={index}>
          <button
            type="button"
            className="ad-gallery__thumb"
            aria-current={ariaFlag(index === current)}
            aria-label={t("imageLabel", { index: String(index + 1), total, alt: image.alt })}
            onClick={() => onSelect(index)}
          >
            <ContainedImage src={image.src} alt="" width={image.width} height={image.height} sizes={SIZES_THUMB} loading="lazy" />
          </button>
        </div>
      ))}
    </div>
  );
}
