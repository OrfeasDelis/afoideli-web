"use client";
// The trim test's place in the page (Family.renders "wide": bathroom furniture): around a grid of isolated renders
// standing in the editorial frame, or a piece's photograph stage, it reads each contained picture once it has loaded
// (those folded behind «Εμφάνιση όλων» when they load, and each photograph the stage moves to) and marks the picture
// data-trim when only its own ground would be trimmed (trim.ts), with the zoom it may take (--fb-trim-zoom); the
// stylesheet then lets it cover its frame, that much larger about its centre. A picture on a plain ground that a
// covering frame would crop (a model's dimensioned drawing in a stage of room photographs, Zebis Smile's) is marked
// data-contain, and contained. A photograph, a picture it cannot read, or one that fails the test, stays as its frame
// draws it. It adds no box of its own to the layout (display: contents) and nothing to what assistive technology reads.
import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { onPlainGround, trimZoom } from "./trim";

/** The side of the small square the picture is drawn into to be read: fine enough to see a thin edge of the product. */
const PROBE = 96;
/** The contained pictures the test reads: a card's, and the stage's. */
const FRAMES = ".ad-media--contain, .ad-gallery__stage";

function mark(img: HTMLImageElement, ratio: number): void {
  if (img.naturalWidth === 0 || img.parentElement?.matches(FRAMES) !== true) return;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = PROBE;
    canvas.height = PROBE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) return;
    context.drawImage(img, 0, 0, PROBE, PROBE);
    const { data } = context.getImageData(0, 0, PROBE, PROBE);
    const square = { data, size: PROBE };
    const zoom = trimZoom(square, { width: img.naturalWidth, height: img.naturalHeight }, ratio);
    // The trim takes its place at once: a card's picture eases its transform for the hover zoom, and a picture growing
    // by itself as it loads would be motion that confirms no state, which the design rules forbid. The hover keeps its
    // easing after.
    img.style.transition = "none";
    img.toggleAttribute("data-trim", zoom !== null);
    img.toggleAttribute("data-contain", zoom === null && onPlainGround(square));
    if (zoom === null) img.style.removeProperty("--fb-trim-zoom");
    else img.style.setProperty("--fb-trim-zoom", String(zoom));
    void img.offsetWidth;
    requestAnimationFrame(() => img.style.removeProperty("transition"));
  } catch {
    // A tainted canvas or no 2D context: the picture stays contained.
  }
}

export interface TrimProbeProps {
  /** The frame's width to its height (3 / 2, the editorial frame). */
  readonly ratio: number;
  readonly children: ReactNode;
}

export function TrimProbe({ ratio, children }: TrimProbeProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (element === null) return undefined;
    // A picture's load does not bubble: the probe listens as it goes down, so it hears every picture inside it, those that
    // load later included, and a stage's next photograph in the same element.
    const onLoad = (event: Event): void => {
      if (event.target instanceof HTMLImageElement) mark(event.target, ratio);
    };
    element.addEventListener("load", onLoad, true);
    // A picture already loaded before hydration fires no load event.
    for (const img of element.querySelectorAll<HTMLImageElement>("img")) if (img.complete) mark(img, ratio);
    return () => element.removeEventListener("load", onLoad, true);
  }, [ratio]);
  return (
    <div ref={root} className="fb-fit-trim">
      {children}
    </div>
  );
}
