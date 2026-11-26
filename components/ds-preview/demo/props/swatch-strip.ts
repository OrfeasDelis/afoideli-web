// tpl.swatchStrip's arguments as SwatchStrip's props: a collection's colours, how many to show before the count of the
// rest, and the language. Each colour's material image becomes the image a view gives (assets.ts, demoImage); a colour
// without one keeps an empty chip. The collection card's adapter reads its colours the same way.
import * as z from "zod";
import type { SwatchStripColour, SwatchStripProps } from "@/components/ui/SwatchStrip";
import { demoImage } from "../assets";
import { Lang } from "../schemas";

/**
 * The package's Colour (design-system/vendor/components/index.d.ts): its id is not shown; its swatch is a material
 * image's address or null.
 */
export const DemoColour = z.object({ name: z.string(), swatch: z.string().nullable() });

const SwatchStripArgs = z.tuple([z.array(DemoColour), z.number().optional(), Lang]);

/** The colours as SwatchStrip takes them: each material image as a view, or null when the colour has none. */
export function swatchColours(colours: readonly z.infer<typeof DemoColour>[]): readonly SwatchStripColour[] {
  return colours.map((colour) => ({ name: colour.name, swatch: colour.swatch ? demoImage(colour.swatch, "") : null }));
}

/** SwatchStrip's props for one call of tpl.swatchStrip(colours, max, lang); the template shows six when max is not given. */
export function swatchStripProps(args: readonly unknown[]): SwatchStripProps {
  const [colours, max] = SwatchStripArgs.parse(args);
  return { colours: swatchColours(colours), max: max || undefined };
}
