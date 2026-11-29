// Decors printed with codes whose rows name no colour of the collection but one of their family's own variants: a decor
// printed in two colourways, each in two surfaces («… Deco 01 60120», «… Deco 01 60120 Kry», «… Deco 02 60120»), whose
// sheet sets each colourway's code across the colour rows it combines. The sidecar lists each such family's variants with
// where the source names them (decorProducts.variants); a row's finish is then named by the variant its name prints, as
// another family's row is named by the colour it prints (decor-products.ts). A family no decor row prints, or a variant no
// row of its family prints, is refused; the proof goes to the product's unknown.
import { listed, type Context } from "./context.ts";
import type { CollectedDecorEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";

/** The names a row of `family` may print in place of a colour of the collection: the family's variants, else none. */
export function variantNames(ctx: Context, family: string): readonly string[] {
  return ctx.site.decorProducts?.variants[family]?.names ?? [];
}

/** Every family given variants is printed by decor rows, and each of its variants by one of those rows' names. */
export function checkVariants(ctx: Context, by: string, decors: readonly CollectedDecorEntry[]): void {
  for (const [family, entry] of Object.entries(ctx.site.decorProducts?.variants ?? {})) {
    const names = decors.filter((decor) => (decor as Readonly<Record<string, unknown>>)[by] === family).map((decor) => decor.name);
    if (names.length === 0) refuse(ctx.files.site, `decorProducts.variants["${family}"]`, "no decor row prints this family");
    const stray = entry.names.find((variant) => !names.some((name) => name.includes(variant)));
    if (stray !== undefined) refuse(ctx.files.site, `decorProducts.variants["${family}"].names`, `"${stray}" is printed in no row of the family (${listed(names)})`);
  }
}

/** The product's unknown sentence: how its finishes are named, and where the source names its variants. */
export function variantsNote(ctx: Context, family: string): readonly string[] {
  const entry = ctx.site.decorProducts?.variants[family];
  if (entry === undefined) return [];
  const names = entry.names.map((name) => `«${name}»`).join(", ");
  return [`Its rows name no colour of the collection: each finish is named by the variant its row prints (${names}). ${entry.proof}`];
}
