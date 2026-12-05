// Integrity rule 3, for a product's articles sold separately (ProductOption.separate: a handle or a rosette the
// product takes, which the sheet draws as a list of its own and nothing counts as a finish). A group is wholly sold
// separately or wholly the product's own, in each language, since the sheet groups options by their group's name in the
// page's language; a size's code names one of the product's own finishes, as the sizes table lists the codes by finish;
// an article sold separately names no photograph of the product, since choosing it leaves the stage as it is. That an
// article sold separately names its group is the schema's (lib/content/schemas/shared.ts). A product all of whose
// options are sold separately passes, as a product without finishes does.
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { Product, ProductOption } from "../schemas/index.ts";

const LANGUAGES = ["el", "en"] as const;
type Language = (typeof LANGUAGES)[number];

/** A group's name in one language, and the positions of the options it holds. */
interface Named {
  readonly language: Language;
  readonly label: string;
  readonly members: readonly number[];
}

const isSeparate = (option: ProductOption): boolean => option.separate === true;

/** Each language's groups, by name, with the positions of their options, in the order the names first appear. */
function namedGroups(finishes: readonly ProductOption[]): readonly Named[] {
  return LANGUAGES.flatMap((language) => {
    const groups = new Map<string, number[]>();
    finishes.forEach((finish, position) => {
      if (finish.group === undefined) return;
      const label = finish.group[language];
      groups.set(label, [...(groups.get(label) ?? []), position]);
    });
    return [...groups.entries()].map(([label, members]) => ({ language, label, members }));
  });
}

/**
 * The groups that hold both kinds: each set of options once, with every language whose name gathers that same set (a
 * group named alike in both languages is one problem, not two).
 */
function mixedGroups(finishes: readonly ProductOption[]): readonly (readonly Named[])[] {
  const bySet = new Map<string, Named[]>();
  for (const group of namedGroups(finishes)) {
    const separate = group.members.filter((position) => isSeparate(finishes[position])).length;
    if (separate === 0 || separate === group.members.length) continue;
    const key = group.members.join(",");
    bySet.set(key, [...(bySet.get(key) ?? []), group]);
  }
  return [...bySet.values()];
}

/** The ids of a group's options of one kind, in the record's order. */
function ids(finishes: readonly ProductOption[], members: readonly number[], separate: boolean): string {
  return members
    .map((position) => finishes[position])
    .filter((finish) => isSeparate(finish) === separate)
    .map((finish) => finish.id)
    .join(", ");
}

function checkGroups(file: string, finishes: readonly ProductOption[]): Problem[] {
  return mixedGroups(finishes).map((names) => {
    const { members } = names[0];
    const labels = names.map(({ language, label }) => `"${label}" (${language})`).join(" and ");
    return problem(
      file,
      ["finishes", members[0], "group"],
      "rule-3",
      `the group ${labels} holds articles sold separately (${ids(finishes, members, true)}) and finishes of the product (${ids(finishes, members, false)}): a group is wholly one or the other`,
    );
  });
}

function checkCodes(file: string, product: Product): Problem[] {
  const separate = new Set(product.finishes.filter(isSeparate).map((finish) => finish.id));
  return product.formats.flatMap((row, i) =>
    Object.keys(row.codes)
      .filter((key) => separate.has(key))
      .map((key) => problem(file, ["formats", i, "codes", key], "rule-3", `"${key}" is an article sold separately: a size's code names one of the product's own finishes`)),
  );
}

function checkImages(file: string, finishes: readonly ProductOption[]): Problem[] {
  return finishes.flatMap((finish, i) =>
    isSeparate(finish) && finish.image !== undefined
      ? [problem(file, ["finishes", i, "image"], "rule-3", "an article sold separately names no photograph of the product: choosing it leaves the stage as it is")]
      : [],
  );
}

/** The rules a product's articles sold separately keep; none for a product that takes none. */
export function checkSeparate(file: string, product: Product): Problem[] {
  if (!product.finishes.some(isSeparate)) return [];
  return [...checkGroups(file, product.finishes), ...checkCodes(file, product), ...checkImages(file, product.finishes)];
}
