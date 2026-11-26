// Home's «Προϊόντα και κατηγορίες» (section.home-categories of the design's Home page): a heading row, then the six-column
// editorial grid of tiles, one for each category, in the list's order. Each tile is its number, a + mark, the photograph, the
// category's name and the brands the business carries in it (omitted when none is named). A category without a photograph is the
// design's dark ground with the title only. Copy: the design's, in the page's language (messages, site.home), a draft for the client.
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
import type { ImageView } from "@/components/ui/types";
import { HomeBrowse } from "./HomeBrowse";
import { tileSpan } from "./tile-span";
import { Go } from "@/components/floor-bath/Mark";
import { HOME_TILES_MAX, maxWidth, sizes } from "@/components/site/widths";

/** A tile's photograph slot: the page's width while the tiles stand one across (to 900px, home.css), half of it after. */
const TILE_SIZES = sizes([[maxWidth(HOME_TILES_MAX), "100vw"]], "50vw");

export interface CategoryTile {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly line: string;
  readonly image: ImageView;
}

export interface CategoriesSectionProps {
  readonly categories: readonly CategoryTile[];
  /** The spaces, as tiles of the same grid: given, the section offers «Ανά είδος» / «Ανά χώρο» over the tiles (A-17). */
  readonly spaces?: readonly CategoryTile[];
  readonly allHref: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function CategoriesSection({ categories, spaces, allHref }: CategoriesSectionProps): ReactElement {
  const t = useTranslations("site.home");
  return (
    <section className="home-categories rule fb-home-categories" id="categories" aria-labelledby="home-categories-title">
      <div className="shell">
        <div className="fb-home-categories__head">
          <div>
            <p className="kicker">{t("categoriesKicker")}</p>
            <h2 id="home-categories-title">{t("categoriesTitle")}</h2>
          </div>
          <div>
            <p>{t("categoriesText")}</p>
            <Link href={allHref}>
              {t("categoriesAll")} <Go />
            </Link>
          </div>
        </div>
        {spaces === undefined || spaces.length === 0 ? <CategoryTiles categories={categories} /> : <HomeBrowse categories={categories} spaces={spaces} />}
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
          sizes={TILE_SIZES}
          loading="lazy"
          style={image.position === undefined ? undefined : { objectPosition: image.position }}
        />
      )}
      <span className="fb-home-tile__veil" aria-hidden="true" />
      <span className="fb-home-tile__number" aria-hidden="true">
        {pad2(index + 1)}
      </span>
      <span className="fb-home-tile__plus" aria-hidden="true">
        <Go />
      </span>
      <span className="fb-home-tile__text">
        <b>{category.label}</b>
        {category.line === "" ? null : <i>{category.line}</i>}
      </span>
    </Link>
  );
}
