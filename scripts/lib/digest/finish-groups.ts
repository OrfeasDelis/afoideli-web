// A product's finishes in the groups its page prints them in (Ceramica Cielo's: a washbasin's ceramic colours, a
// cabinet's lacquers and woods, one colour printed in two of them), where the sidecar asks (products.finishGroups): the
// record lists each finish once in every group that prints it, in the printed order, under the group's heading as
// printed and its Greek, each with an id of its own (the group's id before the finish's), so that the product sheet
// shows one option group per printed group and a colour printed for two parts is offered for each. A finish one of the
// maker's sources prints in a group and another does not is withheld from that group, the note in the product's
// unknown. Every printed heading has an entry and every entry is printed; each group's names are finishes of the
// product, and each finish is printed in a group. Without the sidecar's word nothing changes. Pure.
import type { Context } from "./context.ts";
import { listed } from "./context.ts";
import { slugify } from "./names.ts";
import type { CollectedProductEntry, SiteSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import type { Words } from "./text.ts";

/** A finish as the product record lists it: what the group adds is its own id and its group. */
interface Finish {
  readonly id: string;
  readonly group?: Words;
}

type Headings = NonNullable<NonNullable<SiteSidecar["products"]>["finishGroups"]>["headings"];

/** The sidecar's entry for a printed heading: its own, never one an object inherits («constructor»). */
const entryOf = (headings: Headings, heading: string): Headings[string] | undefined => (Object.hasOwn(headings, heading) ? headings[heading] : undefined);

/** Whether a product is the one an entry names: by its printed code, else its name. */
const named = (product: CollectedProductEntry, key: string): boolean => product.code === key || product.name === key;

/** The printed groups and the product's finishes agree: each group's names are finishes, each finish is in a group, none twice. */
function checkProduct(ctx: Context, product: CollectedProductEntry, index: number): void {
  const field = `products[${index}].finishGroups`;
  const groups = product.finishGroups ?? [];
  const names = product.finishes.map((finish) => finish.name);
  const repeated = names.findIndex((name, position) => names.indexOf(name) !== position);
  if (repeated !== -1) refuse(ctx.files.collected, `products[${index}].finishes[${repeated}]`, `"${names[repeated] ?? ""}" is printed twice in the finishes of "${product.name}"`);
  if (groups.length === 0) {
    if (names.length > 0) refuse(ctx.files.collected, field, `"${product.name}" prints its finishes in no group`);
    return;
  }
  groups.forEach((group, at) => {
    if (groups.findIndex((other) => other.heading === group.heading) !== at) refuse(ctx.files.collected, `${field}[${at}]`, `"${product.name}" prints the heading "${group.heading}" twice`);
    const twice = group.finishes.find((name, position) => group.finishes.indexOf(name) !== position);
    if (twice !== undefined) refuse(ctx.files.collected, `${field}[${at}]`, `"${twice}" is printed twice under "${group.heading}"`);
    const stray = group.finishes.find((name) => !names.includes(name));
    if (stray !== undefined) refuse(ctx.files.collected, field, `"${stray}" is not a finish of "${product.name}" (${listed(names)})`);
  });
  const ungrouped = names.find((name) => !groups.some((group) => group.finishes.includes(name)));
  if (ungrouped !== undefined) refuse(ctx.files.collected, field, `"${product.name}" prints "${ungrouped}" in no group`);
}

/**
 * Each product's groups have Greek headings of their own (the Greek page would merge two), and its finishes ids of their
 * own: a group's id and a finish's can join to another pair's («body» + «matt-black», «body-matt» + «black»).
 */
function checkIds(ctx: Context, product: CollectedProductEntry, headings: Headings): void {
  const field = "products.finishGroups.headings";
  const groups = product.finishGroups ?? [];
  groups.forEach((group, at) => {
    const entry = entryOf(headings, group.heading);
    const other = groups.slice(0, at).find((earlier) => entryOf(headings, earlier.heading)?.el === entry?.el);
    if (entry !== undefined && other !== undefined) {
      refuse(ctx.files.site, `${field}["${group.heading}"].el`, `"${entry.el}" is also the Greek of "${other.heading}", which "${product.name}" prints too`);
    }
  });
  const seen = new Map<string, string>();
  for (const group of groups) {
    const entry = entryOf(headings, group.heading);
    for (const name of group.finishes) {
      const id = `${entry?.id ?? ""}-${slugify(name)}`;
      const earlier = seen.get(id);
      if (earlier !== undefined) refuse(ctx.files.site, field, `the ids of ${earlier} and "${name}" under "${group.heading}" join to one, "${id}", in "${product.name}"`);
      seen.set(id, `"${name}" under "${group.heading}"`);
    }
  }
}

/** Stops on a sidecar entry that names nothing printed, a heading printed without an entry, or one id for two headings. */
export function checkFinishGroups(ctx: Context): void {
  const given = ctx.site.products?.finishGroups;
  if (given === undefined) return;
  const { products } = ctx.collected;
  products.forEach((product, index) => checkProduct(ctx, product, index));
  const field = "products.finishGroups";
  for (const product of products) {
    const missing = (product.finishGroups ?? []).find((group) => entryOf(given.headings, group.heading) === undefined);
    if (missing !== undefined) refuse(ctx.files.site, `${field}.headings`, `no entry for the heading "${missing.heading}" that "${product.name}" prints`);
  }
  const entries = Object.entries(given.headings);
  entries.forEach(([heading, entry], at) => {
    if (!products.some((product) => (product.finishGroups ?? []).some((group) => group.heading === heading))) {
      refuse(ctx.files.site, `${field}.headings["${heading}"]`, "no product of collected.json prints this heading");
    }
    if (entries.findIndex(([, other]) => other.id === entry.id) !== at) refuse(ctx.files.site, `${field}.headings["${heading}"].id`, `"${entry.id}" is the id of another heading`);
  });
  products.forEach((product) => checkIds(ctx, product, given.headings));
  given.withheld.forEach((entry, at) => {
    const place = `${field}.withheld[${at}]`;
    const product = products.find((candidate) => named(candidate, entry.product));
    if (product === undefined) refuse(ctx.files.site, `${place}.product`, `no product of collected.json has the code or name "${entry.product}"`);
    const group = (product.finishGroups ?? []).find((candidate) => candidate.heading === entry.heading);
    if (group === undefined) refuse(ctx.files.site, `${place}.heading`, `"${product.name}" prints no heading "${entry.heading}"`);
    if (!group.finishes.includes(entry.finish)) refuse(ctx.files.site, `${place}.finish`, `"${product.name}" prints no "${entry.finish}" under "${entry.heading}"`);
  });
}

/**
 * The product's finishes in its printed groups, where the sidecar asks: `byName` gives each finish as the record would
 * list it alone (its swatch, note and picture), by its printed name; else the list unchanged.
 */
export function inGroups<T extends Finish>(ctx: Context, product: CollectedProductEntry, byName: readonly (readonly [string, T])[]): readonly T[] {
  const given = ctx.site.products?.finishGroups;
  const alone = byName.map(([, finish]) => finish);
  if (given === undefined) return alone;
  const finishes = new Map(byName);
  const withheld = given.withheld.filter((entry) => named(product, entry.product));
  return (product.finishGroups ?? []).flatMap((group) => {
    const entry = entryOf(given.headings, group.heading);
    if (entry === undefined) return [];
    return group.finishes.flatMap((name) => {
      const finish = finishes.get(name);
      if (finish === undefined || withheld.some((held) => held.heading === group.heading && held.finish === name)) return [];
      return [{ ...finish, id: `${entry.id}-${finish.id}`, group: { el: entry.el, en: group.heading } }];
    });
  });
}

/** The notes of the finishes the sidecar withholds from the product's groups, each once: for the product's unknown. */
export function withheldFinishNotes(ctx: Context, product: CollectedProductEntry): readonly string[] {
  const notes = (ctx.site.products?.finishGroups?.withheld ?? []).filter((entry) => named(product, entry.product)).map((entry) => entry.note);
  return [...new Set(notes)];
}
