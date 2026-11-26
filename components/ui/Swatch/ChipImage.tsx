"use client";
// The swatch chip's picture: the material image, decorative, which marks its chip data-cutout once it has loaded when
// it is a cut-out on a plain ground (cutout.ts), so that the stylesheet lays it on the page's ground by a multiply
// blend with no frame, as the owner asked for slab cut-outs. It judges only the part of the picture the chip shows. A
// full-bleed material picture leaves the chip unmarked, in its frame, and so does a picture the browser cannot read
// (an error, a foreign origin).
import Image from "next/image";
import { useCallback, useEffect, useRef, type ReactElement } from "react";
import type { ImageView } from "@/components/ui/types";
import { hasGroundCorners, isCutout } from "./cutout";

const PROBE = 24;

/**
 * The part of the file the chip shows: all of it when contained, else the centred crop object-fit: cover draws, so that a
 * scan whose white margins fall outside the chip is judged by the colour the visitor sees.
 */
function visiblePart(img: HTMLImageElement): readonly [number, number, number, number] {
  const { naturalWidth: nw, naturalHeight: nh } = img;
  const box = img.getBoundingClientRect();
  if (getComputedStyle(img).objectFit !== "cover" || box.width === 0 || box.height === 0) return [0, 0, nw, nh];
  const scale = Math.max(box.width / nw, box.height / nh);
  const sw = box.width / scale;
  const sh = box.height / scale;
  return [(nw - sw) / 2, (nh - sh) / 2, sw, sh];
}

function mark(img: HTMLImageElement): void {
  const chip = img.parentElement;
  if (chip === null || img.naturalWidth === 0) return;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = PROBE;
    canvas.height = PROBE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) return;
    const [sx, sy, sw, sh] = visiblePart(img);
    context.drawImage(img, sx, sy, sw, sh, 0, 0, PROBE, PROBE);
    const { data } = context.getImageData(0, 0, PROBE, PROBE);
    const square = { data, size: PROBE };
    chip.toggleAttribute("data-ground", hasGroundCorners(square));
    chip.toggleAttribute("data-cutout", isCutout(square));
  } catch {
    // A tainted canvas or no 2D context: the chip stays unmarked.
  }
}

export interface ChipImageProps {
  readonly swatch: NonNullable<ImageView>;
  readonly imageSizes?: string;
}

export function ChipImage({ swatch, imageSizes }: ChipImageProps): ReactElement {
  const ref = useRef<HTMLImageElement>(null);
  const onLoad = useCallback((event: { readonly currentTarget: HTMLImageElement }) => mark(event.currentTarget), []);
  // A picture already loaded before hydration fires no load event.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) mark(img);
  }, [swatch.src]);
  const loading = imageSizes === undefined ? ({ loading: "eager" } as const) : ({ loading: "lazy", sizes: imageSizes } as const);
  return <Image ref={ref} src={swatch.src} alt="" width={swatch.width} height={swatch.height} onLoad={onLoad} {...loading} />;
}
