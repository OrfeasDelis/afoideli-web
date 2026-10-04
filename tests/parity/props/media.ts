// tpl.media's arguments as Media's props (step 1.7). The template takes an address, an alt text and options; the
// component takes the image as a view gives it. The empty label is not a prop: Media reads it from messages
// (ds.imagePending), and the comparison shows it is the system's.
import * as z from "zod";
import type { MediaProps, MediaRatio } from "@/components/ds/Media";
import { demoImage } from "@/components/ds-preview/demo/assets";

const RATIOS = {
  "ad-media--4x5": "4x5",
  "ad-media--1x1": "1x1",
  "ad-media--3x2": "3x2",
  "ad-media--wide": "wide",
} as const satisfies Readonly<Record<string, MediaRatio>>;

const MediaArgs = z.tuple([
  z.string(),
  z.string(),
  z.strictObject({
    ratio: z.enum(["ad-media--4x5", "ad-media--1x1", "ad-media--3x2", "ad-media--wide"]).optional(),
    contain: z.boolean().optional(),
    eager: z.boolean().optional(),
    pos: z.string().optional(),
    emptyLabel: z.string().optional(),
  }),
]);

/** Media's props for one call of tpl.media(src, alt, options); the system's default ratio is 4:5. */
export function mediaProps(args: readonly unknown[]): MediaProps {
  const [src, alt, options] = MediaArgs.parse(args);
  return {
    image: demoImage(src, alt, options.pos),
    ratio: RATIOS[options.ratio ?? "ad-media--4x5"],
    contain: options.contain,
    eager: options.eager,
  };
}
