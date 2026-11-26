// The system's media frame, tpl.media in bundle.js (bundle.css section 10): a frame of fixed ratio around one image,
// or, when the image is missing, the system's dot grid with «Εικόνα σε αναμονή» / "Image pending". The image is
// next/image with the file's intrinsic width and height (SITE_PLAN.md 4.1). next/image renders one bare <img>, so it
// is the frame's direct child, as `.ad-media > img` needs: bundle.css then sizes it to the frame (cover, or contained
// with the system's inset on stone). It loads lazily, as the template's images do, unless it is eager. Round 17, wave 3:
// a contained picture of a large, light object on white keeps its own white ground (ContainedImage, light-object.ts).
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { cx } from "@/components/ui/html";
import { Icon } from "@/components/ui/Icon";
import type { ImageView } from "@/components/ui/types";
import { ContainedImage } from "./ContainedImage";

/** 4:5 collection cards and portraits, 1:1 model cards and close-ups, 3:2 editorial, wide (4:5, 21:9 from 1024px). */
export type MediaRatio = "4x5" | "1x1" | "3x2" | "wide";

export interface MediaProps {
  /** The image, or null when it is missing. */
  readonly image: ImageView;
  readonly ratio: MediaRatio;
  /** Contains the image on stone, never cropped: isolated products and drawings (the system's media "isolated"). */
  readonly contain?: boolean;
  /** Loads the image at once, as the template's eager option: images in the first view. Otherwise it loads lazily. */
  readonly eager?: boolean;
  /**
   * next/image's `sizes`: the slot's width, so the browser picks a file that fits it (see sizes.ts). Without it, the window's
   * width up to the file's own (fileSizes, A-28): never a larger file than before, and a phone no longer takes the file's
   * full width for a frame of a third of it.
   */
  readonly sizes?: string;
}

/** The default `sizes` of a frame that names none: the window's width, at most the file's own width. */
export function fileSizes(width: number): string {
  return `(max-width: ${width}px) 100vw, ${width}px`;
}

export function Media({ image, ratio, contain = false, eager = false, sizes }: MediaProps): ReactElement {
  const t = useTranslations("ds");
  const frame = cx("ad-media", `ad-media--${ratio}`, contain && "ad-media--contain");
  if (!image?.src) {
    const label = t("imagePending");
    return (
      <div className={cx(frame, "ad-media--empty")} role="img" aria-label={label}>
        <span className="ad-media__msg">
          <Icon name="image" className="ad-icon--sm" />
          {label}
        </span>
      </div>
    );
  }
  const props = {
    src: image.src,
    alt: image.alt,
    width: image.width,
    height: image.height,
    sizes: sizes ?? fileSizes(image.width),
    loading: eager ? "eager" : "lazy",
    style: image.position ? { objectPosition: image.position } : undefined,
  } as const;
  // Round 17, wave 3: a contained picture marks its frame when it is a large, light object on white (ContainedImage).
  return <div className={frame}>{contain ? <ContainedImage {...props} /> : <Image {...props} alt={props.alt} />}</div>;
}
