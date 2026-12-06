// Decors printed with codes whose rows name no colour of the collection but one of their family's own variants: a decor
// printed in two colourways, each in two surfaces («… Deco 01 60120», «… Deco 01 60120 Kry», «… Deco 02 60120»), whose
// sheet sets each colourway's code across the colour rows it combines. The sidecar lists each such family's variants with
// where the source names them (decorProducts.variants); a row's finish is then named by the variant its name prints, as
// another family's row is named by the colour it prints (decor-products.ts). A variant is read as whole words, so that a
// variant printed as figures stands apart from the size beside it («01» in «Lunaris Deco 01 60120») and one variant is
// never read inside another («Motivo 1» in «Motivo 12»). A family no decor row prints, or whose every row the record
// withholds, and a variant no row of its family that the record shows prints, are refused; the proof goes to the
// product's unknown.
import { listed, ownEntry, type Context } from "./context.ts";
import type { CollectedDecorEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { printsWords } from "./text.ts";

/** The names a row of `family` may print in place of a colour of the collection: the family's variants, else none. */
export function variantNames(ctx: Context, family: string): readonly string[] {
  return ownEntry(ctx.site.decorProducts?.variants ?? {}, family)?.names ?? [];
}

/** The variants of `family` that a row's name prints, each as whole words. */
export function variantsPrinted(ctx: Context, family: string, name: string): readonly string[] {
  return variantNames(ctx, family).filter((variant) => printsWords(name, variant));
}

/**
 * Every family given variants is printed by decor rows, at least one of them a row the record shows (`shown`: the rows
 * whose codes it does not withhold), and each of its variants by one of the rows it shows.
 */
export function checkVariants(ctx: Context, by: string, decors: readonly CollectedDecorEntry[], shown: readonly CollectedDecorEntry[]): void {
  const namesIn = (rows: readonly CollectedDecorEntry[], family: string): readonly string[] =>
    rows.filter((decor) => ownEntry(decor as Readonly<Record<string, unknown>>, by) === family).map((decor) => decor.name);
  for (const [family, entry] of Object.entries(ctx.site.decorProducts?.variants ?? {})) {
    const field = `decorProducts.variants["${family}"]`;
    if (namesIn(decors, family).length === 0) refuse(ctx.files.site, field, "no decor row prints this family");
    const names = namesIn(shown, family);
    if (names.length === 0) refuse(ctx.files.site, field, "every row of this family is withheld");
    const stray = entry.names.find((variant) => !names.some((name) => printsWords(name, variant)));
    if (stray !== undefined) refuse(ctx.files.site, `${field}.names`, `"${stray}" is printed in no row of the family the record shows (${listed(names)})`);
  }
}

/**
 * The product's unknown sentence: how a row that names no colour of the collection is named, and where the source names
 * its variants. It speaks of such rows only, since a family may also hold rows that name a colour (which keep it).
 */
export function variantsNote(ctx: Context, family: string): readonly string[] {
  const entry = ownEntry(ctx.site.decorProducts?.variants ?? {}, family);
  if (entry === undefined) return [];
  const names = entry.names.map((name) => `«${name}»`).join(", ");
  return [`Where a row names no colour of the collection, its finish is named by the variant it prints (${names}). ${entry.proof}`];
}
