// The search's synonyms' rule (wave 8, BR-03; the owner's answer: «a short synonyms list he can edit», holding «only words
// the records themselves justify»). content/site/synonyms.json lists, for each language, groups of words that find one
// another. A group must lead to something the site holds: at least one of its words, in any of its forms (the stem the
// search reads it by, lib/search/forms.ts), stands in the records' own words in that language (a brand's, collection's or
// product's name, line, type and summary) or in the categories' labels. So a group is never a door to a brand or a
// product the site does not have. And a word belongs to one group, so that what a word finds is never two lists at once.
import { LOCALES } from "../constants.ts";
import type { Locale } from "../constants.ts";
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { ContentSet } from "../source.ts";
import { wordStem } from "../../search/forms.ts";
import { foldText } from "../../search/text.ts";

/** Everything the records and the categories write in a language, folded as the search folds it, in one text. */
function heldText(content: ContentSet, locale: Locale): string {
  const { brand, collection, product } = content.entities;
  const parts = [
    ...brand.flatMap(({ data }) => [data.name, data.summary[locale]]),
    ...collection.flatMap(({ data }) => [data.name, data.summary[locale], data.intro[locale]]),
    ...product.flatMap(({ data }) => [data.name, data.type[locale], data.summary?.[locale] ?? ""]),
    ...(content.categories?.data ?? []).flatMap((category) => [category.label[locale], ...category.subs.map((sub) => sub.label[locale])]),
  ];
  return foldText(parts.join("\n"));
}

const stemOf = (word: string): string => wordStem(foldText(word));

/**
 * Whether two stems are one word for the rule: the same, or, from three letters on, one beginning the other («πλακακ» of
 * «πλακάκι» and «πλακακι» of «πλακάκια»), as the search would read a query of either into both groups (lib/search/match.ts).
 */
function sameWord(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short === long || (short.length >= 3 && long.startsWith(short));
}

export function checkSynonyms(content: ContentSet): Problem[] {
  if (content.synonyms === null) return [];
  const { file, data } = content.synonyms;
  return LOCALES.flatMap((locale) => {
    const held = heldText(content, locale);
    const groups = data[locale].map((group) => group.map(stemOf));
    return data[locale].flatMap((group, index): Problem[] => {
      const stems = groups[index] ?? [];
      const nowhere = stems.some((stem) => held.includes(stem))
        ? []
        : [problem(file, [locale, index], "synonyms", `leads to nothing the site holds: none of «${group.join("», «")}» is in the records' or the categories' words in ${locale}`)];
      const twice = stems.flatMap((stem, position): Problem[] => {
        const earlier = groups.findIndex((other, at) => at < index && other.some((word) => sameWord(word, stem)));
        return earlier < 0 ? [] : [problem(file, [locale, index, position], "synonyms", `«${group[position]}» is also in group ${earlier + 1}: a word belongs to one group`)];
      });
      return [...nowhere, ...twice];
    });
  });
}
