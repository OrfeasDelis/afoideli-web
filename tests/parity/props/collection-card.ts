// tpl.collectionCard's arguments as CollectionCard's props (step 1.7). The template takes the system's Collection and
// its options; the card takes resolved view data: the collection's id (the saved list's key, step 1.9), the brand's
// name, the copy in the page's language, the card image as a view (the template's card image, else the hero), the
// colours for the strip and a final address. Two options only feed behaviour hooks, which the filters of step 1.9
// read: facets (data-facets) and rank (data-sort-rec). The template's swatches: false is a card without the strip, and
// noImage a missing image.
import * as z from "zod";
import type { CollectionCardProps } from "@/components/ds/CollectionCard";
import { brandName, localize, localizeList } from "../component-parity.ts";
import { demoImage } from "./image.ts";
import { Lang, Localized, LocalizedList, PreviewState, SystemImage } from "./schemas.ts";
import { DemoColour, swatchColours } from "./swatch-strip.ts";

/** The fields of the system's Collection that tpl.collectionCard reads. */
const DemoCollection = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  summary: Localized,
  facts: LocalizedList,
  colours: z.array(DemoColour),
  media: z.object({ card: SystemImage.optional(), hero: SystemImage.optional() }),
});

const CardOptions = z.strictObject({
  lang: Lang.optional(),
  href: z.string().optional(),
  state: PreviewState.optional(),
  eager: z.boolean().optional(),
  pos: z.string().optional(),
  noImage: z.boolean().optional(),
  swatches: z.boolean().optional(),
  facets: z.unknown().optional(),
  rank: z.number().optional(),
});

const CollectionCardArgs = z.tuple([DemoCollection, CardOptions]);

/** CollectionCard's props for one call of tpl.collectionCard(collection, options). */
export function collectionCardProps(args: readonly unknown[]): CollectionCardProps {
  const [collection, options] = CollectionCardArgs.parse(args);
  const lang = options.lang ?? "el";
  const image = collection.media.card ?? collection.media.hero;
  return {
    id: collection.id,
    brand: brandName(collection.brand),
    name: collection.name,
    href: options.href ?? "#",
    summary: localize(collection.summary, lang),
    facts: localizeList(collection.facts, lang),
    colours: options.swatches === false ? [] : swatchColours(collection.colours),
    image: options.noImage || !image ? null : demoImage(image.src, localize(image.alt, lang), options.pos),
    eager: options.eager,
    state: options.state,
  };
}
