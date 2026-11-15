// Home's «Προϊόντα και κατηγορίες» (section.home-categories of the design's Home page): a heading row, then the six-column
// editorial grid of tiles, one for each category, in the list's order. Each tile is its number, a + mark, the photograph, the
// category's name and the brands the business carries in it (omitted when none is named). A category without a photograph is the
// design's dark ground with the title only. Copy: the design's, in Greek, a draft for the client.
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactElement } from "react";
import type { ImageView } from "@/components/ds/types";
import { Plus } from "@/components/floor-bath/Plus";
import { tileSpan } from "./tile-span";

export interface CategoryTile {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly line: string;
  readonly image: ImageView;
}

export interface CategoriesSectionProps {
  readonly categories: readonly CategoryTile[];
  readonly allHref: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function CategoriesSection({ categories, allHref }: CategoriesSectionProps): ReactElement {
  return (
    <section className="home-categories rule fb-home-categories" id="categories" aria-labelledby="home-categories-title">
      <div className="shell">
        <div className="fb-home-categories__head">
          <div>
            <p className="kicker">Προϊόντα και κατηγορίες</p>
            <h2 id="home-categories-title">Ξεκινήστε από αυτό που χρειάζεστε.</h2>
          </div>
          <div>
            <p>
              Μια βιβλιοθήκη υλικών, όχι ένα μενού. Κάθε κατηγορία συγκεντρώνει τις συλλογές που προδιαγράφουμε στην πράξη: πρώτα η επιφάνεια, μετά το νερό,
              μετά τα συστήματα που ολοκληρώνουν τον χώρο, ώστε μια παλέτα να στήνεται όπως σχεδιάζεται ένα εσωτερικό.
            </p>
            <Link href={allHref}>
              Όλες οι συλλογές <Plus />
            </Link>
          </div>
        </div>
        <CategoryTiles categories={categories} />
      </div>
    </section>
  );
}

/** The tiles alone, on the six-column grid: Home's section and the pages that list a few categories (a space, an empty category) draw them. */
export function CategoryTiles({ categories }: { readonly categories: readonly CategoryTile[] }): ReactElement {
  return (
    <div className="fb-home-grid">
      {categories.map((category, index) => (
        <Tile key={category.id} category={category} index={index} count={categories.length} />
      ))}
    </div>
  );
}

function Tile({ category, index, count }: { readonly category: CategoryTile; readonly index: number; readonly count: number }): ReactElement {
  const { image } = category;
  return (
    <Link
      href={category.href}
      className={`fb-home-tile fb-home-tile--${tileSpan(index, count)}`}
      style={{ "--tile-i": index } as CSSProperties}
    >
      {image === null ? null : (
        <Image
          className="fb-home-tile__image"
          src={image.src}
          alt={image.alt}
          fill
          sizes="(max-width: 900px) 100vw, 50vw"
          loading="lazy"
          style={image.position === undefined ? undefined : { objectPosition: image.position }}
        />
      )}
      <span className="fb-home-tile__veil" aria-hidden="true" />
      <span className="fb-home-tile__number" aria-hidden="true">
        {pad2(index + 1)}
      </span>
      <span className="fb-home-tile__plus" aria-hidden="true">
        <Plus />
      </span>
      <span className="fb-home-tile__text">
        <b>{category.label}</b>
        {category.line === "" ? null : <i>{category.line}</i>}
      </span>
    </Link>
  );
}
