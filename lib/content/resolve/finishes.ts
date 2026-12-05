// A product's own finishes, and the articles sold separately that it takes (ProductOption.separate: a handle or a
// rosette its maker sells as an article of its own). The articles are not finishes of the product: every reader of a
// product's finishes takes its own (the cards and what reads them: the collection page's cells, the listings' counts
// and finish filter, the search's words; the sheet's finish groups, its sizes' codes and its stage), and only the
// product's page gives the articles, apart, for the sheet to draw as lists of their own.
import type { Product, ProductOption } from "../schemas/index.ts";

/** The product's own finishes, in its order: every option but the articles sold separately. */
export function ownFinishes(product: Pick<Product, "finishes">): readonly ProductOption[] {
  return product.finishes.filter((finish) => finish.separate !== true);
}

/** The articles sold separately that the product takes, in its order. */
export function separateArticles(product: Pick<Product, "finishes">): readonly ProductOption[] {
  return product.finishes.filter((finish) => finish.separate === true);
}
