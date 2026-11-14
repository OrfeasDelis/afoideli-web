"use client";
// The Rail (round 12, the Home page after the reference's rows of cards): one row of cards that scrolls sideways, with
// scroll snapping, so that the cut-off card at the right edge shows there is more. It is a labelled region the keyboard
// can reach (tabindex 0, the system's focus ring), its links stay reachable by Tab. Two icon buttons, «Προηγούμενα» and
// «Επόμενα», each naming the row, sit centred above it; each scrolls by about the row's visible width and is disabled
// (the native attribute) at its end. Both are left out while the row does not overflow. Scrolling is smooth only when the
// visitor has not asked for reduced motion. No autoplay, no drag, no library.
//
// jsdom has no layout, so what the row measures is read through `measure`, which a test replaces.
import { Children, useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { IconButton } from "@/components/ds/Button";
import { useReducedMotion } from "@/components/site/use-reduced-motion";

/** What the row reports of itself. */
export interface RailMeasure {
  readonly scrollLeft: number;
  readonly clientWidth: number;
  readonly scrollWidth: number;
}

export interface RailProps {
  /** The region's name and the row's name in the buttons' labels, in the page's language. */
  readonly label: string;
  /** tile: 1.5, 2.5 and 4.5 items across (below 600px, from 600px, from 1024px); card: 1.25, 2.25 and 3.25. */
  readonly size: "tile" | "card";
  /** One card each; each is wrapped in a list item. */
  readonly children: ReactNode;
  /** Reads the row; the browser's own measure unless a test gives one. */
  readonly measure?: (row: HTMLElement) => RailMeasure;
}

interface RailState {
  readonly overflows: boolean;
  readonly atStart: boolean;
  readonly atEnd: boolean;
}

/** Rounding in the browser's scroll positions leaves a pixel or so at either end. */
const EDGE_TOLERANCE = 1;
const INITIAL: RailState = { overflows: false, atStart: true, atEnd: true };

const browserMeasure = ({ scrollLeft, clientWidth, scrollWidth }: HTMLElement): RailMeasure => ({ scrollLeft, clientWidth, scrollWidth });

function stateOf({ scrollLeft, clientWidth, scrollWidth }: RailMeasure): RailState {
  return {
    overflows: scrollWidth > clientWidth + EDGE_TOLERANCE,
    atStart: scrollLeft <= EDGE_TOLERANCE,
    atEnd: scrollLeft + clientWidth >= scrollWidth - EDGE_TOLERANCE,
  };
}

const same = (a: RailState, b: RailState): boolean => a.overflows === b.overflows && a.atStart === b.atStart && a.atEnd === b.atEnd;

export function Rail({ label, size, children, measure = browserMeasure }: RailProps): ReactElement {
  const row = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RailState>(INITIAL);
  const reduced = useReducedMotion();

  const update = useCallback(() => {
    const element = row.current;
    if (element === null) return;
    const next = stateOf(measure(element));
    setState((now) => (same(now, next) ? now : next));
  }, [measure]);

  useEffect(() => {
    update();
    const element = row.current;
    if (element === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [update]);

  const go = (direction: 1 | -1): void => {
    const element = row.current;
    if (element === null || typeof element.scrollBy !== "function") return;
    element.scrollBy({ left: direction * measure(element).clientWidth, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className={`site-rail site-rail--${size}`}>
      {state.overflows ? (
        <div className="site-rail__nav">
          <IconButton icon="chevron-left" label={`Προηγούμενα: ${label}`} disabled={state.atStart} behaviour={{ onClick: () => go(-1) }} />
          <IconButton icon="chevron-right" label={`Επόμενα: ${label}`} disabled={state.atEnd} behaviour={{ onClick: () => go(1) }} />
        </div>
      ) : null}
      <div ref={row} className="site-rail__row" role="region" aria-label={label} tabIndex={0} onScroll={update}>
        <ul className="site-rail__list">
          {Children.map(children, (child) => (
            <li className="site-rail__item">{child}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
