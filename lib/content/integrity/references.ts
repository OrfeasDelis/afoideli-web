// Integrity rule 2 (SITE_PLAN.md 2.8): every brand, collection, category, EntityRef, navigation target, related entry
// and action showroom resolves, and a product's brand equals its collection's. referencesOf is shared with the
// production gate that fails a published record referencing a hidden one. Round 17: a page target resolves to its page
// record, or, with none, to a page the site serves without one (SERVED_PAGE_KEYS), which no stage hides.
import { ENTITY_FOLDERS, SERVED_PAGE_KEYS } from "../constants.ts";
import type { EntityType, PageKey } from "../constants.ts";
import { problem } from "../problems.ts";
import type { PathSegment, Problem } from "../problems.ts";
import type { Categories, Collection, Product } from "../schemas/index.ts";
import type { ContentSet } from "../source.ts";
import type { ContentIndex, RecordEntry } from "./records.ts";
import { isAction, isEntityRef, isPageTarget, walk } from "./walk.ts";

export type ReferenceTarget = { readonly type: EntityType; readonly id: string } | { readonly type: "page"; readonly id: PageKey };

export interface Reference {
  readonly path: readonly PathSegment[];
  readonly target: ReferenceTarget;
}

function fieldReferences(entry: RecordEntry): Reference[] {
  if (entry.kind === "collection") {
    return [{ path: ["brand"], target: { type: "brand", id: (entry.data as Collection).brand } }];
  }
  if (entry.kind === "product") {
    const product = entry.data as Product;
    return [
      { path: ["brand"], target: { type: "brand", id: product.brand } },
      ...(product.collection === null ? [] : [{ path: ["collection"], target: { type: "collection" as const, id: product.collection } }]),
    ];
  }
  if (entry.kind === "page" && (entry.data as { readonly key: string }).key === "home") {
    const items = (entry.data as { readonly collections: { readonly items: readonly string[] } }).collections.items;
    return items.map((id, i) => ({ path: ["collections", "items", i], target: { type: "collection", id } }));
  }
  return [];
}

/** Every reference a record makes: its brand and collection fields, each EntityRef and page target, each action's showroom. */
export function referencesOf(entry: RecordEntry): Reference[] {
  const found = [...walk(entry.data)].flatMap(({ path, value }): Reference[] => {
    if (isEntityRef(value)) return [{ path, target: { type: value.type, id: value.id } }];
    if (isPageTarget(value)) return [{ path, target: { type: "page", id: value.page } }];
    if (isAction(value) && typeof value.showroom === "string") {
      return [{ path: [...path, "showroom"], target: { type: "showroom", id: value.showroom } }];
    }
    return [];
  });
  return [...fieldReferences(entry), ...found];
}

export function describeTarget(target: ReferenceTarget): string {
  return target.type === "page" ? `page "${target.id}"` : `${target.type} "${target.id}"`;
}

export function targetStatus(target: ReferenceTarget, index: ContentIndex): string | null {
  const record = target.type === "page" ? index.pages.get(target.id) : index.entities[target.type].get(target.id);
  if (record) return record.status;
  // A page the site builds from other records is always served: it is as visible as a published record.
  return target.type === "page" && SERVED_PAGE_KEYS.includes(target.id) ? "published" : null;
}

function checkTargets(entries: readonly RecordEntry[], index: ContentIndex): Problem[] {
  return entries.flatMap((entry) =>
    referencesOf(entry).flatMap(({ path, target }) => {
      if (targetStatus(target, index) !== null) return [];
      const where = target.type === "page" ? `pages/${target.id}.json, and the site has no such page without one` : `${ENTITY_FOLDERS[target.type]}/${target.id}.json`;
      return [problem(entry.file, path, "rule-2", `${describeTarget(target)} does not exist: content/ has no ${where}`)];
    }),
  );
}

function checkProductBrands(content: ContentSet, index: ContentIndex): Problem[] {
  return content.entities.product.flatMap(({ file, data }) => {
    const collection = data.collection === null ? undefined : index.entities.collection.get(data.collection);
    if (!collection || collection.brand === data.brand) return [];
    return [problem(file, ["brand"], "rule-2", `"${data.brand}" differs from the brand of its collection "${data.collection}" ("${collection.brand}")`)];
  });
}

interface Categorized {
  readonly category?: string | null;
  readonly sub?: string | null;
}

function checkCategory(file: string, data: Categorized, categories: Categories | null): Problem[] {
  const category = data.category ?? null;
  const sub = data.sub ?? null;
  if (category === null) {
    return sub === null ? [] : [problem(file, ["sub"], "rule-2", `"${sub}" names a sub-category, but the record has no category`)];
  }
  if (categories === null) {
    return [problem(file, ["category"], "rule-2", `"${category}" cannot resolve: content/ has no taxonomy/categories.json`)];
  }
  const found = categories.find((item) => item.id === category);
  if (!found) return [problem(file, ["category"], "rule-2", `"${category}" is not a category of taxonomy/categories.json`)];
  if (sub !== null && !found.subs.some((item) => item.id === sub)) {
    return [problem(file, ["sub"], "rule-2", `"${sub}" is not a sub-category of "${category}"`)];
  }
  return [];
}

export function checkReferences(content: ContentSet, entries: readonly RecordEntry[], index: ContentIndex): Problem[] {
  const categories = content.categories?.data ?? null;
  return [
    ...checkTargets(entries, index),
    ...checkProductBrands(content, index),
    ...content.entities.collection.flatMap(({ file, data }) => checkCategory(file, data, categories)),
    ...content.entities.product.flatMap(({ file, data }) => checkCategory(file, data, categories)),
  ];
}
