"use client";
// The head's photographs as one stage: the Gallery component (stage, counter, previous and next, thumbnails, the «Στη
// φωτογραφία» rows, the polite announcement; ← and → step while it has focus), held here so that the caption the record
// gives the photograph shown follows the choice.
import { useState, type ReactElement } from "react";
import { Gallery } from "@/components/ui/Gallery";
import type { GalleryImage } from "@/components/ui/Gallery/types";

export interface StageImage extends GalleryImage {
  /** The record's caption of the photograph, when it gives one. */
  readonly caption?: string;
}

export function HeadGallery({ images }: { readonly images: readonly StageImage[] }): ReactElement {
  const [current, setCurrent] = useState(0);
  const caption = images[current]?.caption;
  return (
    <div className="fb-collection-stage">
      <Gallery images={images} className="fb-collection-gallery" current={current} onCurrentChange={setCurrent} />
      {caption === undefined || caption === "" ? null : <p className="fb-collection-caption">{caption}</p>}
    </div>
  );
}
