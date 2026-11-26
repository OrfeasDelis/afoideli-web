"use client";
// A contained picture (round 17, wave 3; the product sheet's gallery stage and thumbnails, wave 4): next/image, which
// marks its frame (its parent element) once it has loaded: data-light when it is a large, light object on a white ground
// (light-object.ts), so that the stylesheet keeps its own white ground instead of multiplying it onto the stone; and,
// since wave 5, data-cutout and data-ground, the cut-out test's two marks (D-14), so that a light piece that is a cut-out
// for certain, and a picture with plain corners beside one, lie on the stone as one set (containedMarks). Every other
// contained picture keeps the system's multiply. A picture the browser cannot read (an error, a foreign origin) is left
// as the system draws it.
import Image, { type ImageProps } from "next/image";
import { useCallback, useEffect, useRef, type ReactElement } from "react";
import { containedMarks } from "./light-object";

/** The light-object rule's drawing, and the cut-out test's, the size swatch chips are judged at. */
const PROBE = 48;
const CUT_PROBE = 24;

/** The whole picture drawn into a square of `size` pixels, as RGBA bytes. */
function drawn(img: HTMLImageElement, size: number): { readonly data: Uint8ClampedArray; readonly size: number } | null {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) return null;
  context.drawImage(img, 0, 0, size, size);
  return { data: context.getImageData(0, 0, size, size).data, size };
}

function mark(img: HTMLImageElement): void {
  const frame = img.parentElement;
  if (frame === null || img.naturalWidth === 0) return;
  try {
    const light = drawn(img, PROBE);
    const cut = drawn(img, CUT_PROBE);
    if (light === null || cut === null) return;
    const marks = containedMarks(light, cut);
    frame.toggleAttribute("data-light", marks.light);
    frame.toggleAttribute("data-cutout", marks.cutout);
    frame.toggleAttribute("data-ground", marks.ground);
  } catch {
    // A tainted canvas or no 2D context: the frame stays as the system draws it.
  }
}

export function ContainedImage(props: ImageProps): ReactElement {
  const ref = useRef<HTMLImageElement>(null);
  const onLoad = useCallback((event: { readonly currentTarget: HTMLImageElement }) => mark(event.currentTarget), []);
  // A picture already loaded before hydration fires no load event.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) mark(img);
  }, [props.src]);
  return <Image ref={ref} {...props} alt={props.alt} onLoad={onLoad} />;
}
