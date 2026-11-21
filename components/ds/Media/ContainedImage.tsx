"use client";
// A contained picture (round 17, wave 3; the product sheet's gallery stage and thumbnails, wave 4): next/image, which
// marks its frame (its parent element) data-light once it has loaded
// when it is a large, light object on a white ground (light-object.ts), so that the stylesheet keeps its own white ground
// instead of multiplying it onto the stone. Every other contained picture keeps the system's multiply. A picture the
// browser cannot read (an error, a foreign origin) is left as the system draws it.
import Image, { type ImageProps } from "next/image";
import { useCallback, useEffect, useRef, type ReactElement } from "react";
import { isLightObject } from "./light-object";

const PROBE = 48;

function mark(img: HTMLImageElement): void {
  const frame = img.parentElement;
  if (frame === null || img.naturalWidth === 0) return;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = PROBE;
    canvas.height = PROBE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) return;
    context.drawImage(img, 0, 0, PROBE, PROBE);
    const { data } = context.getImageData(0, 0, PROBE, PROBE);
    frame.toggleAttribute("data-light", isLightObject({ data, size: PROBE }));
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
