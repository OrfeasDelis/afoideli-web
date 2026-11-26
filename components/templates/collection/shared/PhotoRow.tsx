"use client";
// A collection page's photographs (round 15), after the tile reference's «Gallery»: the photographs no other part of the
// page holds (the tile layout's tilePhotos, the fittings layout's fittingsPhotos), as one sideways row or as a grid, at
// the visitor's choice; its styles are collection-tile.css's .fb-tile-photos. The choice is the system's segmented
// control, a radio group with a roving tabindex (the arrow keys move and choose); the chosen view is filled in ink, a cue
// of shape, not of colour alone. The row is a labelled region the keyboard can scroll (tabindex 0), with scroll snapping
// and two buttons that step by most of its visible width, marked unavailable at either end and left out while nothing
// overflows; scrolling is smooth only without reduced motion. Each photograph names what it shows. No autoplay, no drag
// and no zoom: the site has no lightbox. (components/site/Rail, which Home used in round 12, was removed in round 13.)
import { useTranslations } from "next-intl";
import { useState, type ReactElement } from "react";
import { useRovingRadioGroup } from "@/components/ui/behaviour";
import { countLabel } from "@/components/site/count-label";
import { unitOf } from "@/components/site/i18n";
import { minWidth, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { ImageView } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { CollectionFigure } from "./CollectionFigure";
import { StepButtons, useScrollRow } from "./row-scroll";

type PhotoView = "row" | "grid";

/** The two views, each named by its key in site.collection.photoRow. */
const VIEWS: readonly { readonly id: PhotoView; readonly key: string }[] = [
  { id: "row", key: "row" },
  { id: "grid", key: "grid" },
];
/** A photograph's slot: about a third of the window from 1051px, nearly half to 760px, most of a phone's width. */
const PHOTO_SIZES = sizes([[minWidth(WIDE_UP), "34vw"], [minWidth(PHONE_UP), "46vw"]], "80vw");

const isView = (value: string): value is PhotoView => VIEWS.some((view) => view.id === value);

export function PhotoRow({ images }: { readonly images: readonly ImageView[] }): ReactElement {
  const t = useTranslations("site.collection.photoRow");
  const common = useTranslations("site.common");
  const units = useTranslations("site.units");
  const [view, setView] = useState<PhotoView>("row");
  const choice = useRovingRadioGroup({
    options: VIEWS.map((entry) => ({ value: entry.id })),
    value: view,
    onValueChange: (value) => {
      if (isView(value)) setView(value);
    },
  });
  const { row, edges, onScroll, step } = useScrollRow();
  const grid = view === "grid";
  return (
    <CollectionSection
      id="photos"
      kicker={countLabel(images.length, unitOf(units, "photos"))}
      title={common("photos")}
      className={grid ? "fb-tile-photos fb-tile-photos--grid" : "fb-tile-photos"}
      bleed
    >
      <div className="shell fb-tile-photos__tools">
        <div className="ad-segmented" aria-label={t("view")} {...choice.groupProps}>
          {VIEWS.map((entry) => (
            <button key={entry.id} type="button" {...choice.radioProps(entry.id)}>
              {t(entry.key)}
            </button>
          ))}
        </div>
        {grid || !edges.overflows ? null : <StepButtons edges={edges} onStep={step} previous={t("previous")} next={t("next")} />}
      </div>
      {/* A region the keyboard can scroll while it is a row; as a grid it is a plain list in the section, which its heading
          already names «Φωτογραφίες»: the row has a name of its own. */}
      <div ref={row} className="fb-tile-photos__viewport" {...(grid ? {} : { role: "region", "aria-label": t("label"), tabIndex: 0 })} onScroll={onScroll}>
        <ul className="fb-tile-photos__list">
          {images.map((image) => (
            <li key={image.src} className="fb-tile-photos__item">
              <CollectionFigure image={image} ratio="4x5" sizes={PHOTO_SIZES} />
            </li>
          ))}
        </ul>
      </div>
    </CollectionSection>
  );
}
