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
import { useEffect, useRef, useState, type ReactElement, type RefObject, type UIEvent } from "react";
import { useRovingRadioGroup } from "@/components/ds/behaviour";
import { IconButton } from "@/components/ds/Button";
import { useMediaQuery } from "@/components/floor-bath/useMediaQuery";
import { countLabel } from "@/components/prototype/count-label";
import { unitOf } from "@/components/site/i18n";
import type { ImageView } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { CollectionFigure } from "./CollectionFigure";
import { rowEdges, type RowEdges } from "./model";

type PhotoView = "row" | "grid";

/** The two views, each named by its key in site.collection.photoRow. */
const VIEWS: readonly { readonly id: PhotoView; readonly key: string }[] = [
  { id: "row", key: "row" },
  { id: "grid", key: "grid" },
];
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** A photograph's slot: about a third of the window from 1051px, nearly half to 760px, most of a phone's width. */
const PHOTO_SIZES = "(min-width: 1051px) 34vw, (min-width: 761px) 46vw, 80vw";
/** A button steps by most of the row's visible width, so the photograph cut at the edge stays in sight. */
const STEP = 0.85;
const STILL: RowEdges = { overflows: false, atStart: true, atEnd: true };

const isView = (value: string): value is PhotoView => VIEWS.some((view) => view.id === value);
const sameEdges = (a: RowEdges, b: RowEdges): boolean => a.overflows === b.overflows && a.atStart === b.atStart && a.atEnd === b.atEnd;

/** The state update that reads the row's edges now: the same state when nothing changed, so nothing renders again. */
const edgesOf =
  (element: HTMLElement) =>
  (now: RowEdges): RowEdges => {
    const next = rowEdges(element);
    return sameEdges(now, next) ? now : next;
  };

/** The row's edges, read when it is resized (the observer reports once on start) and when it scrolls. */
function useRowEdges(row: RefObject<HTMLDivElement | null>): { readonly edges: RowEdges; readonly onScroll: (event: UIEvent<HTMLDivElement>) => void } {
  const [edges, setEdges] = useState<RowEdges>(STILL);
  useEffect(() => {
    const element = row.current;
    if (element === null || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => setEdges(edgesOf(element)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [row]);
  return { edges, onScroll: (event) => setEdges(edgesOf(event.currentTarget)) };
}

interface StepButtonsProps {
  readonly edges: RowEdges;
  readonly onStep: (direction: 1 | -1) => void;
}

/** «Προηγούμενες» and «Επόμενες»: at an end the button stays focusable and says it is unavailable (aria-disabled). */
function StepButtons({ edges, onStep }: StepButtonsProps): ReactElement {
  const t = useTranslations("site.collection.photoRow");
  const unavailable = (atEnd: boolean) => (atEnd ? { "aria-disabled": "true" as const } : {});
  return (
    <div className="fb-tile-photos__nav">
      <IconButton icon="chevron-left" label={t("previous")} behaviour={{ onClick: () => onStep(-1), ...unavailable(edges.atStart) }} />
      <IconButton icon="chevron-right" label={t("next")} behaviour={{ onClick: () => onStep(1), ...unavailable(edges.atEnd) }} />
    </div>
  );
}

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
  const row = useRef<HTMLDivElement>(null);
  const { edges, onScroll } = useRowEdges(row);
  const reduced = useMediaQuery(REDUCED_MOTION);
  const grid = view === "grid";
  const step = (direction: 1 | -1): void => {
    const element = row.current;
    if (element === null || typeof element.scrollBy !== "function" || (direction < 0 ? edges.atStart : edges.atEnd)) return;
    element.scrollBy({ left: direction * element.clientWidth * STEP, behavior: reduced ? "auto" : "smooth" });
  };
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
        {grid || !edges.overflows ? null : <StepButtons edges={edges} onStep={step} />}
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
