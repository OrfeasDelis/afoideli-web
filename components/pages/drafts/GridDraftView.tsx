// DRAFT (branch experiment/quadro-grid): a family's listing drawn the way quadrodesign.it/en/bathroom draws its
// collections. A large name beside one line of counts, a quiet row of text controls (family, collections or products,
// brand) with «+» and «−» at its right, then a grid of tall pictures, each named underneath. Isolated products are
// contained on the stone ground, as the site already draws packshots, which is what gives the reference its calm.
// Everything shown is read from the records through the content layer; the draft's own words live here, in both
// languages, only because it is a throwaway page.
import Link from "next/link";
import type { ReactElement } from "react";
import { Media } from "@/components/ui/Media";
import { SiteMain } from "@/components/site/Rhythm";
import { listCollections, listProducts, type ImageView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { categoryLabel } from "../nav";
import { DensityGrid } from "./DensityGrid";

/** The families with records, in the order the switch lists them, and what each opens on. */
const FAMILIES = [
  { id: "taps", view: "products" },
  { id: "sanitary", view: "products" },
  { id: "furniture", view: "products" },
  { id: "accessories", view: "products" },
  { id: "radiators", view: "products" },
  { id: "tiles", view: "collections" },
] as const;

type View = "collections" | "products";

const WORDS = {
  el: {
    collections: "Συλλογές",
    products: "Προϊόντα",
    brand: "Μάρκα",
    all: "Όλες",
    larger: "Μεγαλύτερες εικόνες",
    smaller: "Μικρότερες εικόνες",
    count: (items: number, unit: string, brands: number) => `${items} ${unit} από ${brands} ${brands === 1 ? "κατασκευαστή" : "κατασκευαστές"}.`,
    unit: { collections: "συλλογές", products: "προϊόντα" },
    none: "Δεν υπάρχει τίποτα εδώ ακόμη.",
    draft: "Προσχέδιο",
  },
  en: {
    collections: "Collections",
    products: "Products",
    brand: "Brand",
    all: "All",
    larger: "Larger pictures",
    smaller: "Smaller pictures",
    count: (items: number, unit: string, brands: number) => `${items} ${unit} from ${brands} ${brands === 1 ? "maker" : "makers"}.`,
    unit: { collections: "collections", products: "products" },
    none: "Nothing listed here yet.",
    draft: "Draft",
  },
} as const;

interface Tile {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly brand: { readonly slug: string; readonly name: string };
  readonly href: string;
  readonly image: ImageView | null;
  readonly contain: boolean;
}

async function tiles(family: string, view: View, locale: Locale): Promise<readonly Tile[]> {
  if (view === "collections") {
    return (await listCollections(locale, { category: family })).items.map((card) => ({
      id: card.id,
      name: card.name,
      line: card.brand.name,
      brand: { slug: card.brand.slug, name: card.brand.name },
      href: card.href,
      image: card.image,
      contain: false,
    }));
  }
  return (await listProducts(locale, { category: family })).items.map((card) => ({
    id: card.id,
    name: card.name,
    line: [card.collection === null ? card.brand.name : `${card.brand.name} ${card.collection.name}`, card.type].filter((part) => part !== "").join(" · "),
    brand: { slug: card.brand.slug, name: card.brand.name },
    href: card.href,
    image: card.image,
    contain: card.imageMode === "isolated",
  }));
}

/** The draft's own address with a changed query; Greek at the root, English under /en. */
function draftHref(locale: Locale, query: { readonly f: string; readonly v: View; readonly b?: string }): string {
  const base = locale === "el" ? "/drafts/grid" : "/en/drafts/grid";
  const params = new URLSearchParams({ f: query.f, v: query.v, ...(query.b === undefined ? {} : { b: query.b }) });
  return `${base}?${params.toString()}`;
}

/** The image slot's width at each density's widest step: a sixth of the page when dense, a third when large. */
const SIZES = "(max-width: 760px) 100vw, (max-width: 1050px) 50vw, 33vw";

export async function GridDraftView({ locale, family, view, brand }: { readonly locale: Locale; readonly family?: string; readonly view?: string; readonly brand?: string }): Promise<ReactElement> {
  const w = WORDS[locale];
  const chosen = FAMILIES.find((entry) => entry.id === family) ?? FAMILIES[0];
  const shown: View = view === "collections" || view === "products" ? view : chosen.view;
  const all = await tiles(chosen.id, shown, locale);
  const brands = [...new Map(all.map((tile) => [tile.brand.slug, tile.brand])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const current = brands.some((entry) => entry.slug === brand) ? brand : undefined;
  const listed = current === undefined ? all : all.filter((tile) => tile.brand.slug === current);

  const controls = (
    <>
      <nav className="draft-grid__group" aria-label={w.draft}>
        {FAMILIES.map((entry) => (
          <Link key={entry.id} href={draftHref(locale, { f: entry.id, v: entry.view })} className="draft-grid__link" aria-current={entry.id === chosen.id ? "page" : undefined}>
            {categoryLabel(entry.id, locale)}
          </Link>
        ))}
      </nav>
      <div className="draft-grid__group">
        {(["collections", "products"] as const).map((entry) => (
          <Link key={entry} href={draftHref(locale, { f: chosen.id, v: entry })} className="draft-grid__link" aria-current={entry === shown ? "true" : undefined}>
            {w[entry]}
          </Link>
        ))}
      </div>
      {brands.length < 2 ? null : (
        <div className="draft-grid__group">
          <span className="draft-grid__label">{w.brand}:</span>
          <Link href={draftHref(locale, { f: chosen.id, v: shown })} className="draft-grid__link" aria-current={current === undefined ? "true" : undefined}>
            {w.all}
          </Link>
          {brands.map((entry) => (
            <Link key={entry.slug} href={draftHref(locale, { f: chosen.id, v: shown, b: entry.slug })} className="draft-grid__link" aria-current={entry.slug === current ? "true" : undefined}>
              {entry.name}
            </Link>
          ))}
        </div>
      )}
    </>
  );

  return (
    <SiteMain>
      <div className="ad-wrap draft-grid">
        <header className="draft-grid__head">
          <h1 className="draft-grid__title">{categoryLabel(chosen.id, locale)}</h1>
          <p className="draft-grid__lead">{listed.length === 0 ? w.none : w.count(listed.length, w.unit[shown], new Set(listed.map((tile) => tile.brand.slug)).size)}</p>
        </header>
        <DensityGrid labels={{ larger: w.larger, smaller: w.smaller }} controls={controls}>
          {listed.map((tile, index) => (
            <li key={tile.id} className="draft-grid__item">
              <Link href={tile.href} className="draft-grid__card">
                <span className="draft-grid__media">
                  <Media image={tile.image ?? { src: "", width: 1, height: 1, alt: "" }} ratio="4x5" contain={tile.contain} eager={index < 6} sizes={SIZES} />
                </span>
                <span className="draft-grid__name">{tile.name}</span>
                <span className="draft-grid__line">{tile.line}</span>
              </Link>
            </li>
          ))}
        </DensityGrid>
      </div>
    </SiteMain>
  );
}
