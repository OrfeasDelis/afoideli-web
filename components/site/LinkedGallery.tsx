"use client";
// The system's gallery with its choice held by the page's FinishLinkProvider (SITE_PLAN.md 3.6, item 13): a finish
// chosen on the swatch group moves the stage here, and a thumbnail chosen here selects the finish it shows. The gallery
// itself is the system's, unchanged; M-13's modifiers arrive through className.
import type { ReactElement } from "react";
import { Gallery } from "@/components/ds/Gallery";
import type { GalleryImage } from "@/components/ds/Gallery/types";
import { useFinishLink } from "./FinishLink";

export interface LinkedGalleryProps {
  /** The product's photographs, at least one, in the record's order: a finish's `image` is a position in this list. */
  readonly images: readonly GalleryImage[];
  /** A site modifier of the stage (SITE_PLAN.md M-13: site-gallery--wide, site-gallery--contain). */
  readonly className?: string;
}

export function LinkedGallery({ images, className }: LinkedGalleryProps): ReactElement {
  const { link, chooseImage } = useFinishLink();
  return <Gallery images={images} className={className} current={link.image} onCurrentChange={chooseImage} />;
}
