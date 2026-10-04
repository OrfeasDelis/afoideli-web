// What a card saves (step 1.9): the system's SavedItem as tpl.collectionCard and tpl.modelCard build it for their save
// toggle (bundle.js: id, kind, name, brand and the card image), plus the card's page, which the site's saved list keeps
// (SITE_PLAN.md 3.9). A card without an image saves none: the saved list keeps only paths on this site, and the next
// page load would drop an item whose image is "", as the template writes it.
import type { SavedItem } from "@/components/ds/behaviour";
import type { ImageView } from "@/components/ds/types";

/** The card's fields that name the item: its id, its name, its brand, its page and its image. */
export interface CardItemFields {
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly href: string;
  readonly image: ImageView;
}

/** The item a collection card or a model card saves. */
export function cardItem(kind: "collection" | "model", { id, name, brand, href, image }: CardItemFields): SavedItem {
  const item: SavedItem = { id, kind, name, brand, href };
  return image?.src ? { ...item, image: image.src } : item;
}
