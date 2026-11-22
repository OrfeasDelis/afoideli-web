"use client";
// The sheet's photograph stage, in the editorial frame: the system's placeholder when no photograph has a file; one
// photograph in its frame with its caption; or the system's gallery (stage, counter, previous and next, thumbnails that
// are buttons with aria-current, ← and → while it has focus, the polite announcement) with the record's caption of the
// photograph shown under it. The gallery's choice is the page's shared selection (FinishLinkProvider), so a finish
// chosen in the panel shows its photograph here. An isolated product or a drawing is contained, never cropped.
import type { ReactElement } from "react";
import { Gallery } from "@/components/ds/Gallery";
import { cx } from "@/components/ds/html";
import { Media, SIZES_HALF } from "@/components/ds/Media";
import { Shown } from "@/components/ds/Shown";
import { useFinishLink } from "@/components/site/FinishLink";
import type { StagePicture } from "./model";

export interface SheetStageProps {
  /** The photographs that have a file, in the record's order; a finish's photograph is a position in this list. */
  readonly pictures: readonly StagePicture[];
  /** The record shows an isolated product or a drawing: contained on the ground, never cropped. */
  readonly contain: boolean;
  /** The one picture's frame (stageFrame): the editorial 3:2, or the square frame for an upright drawing (round 17, wave 5). */
  readonly ratio?: "3x2" | "1x1";
}

function Caption({ text }: { readonly text: string | undefined }): ReactElement | null {
  return text === undefined ? null : <p className="fb-product-caption">{text}</p>;
}

export function SheetStage({ pictures, contain, ratio = "3x2" }: SheetStageProps): ReactElement {
  const { link, chooseImage } = useFinishLink();
  const [first] = pictures;
  if (first === undefined) return <Media image={null} ratio="3x2" />;
  if (pictures.length === 1) {
    const shown = first.shown ?? [];
    return (
      <figure className="fb-product-figure">
        <Media image={first.image} ratio={ratio} contain={contain} eager sizes={SIZES_HALF} />
        {first.caption === undefined && shown.length === 0 ? null : (
          <figcaption>
            <Caption text={first.caption} />
            <Shown items={shown} />
          </figcaption>
        )}
      </figure>
    );
  }
  return (
    <>
      <Gallery images={pictures} className={cx("fb-product-gallery", contain && "site-gallery--contain")} current={link.image} onCurrentChange={chooseImage} />
      <Caption text={pictures[link.image]?.caption} />
    </>
  );
}
