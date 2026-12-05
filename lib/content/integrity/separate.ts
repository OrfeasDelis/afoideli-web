// Integrity rule 3, for a product's articles sold separately (ProductOption.separate: a handle or a rosette the
// product takes, which the sheet draws as a list of its own and nothing counts as a finish). The sheet groups options by
// their group's name as the page writes it (joinUnits, as lib/content/resolve does) and draws that name in its legend's
// capitals, so the rules read a name as the page draws it: NFC, one space for any run of white space, trimmed, in its
// language's capitals, Greek without its accents. Names drawn alike read as one group to a visitor: a group that holds
// articles holds nothing else; a group of articles is written one way; the articles stand in the same groups in both
// languages, so that the two pages draw as many lists (the review of 2026-12-05, L1 and L2). A size's code names one of
// the product's own finishes, as the sizes table lists the codes by finish; an article names no photograph of the
// product, since choosing it leaves the stage as it is. That an article names its group is the schema's
// (lib/content/schemas/shared.ts). A product all of whose options are articles passes, as a product without finishes
// does. A group of articles drawn like the default legend of ungrouped finishes («Φινίρισμα») is the content contract's:
// the rules cannot read the interface's words.
import { joinUnits } from "../../format.ts";
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { Product, ProductOption } from "../schemas/index.ts";

const LANGUAGES = ["el", "en"] as const;
type Language = (typeof LANGUAGES)[number];
const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { el: "Greek", en: "English" };

/** A group's name as the page draws it in its legend: typeset, NFC, white space run together, in its language's capitals. */
function drawnName(label: string, language: Language): string {
  return joinUnits(label).normalize("NFC").replace(/\s+/gu, " ").trim().toLocaleUpperCase(language);
}

/** A group the page draws in one language: the ways its name is written, where each first stands, and its options. */
interface Drawn {
  readonly language: Language;
  readonly written: readonly string[];
  readonly firsts: readonly number[];
  readonly members: readonly number[];
}

const isSeparate = (option: ProductOption): boolean => option.separate === true;

/** One language's groups as the page draws them, of the options `keep` admits, in the order their names first appear. */
function drawnGroups(finishes: readonly ProductOption[], language: Language, keep: (option: ProductOption) => boolean): readonly Drawn[] {
  const groups = new Map<string, Drawn>();
  finishes.forEach((finish, position) => {
    if (finish.group === undefined || !keep(finish)) return;
    const label = finish.group[language];
    const key = drawnName(label, language);
    const group = groups.get(key) ?? { language, written: [], firsts: [], members: [] };
    const known = group.written.includes(label);
    groups.set(key, {
      language,
      written: known ? group.written : [...group.written, label],
      firsts: known ? group.firsts : [...group.firsts, position],
      members: [...group.members, position],
    });
  });
  return [...groups.values()];
}

/** The groups that concern one set of options, each set once, with every language in which it stands. */
function bySet(groups: readonly Drawn[]): readonly (readonly Drawn[])[] {
  const sets = new Map<string, Drawn[]>();
  for (const group of groups) {
    const key = group.members.join(",");
    sets.set(key, [...(sets.get(key) ?? []), group]);
  }
  return [...sets.values()];
}

/** A group's names in each language: «"Λαβή" or "λαβή" (el) and "Handle" (en)». */
function namesOf(groups: readonly Drawn[], joiner: string): string {
  return groups.map(({ language, written }) => `${written.map((name) => `"${name}"`).join(joiner)} (${language})`).join(" and ");
}

/** The ids of a group's options of one kind, in the record's order. */
function ids(finishes: readonly ProductOption[], members: readonly number[], separate: boolean): string {
  return members
    .map((position) => finishes[position])
    .filter((finish) => isSeparate(finish) === separate)
    .map((finish) => finish.id)
    .join(", ");
}

/** A group drawn as one that holds articles and finishes of the product. */
function checkMixed(file: string, finishes: readonly ProductOption[]): Problem[] {
  const mixed = LANGUAGES.flatMap((language) => drawnGroups(finishes, language, () => true)).filter(({ members }) => {
    const separate = members.filter((position) => isSeparate(finishes[position])).length;
    return separate > 0 && separate < members.length;
  });
  return bySet(mixed).map((names) => {
    const { members } = names[0];
    const alike = names.some(({ written }) => written.length > 1) ? ", which the page draws alike," : "";
    return problem(
      file,
      ["finishes", members[0], "group"],
      "rule-3",
      `the group ${namesOf(names, " or ")}${alike} holds articles sold separately (${ids(finishes, members, true)}) and finishes of the product (${ids(finishes, members, false)}): a group is wholly one or the other`,
    );
  });
}

/** A group of articles written two ways that the page draws alike: two lists of one name. */
function checkSpellings(file: string, finishes: readonly ProductOption[]): Problem[] {
  const spelled = LANGUAGES.flatMap((language) => drawnGroups(finishes, language, isSeparate)).filter(({ written }) => written.length > 1);
  return bySet(spelled).map((names) =>
    problem(
      file,
      ["finishes", names[0].firsts[1], "group"],
      "rule-3",
      `articles sold separately (${ids(finishes, names[0].members, true)}) stand under ${namesOf(names, " and ")}, names the page draws alike, a list for each: a group's name is written one way`,
    ),
  );
}

/** The groups of one language whose articles the other language parts into several groups. */
function splits(file: string, finishes: readonly ProductOption[], one: readonly Drawn[], other: readonly Drawn[]): Problem[] {
  return one.flatMap((group) => {
    const parts = other.filter((candidate) => candidate.members.some((position) => group.members.includes(position)));
    if (parts.length < 2) return [];
    const names = parts.map((part) => `"${part.written[0]}"`).join(", ");
    return [
      problem(
        file,
        ["finishes", group.members[0], "group"],
        "rule-3",
        `articles sold separately (${ids(finishes, group.members, true)}) stand in one group in ${LANGUAGE_NAMES[group.language]} ("${group.written[0]}") and in ${parts.length} in ${LANGUAGE_NAMES[parts[0].language]} (${names}): a group is one group in both languages, so that both pages draw as many lists`,
      ),
    ];
  });
}

/** The articles part alike in both languages: a Greek group is an English group, and the other way round. */
function checkLanguages(file: string, finishes: readonly ProductOption[]): Problem[] {
  const [greek, english] = LANGUAGES.map((language) => drawnGroups(finishes, language, isSeparate));
  return [...splits(file, finishes, greek, english), ...splits(file, finishes, english, greek)];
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
  return [
    ...checkMixed(file, product.finishes),
    ...checkSpellings(file, product.finishes),
    ...checkLanguages(file, product.finishes),
    ...checkCodes(file, product),
    ...checkImages(file, product.finishes),
  ];
}
