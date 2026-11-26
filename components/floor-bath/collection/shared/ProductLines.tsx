// Products without a photograph, listed as lines rather than as cards of empty frames (round 17): a radiator's shelves,
// towel rails and thermostats (Tubes TERRE), which the source shows in no picture of their own, and on a product page the
// related products its record names that have none. Each line is the product's name as its one link, stretched over the
// line, its type line in the muted ink, and the save toggle over the line's end, as a card has it; hairlines part the
// lines, two columns of them from 761px (collection.css, .fb-lines). Nothing is drawn for a picture: the system's
// placeholder is for a frame, and a list of empty frames says nothing a name does not.
import Link from "next/link";
import type { ReactElement } from "react";
import { cardItem, SaveToggle } from "@/components/ui/SaveButton";
import type { ProductCard } from "@/lib/content";

export interface ProductLinesProps {
  readonly items: readonly ProductCard[];
  /** The level of each name's heading, under the section's or the group's own. */
  readonly headingLevel: 3 | 4;
  /** The products' brand is the page's, stated once in its head: the lines leave it out. Otherwise each line names it. */
  readonly brandStated: boolean;
}

export function ProductLines({ items, headingLevel, brandStated }: ProductLinesProps): ReactElement {
  const Name = headingLevel === 4 ? "h4" : "h3";
  return (
    <ul className="fb-lines">
      {items.map((card) => (
        <li key={card.id} className="fb-line">
          <div className="fb-line__text">
            {brandStated ? null : <p className="fb-line__brand">{card.brand.name}</p>}
            <Name className="fb-line__name">
              <Link href={card.href}>{card.name}</Link>
            </Name>
            {card.type === "" ? null : <p className="fb-line__type">{card.type}</p>}
          </div>
          <SaveToggle item={cardItem("model", { id: card.id, name: card.name, brand: card.brand.name, href: card.href, image: card.image })} />
        </li>
      ))}
    </ul>
  );
}

/** The products with a photograph, for cards, and those without one, for lines; each in the record's order. */
export function byPicture(items: readonly ProductCard[]): { readonly pictured: readonly ProductCard[]; readonly unpictured: readonly ProductCard[] } {
  return { pictured: items.filter((item) => item.image !== null), unpictured: items.filter((item) => item.image === null) };
}
