// The site's wording of the original design package's strings, for comparing markup. messages/register.json records,
// for every string the original writes, the text messages hold for it: the original's own, or a replacement where the
// original's carries a fact or lacks a language (availability, the tabs' default label). A template renders in both
// languages, so in its markup only the replacements differ. A preview writes Greek only, so in English every
// registered string reads as messages/en.json words it. Only whole strings are mapped: a composed one ({count},
// <link>) never stands alone in a text node or an attribute value.
import type { Lang } from "./harness.ts";
import { editMarkup } from "./markup.ts";
import { expectedMessage, register, registerEntries, SYSTEM_DICTIONARY, type RegisterEntry } from "./register.ts";

export interface Wording {
  /** An original string, whole, and the text the site shows for it. */
  readonly map: ReadonlyMap<string, string>;
  /** Original strings that messages word in two ways (one Greek word with two English ones): reword refuses them. */
  readonly ambiguous: ReadonlySet<string>;
}

type Pair = readonly [from: string, to: string];

const COMPOSED = /[{<]/;
const SHOW_TEXT = 4;

function systemText(key: string, entry: RegisterEntry, lang: Lang): string | undefined {
  const text = entry.text ? entry.text[lang] : SYSTEM_DICTIONARY[lang].get(key);
  return typeof text === "string" && !COMPOSED.test(text) ? text : undefined;
}

function wordingOf(pairs: readonly Pair[]): Wording {
  const targets = new Map<string, ReadonlySet<string>>(
    [...new Set(pairs.map(([from]) => from))].map((from) => [
      from,
      new Set(pairs.filter((pair) => pair[0] === from).map(([, to]) => to)),
    ]),
  );
  const entries = [...targets];
  return {
    map: new Map(entries.flatMap(([from, to]): Pair[] => (to.size === 1 && !to.has(from) ? [[from, [...to][0]]] : []))),
    ambiguous: new Set(entries.filter(([, to]) => to.size > 1).map(([from]) => from)),
  };
}

function replacementPairs(lang: Lang): Pair[] {
  return registerEntries.flatMap(([key, entry]): Pair[] => {
    const from = systemText(key, entry, lang);
    const to = entry.replacement?.[lang];
    return from !== undefined && to !== undefined ? [[from, to]] : [];
  });
}

/** The register's replacements, for a template's markup in lang: the original's text there, and the site's. */
export function templateWording(lang: Lang): Wording {
  return wordingOf(replacementPairs(lang));
}

/** The register's key of the missing image's label, «Εικόνα σε αναμονή» / "Image pending". */
const IMAGE_PENDING = "imagePending";

/**
 * templateWording for a template that frames an image with tpl.media but passes it no label: tpl.editorial and
 * tpl.composition. Their missing image then reads «Εικόνα σε αναμονή» on English pages too, a defect of the original,
 * where the site's Media writes the label in the page's language ("Image pending" on English pages). In their markup
 * that Greek label reads as messages word it in lang; nothing else is read differently.
 */
export function unlabelledMediaWording(lang: Lang): Wording {
  const entry = register[IMAGE_PENDING];
  const greek = entry ? systemText(IMAGE_PENDING, entry, "el") : undefined;
  const site = entry ? expectedMessage(IMAGE_PENDING, entry, lang) : undefined;
  if (greek === undefined || typeof site !== "string") throw new Error(`messages/register.json has no usable ${IMAGE_PENDING}`);
  return wordingOf([...replacementPairs(lang), [greek, site]]);
}

/** Every registered string the original writes in Greek, for a preview read in lang: the site's text for it. */
export function previewWording(lang: Lang): Wording {
  return wordingOf(
    registerEntries.flatMap(([key, entry]): Pair[] => {
      const from = systemText(key, entry, "el");
      const to = expectedMessage(key, entry, lang);
      return from !== undefined && typeof to === "string" ? [[from, to]] : [];
    }),
  );
}

function reworded(value: string, wording: Wording): string {
  const whole = value.trim();
  if (wording.ambiguous.has(whole)) {
    throw new Error(`«${whole}» has two wordings in messages, so it cannot be read by its text: give its text in the test`);
  }
  const to = wording.map.get(whole);
  return to === undefined ? value : value.replace(whole, () => to);
}

/** Markup with each whole text node and whole attribute value that the wording maps replaced by the site's text. */
export function reword(html: string, wording: Wording): string {
  return editMarkup(html, (fragment) => {
    const walker = fragment.ownerDocument.createTreeWalker(fragment, SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) node.nodeValue = reworded(node.nodeValue ?? "", wording);
    for (const element of fragment.querySelectorAll("*")) {
      for (const attribute of element.attributes) attribute.value = reworded(attribute.value, wording);
    }
  });
}
