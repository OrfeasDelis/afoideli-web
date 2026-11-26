// Integrity rule 1: the file name equals `id` (and a page file's name its `key`); ids and slugs are in slug form; slugs
// are unique per type; collection and product slugs begin with their brand's slug, so the brand shows in the address.
import { ENTITY_TYPES, SLUG_MAX_LENGTH, SLUG_PATTERN } from "../constants.ts";
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { ContentSet } from "../source.ts";
import { fileId } from "./records.ts";
import type { ContentIndex } from "./records.ts";

const SLUG_FORM = `must be lowercase letters and digits in hyphen-separated groups, at most ${SLUG_MAX_LENGTH} characters`;

export function isSlug(value: string): boolean {
  return SLUG_PATTERN.test(value) && value.length <= SLUG_MAX_LENGTH;
}

function checkId(file: string, id: string): Problem[] {
  const name = fileId(file);
  if (id !== name) return [problem(file, ["id"], "rule-1", `"${id}" differs from the file name "${name}": the id is the file name`)];
  return isSlug(id) ? [] : [problem(file, ["id"], "rule-1", `"${id}" ${SLUG_FORM}`)];
}

function checkUnique(entries: readonly { readonly file: string; readonly data: { readonly slug: string } }[]): Problem[] {
  const firstFile = new Map<string, string>();
  return entries.flatMap(({ file, data }) => {
    const first = firstFile.get(data.slug);
    if (first === undefined) {
      firstFile.set(data.slug, file);
      return [];
    }
    return [problem(file, ["slug"], "rule-1", `"${data.slug}" is also the slug of ${first}: slugs are unique per type`)];
  });
}

function checkBrandPrefix(
  entries: readonly { readonly file: string; readonly data: { readonly slug: string; readonly brand: string } }[],
  index: ContentIndex,
): Problem[] {
  return entries.flatMap(({ file, data }) => {
    const brand = index.entities.brand.get(data.brand);
    // An unknown brand is rule 2's problem; a broken slug is reported once, on its own record.
    if (!brand || !isSlug(brand.slug) || !isSlug(data.slug) || data.slug.startsWith(`${brand.slug}-`)) return [];
    return [problem(file, ["slug"], "rule-1", `"${data.slug}" must begin with its brand's slug and a hyphen, "${brand.slug}-"`)];
  });
}

export function checkIdentity(content: ContentSet, index: ContentIndex): Problem[] {
  const perType = ENTITY_TYPES.flatMap((type) => {
    const entries = content.entities[type];
    return [
      ...entries.flatMap(({ file, data }) => [
        ...checkId(file, data.id),
        ...(isSlug(data.slug) ? [] : [problem(file, ["slug"], "rule-1", `"${data.slug}" ${SLUG_FORM}`)]),
      ]),
      ...checkUnique(entries),
    ];
  });
  const pages = content.pages.flatMap(({ file, data }) =>
    data.key === fileId(file) ? [] : [problem(file, ["key"], "rule-1", `"${data.key}" differs from the file name "${fileId(file)}"`)],
  );
  return [
    ...perType,
    ...checkBrandPrefix(content.entities.collection, index),
    ...checkBrandPrefix(content.entities.product, index),
    ...pages,
  ];
}
