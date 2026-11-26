"use client";
// The system's gallery, tpl.gallery and bindGallery in bundle.js (Gallery README; 30-accessibility.md, keyboard table;
// bundle.css .ad-gallery): the model page's stage with its counter and previous and next buttons, the thumbnails, the
// caption listing what the image shows, and a polite live region, present from the start, that names each image the
// visitor moves to: «Εικόνα 2 από 5: <alt text>». The previous button wraps from the first image to the last and the
// next one back. ← and → step while the gallery has focus: on one of its buttons, or on the gallery itself, which a
// click on the stage focuses (tabindex -1, never a tab stop); with Alt, Ctrl or Meta the key is left to the browser,
// which may go back or forward with it. The README's Image order and captions are the view's: SITE_PLAN.md M-13 adds
// its stage modifiers through className.
import { useTranslations } from "next-intl";
import { useState, type KeyboardEvent, type ReactElement } from "react";
import { cx } from "@/components/ui/html";
import { Shown } from "@/components/ui/Shown";
import { GalleryStage } from "./GalleryStage";
import { GalleryThumbs } from "./GalleryThumbs";
import type { GalleryImage } from "./types";

export interface GalleryProps {
  /** The images, the model in context first (Gallery README, Image order); at least one. */
  readonly images: readonly GalleryImage[];
  /** A site modifier of the stage (SITE_PLAN.md M-13: site-gallery--wide, site-gallery--contain). */
  readonly className?: string;
  /**
   * The shown image's position when a client parent holds the choice, as a finish group linked to the gallery does
   * (SITE_PLAN.md 3.6, item 13). Left out, the gallery holds it, exactly as the system's does. When the parent moves
   * it, the gallery follows without announcing: the parent announces its own choice.
   */
  readonly current?: number;
  /** Told the position a visitor chooses inside the gallery (thumbnail, previous, next, arrow keys), wrapped into range. */
  readonly onCurrentChange?: (index: number) => void;
}

const STEPS: Readonly<Partial<Record<string, number>>> = { ArrowRight: 1, ArrowLeft: -1 };

/** The arrow key's step, or undefined for any other key and for a key the browser keeps (with Alt, Ctrl or Meta). */
function stepOf(event: KeyboardEvent<HTMLElement>): number | undefined {
  return event.altKey || event.ctrlKey || event.metaKey ? undefined : STEPS[event.key];
}

export function Gallery({ images, className, current: held, onCurrentChange }: GalleryProps): ReactElement {
  const t = useTranslations("tpl.gallery");
  const [own, setOwn] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const total = images.length;
  if (total === 0) throw new RangeError("A gallery shows at least one image");
  const current = held ?? own;
  if (!Number.isInteger(current) || current < 0 || current >= total) {
    throw new RangeError(`A gallery of ${total} images has no image at position ${current}`);
  }

  const show = (index: number): void => {
    const next = ((index % total) + total) % total;
    if (held === undefined) setOwn(next);
    onCurrentChange?.(next);
    setAnnouncement(t("imageLabel", { index: String(next + 1), total: String(total), alt: images[next].image.alt }));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = stepOf(event);
    if (step === undefined) return;
    event.preventDefault();
    show(current + step);
  };

  return (
    <div className={cx("ad-gallery", className)} tabIndex={-1} aria-roledescription={t("roleDescription")} onKeyDown={onKeyDown}>
      <GalleryStage
        image={images[current].image}
        position={current + 1}
        total={total}
        previous={{ onClick: () => show(current - 1) }}
        next={{ onClick: () => show(current + 1) }}
      />
      <GalleryThumbs images={images} current={current} onSelect={show} />
      <div className="ad-figcaption">
        <Shown items={images[current].shown ?? []} />
      </div>
      <p className="ad-sr" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
