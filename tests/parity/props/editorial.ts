// tpl.editorial's argument as EditorialSplit's props (step 1.7). The template takes the image, its object-position
// (pos) and the ratio class apart; the component takes the image as a view gives it, positioned (ImageView.position),
// and the ratio by name. The «Στη φωτογραφία» rows, the call's own or else the image's, become Shown's items (shown.ts).
// The arrow link's label is in the page's language and its address is the template's "#".
import * as z from "zod";
import type { EditorialRatio, EditorialSplitProps } from "@/components/ds/EditorialSplit";
import { localize } from "../component-parity.ts";
import { demoImage } from "./image.ts";
import { Lang, Localized, SystemImage } from "./schemas.ts";
import { ShownRows, shownItems } from "./shown.ts";

const RATIOS = {
  "ad-media--3x2": "3x2",
  "ad-media--4x5": "4x5",
} as const satisfies Readonly<Record<string, EditorialRatio>>;

const EditorialArgs = z.tuple([
  z.strictObject({
    lang: Lang,
    image: SystemImage.extend({ shown: ShownRows.optional() }),
    eyebrow: Localized,
    title: Localized,
    body: Localized,
    shown: ShownRows.optional(),
    link: Localized.optional(),
    reverse: z.boolean().optional(),
    ratio: z.enum(["ad-media--3x2", "ad-media--4x5"]).optional(),
    pos: z.string().optional(),
  }),
]);

/** EditorialSplit's props for one call of tpl.editorial(options); the system's default ratio is 3:2. */
export function editorialProps(args: readonly unknown[]): EditorialSplitProps {
  const [options] = EditorialArgs.parse(args);
  const { lang, image } = options;
  return {
    image: demoImage(image.src, localize(image.alt, lang), options.pos),
    ratio: RATIOS[options.ratio ?? "ad-media--3x2"],
    reverse: options.reverse,
    eyebrow: localize(options.eyebrow, lang),
    title: localize(options.title, lang),
    body: localize(options.body, lang),
    shown: shownItems(options.shown ?? image.shown ?? []),
    link: options.link === undefined ? undefined : { href: "#", label: localize(options.link, lang) },
  };
}
