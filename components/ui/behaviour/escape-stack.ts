"use client";
// The Escape stack: one Escape closes one layer, the innermost open one. Every layer (a drawer, a popover, a search
// query) registers while it is open, and one listener on the document hands Escape to the latest-opened layer whose
// element holds no other open layer. Nesting decides before opening order, so a search field and its drawer that open
// in the same render still clear the query first. (The original bundle.js closes the last open drawer, else every open
// popover, and lets search stop the event while its field holds a query.)
import { useEffect, useEffectEvent, type RefObject } from "react";

/** An open layer: its element, for nesting, and what Escape does to it. */
interface EscapeLayer {
  readonly element: RefObject<Element | null>;
  readonly onEscape: () => void;
}

export interface EscapeLayerOptions {
  /** Whether the layer is open now: a drawer while shown, a search field while it holds a query. */
  readonly active: boolean;
  /** The layer's element. A layer inside another open layer's element is closed first. */
  readonly ref: RefObject<Element | null>;
  /** Closes the layer (or clears the query). */
  readonly onEscape: () => void;
}

/** Open layers, oldest first. Only the browser changes this, from effects. */
let layers: readonly EscapeLayer[] = [];

function holds(outer: EscapeLayer, inner: EscapeLayer): boolean {
  const outerElement = outer.element.current;
  const innerElement = inner.element.current;
  return outerElement !== null && innerElement !== null && outerElement !== innerElement && outerElement.contains(innerElement);
}

/** The layer Escape closes: the latest opened among the layers whose element holds no other open layer. */
function innermost(open: readonly EscapeLayer[]): EscapeLayer | undefined {
  return [...open].reverse().find((layer) => !open.some((other) => holds(layer, other)));
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
  const layer = innermost(layers);
  if (layer === undefined) return;
  event.preventDefault();
  layer.onEscape();
}

/** Opens a layer; the returned function closes it. The document listener exists only while a layer is open. */
function pushLayer(layer: EscapeLayer): () => void {
  if (layers.length === 0) document.addEventListener("keydown", onKeyDown);
  layers = [...layers, layer];
  return () => {
    layers = layers.filter((entry) => entry !== layer);
    if (layers.length === 0) document.removeEventListener("keydown", onKeyDown);
  };
}

/** Makes an element an Escape layer while `active` is true. */
export function useEscapeLayer({ active, ref, onEscape }: EscapeLayerOptions): void {
  const escape = useEffectEvent(onEscape);
  useEffect(() => {
    if (!active) return undefined;
    return pushLayer({ element: ref, onEscape: () => escape() });
  }, [active, ref]);
}
