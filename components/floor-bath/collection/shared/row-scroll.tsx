"use client";
// A row that scrolls sideways (round 15's row of photographs, PhotoRow.tsx; round 17, wave 6: the row of colour charts,
// fittings/ChartRow.tsx): its edges, read when the row is resized (the observer reports once on start) and when it scrolls;
// a step by most of its visible width, so the picture cut at the edge stays in sight, smooth only without reduced motion;
// and the two buttons that take it, which stay focusable at either end and say they are unavailable there (aria-disabled).
import { useEffect, useRef, useState, type ReactElement, type RefObject, type UIEvent } from "react";
import { IconButton } from "@/components/ui/Button";
import { useMediaQuery } from "@/components/floor-bath/useMediaQuery";
import { rowEdges, type RowEdges } from "./model";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** A button steps by most of the row's visible width, so the picture cut at the edge stays in sight. */
const STEP = 0.85;
const STILL: RowEdges = { overflows: false, atStart: true, atEnd: true };

const sameEdges = (a: RowEdges, b: RowEdges): boolean => a.overflows === b.overflows && a.atStart === b.atStart && a.atEnd === b.atEnd;

/** The state update that reads the row's edges now: the same state when nothing changed, so nothing renders again. */
const edgesOf =
  (element: HTMLElement) =>
  (now: RowEdges): RowEdges => {
    const next = rowEdges(element);
    return sameEdges(now, next) ? now : next;
  };

export interface ScrollRow {
  /** The row's scrolling element. */
  readonly row: RefObject<HTMLDivElement | null>;
  readonly edges: RowEdges;
  readonly onScroll: (event: UIEvent<HTMLDivElement>) => void;
  /** Steps the row by most of its visible width, one way or the other; nothing at the end it would leave. */
  readonly step: (direction: 1 | -1) => void;
}

export function useScrollRow(): ScrollRow {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<RowEdges>(STILL);
  const reduced = useMediaQuery(REDUCED_MOTION);
  useEffect(() => {
    const element = row.current;
    if (element === null || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => setEdges(edgesOf(element)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [row]);
  const step = (direction: 1 | -1): void => {
    const element = row.current;
    if (element === null || typeof element.scrollBy !== "function" || (direction < 0 ? edges.atStart : edges.atEnd)) return;
    element.scrollBy({ left: direction * element.clientWidth * STEP, behavior: reduced ? "auto" : "smooth" });
  };
  return { row, edges, onScroll: (event) => setEdges(edgesOf(event.currentTarget)), step };
}

export interface StepButtonsProps {
  readonly edges: RowEdges;
  readonly onStep: (direction: 1 | -1) => void;
  /** The buttons' names, for the pictures the row holds («Προηγούμενες φωτογραφίες»). */
  readonly previous: string;
  readonly next: string;
}

/** The two step buttons: at an end the button stays focusable and says it is unavailable (aria-disabled). */
export function StepButtons({ edges, onStep, previous, next }: StepButtonsProps): ReactElement {
  const unavailable = (atEnd: boolean) => (atEnd ? { "aria-disabled": "true" as const } : {});
  return (
    <div className="fb-tile-photos__nav">
      <IconButton icon="chevron-left" label={previous} behaviour={{ onClick: () => onStep(-1), ...unavailable(edges.atStart) }} />
      <IconButton icon="chevron-right" label={next} behaviour={{ onClick: () => onStep(1), ...unavailable(edges.atEnd) }} />
    </div>
  );
}
