// The checks on the sidecar's hand-written words, as the content rules ask: an introduction of two sentences at most,
// no prestige wording, and no measure the collected file does not print. Copy keeps the site's typography: a
// non-breaking space between a number and its unit.
import { joinUnits } from "../../../lib/format.ts";
import type { Context } from "./context.ts";
import { refuse } from "./schemas.ts";

/** A text as a regular expression matching it literally. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Whether a text prints a phrase as whole words: not as part of a longer word or figure («01» is printed in «Deco 01
 * 60120», not in its «60120»; «Motivo 1» is not printed in «Motivo 12»), each space of the phrase any space (the
 * non-breaking space copy keeps before a unit, too), and letter case aside only where asked.
 */
export function printsWords(text: string, phrase: string, { anyCase = false }: { readonly anyCase?: boolean } = {}): boolean {
  const words = phrase.trim().split(/\s+/u).map(escapeRegExp).join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}(?![\\p{L}\\p{N}])`, anyCase ? "iu" : "u").test(text);
}

/**
 * A non-breaking space between a number and its unit, nowhere else; every character the reader sees stays as it was. The
 * site's one definition, lib/format.ts's joinUnits, which the content layer also draws every record's values with, so
 * that a record digested and a record kept by hand read alike.
 */
export const nbsp: (text: string) => string = joinUnits;

export interface Words {
  readonly el: string;
  readonly en: string;
}

const PRESTIGE = /\b(premium|luxury|luxurious|exclusive|exclusivity)\b|(πολυτελ\p{L}*|αποκλειστικ\p{L}*)/iu;
const MEASURE = /\d+(?:[.,]\d+)?(?:\s?[x×]\s?\d+(?:[.,]\d+)?)*\s?(?:cm|mm)(?![\p{L}])/giu;
const SENTENCE_END = /[.!?](?=\s|$)/g;
/** The most sentences an introduction has: the design rules set it in type-body-lg, two sentences at most. */
const INTRO_SENTENCES = 2;

/** A measure as the checks compare it: no spaces, × as x, lower case. */
function normalised(text: string): string {
  return text.toLowerCase().replace(/[\s ]+/g, "").replace(/×/g, "x");
}

/** The printed sizes and description of each line the sidecar made into variant products. */
function variantLineWords(ctx: Context): readonly string[] {
  const lines = (ctx.collected as unknown as { readonly variantLines?: readonly Readonly<Record<string, unknown>>[] }).variantLines ?? [];
  return lines.flatMap((line) => [
    typeof line.description === "string" ? line.description : "",
    ...(Array.isArray(line.sizes) ? (line.sizes as readonly Readonly<Record<string, unknown>>[]).map((size) => (typeof size.size === "string" ? size.size : "")) : []),
  ]);
}

/** Everything collected.json prints that a measure in the copy may repeat, normalised once. */
export function printedText(ctx: Context): string {
  const { collection, products } = ctx.collected;
  const parts = [
    ...collection.sizes.flatMap((size) => [size.size, size.thickness ?? "", size.realSize ?? ""]),
    ...collection.decors.flatMap((decor) => [decor.size ?? "", decor.thickness ?? "", decor.realSize ?? ""]),
    ...[...collection.intro, ...collection.features].map((text) => text.text),
    ...collection.images.map((image) => image.caption ?? ""),
    ...collection.surfaces.map((surface) => surface.description ?? ""),
    ...collection.technical.flatMap((row) => Object.values(row).filter((value): value is string => typeof value === "string")),
    ...products.flatMap((product) => [product.name, product.type, product.description ?? "", ...product.specs.map((spec) => spec.value)]),
    // A line made into variant products (variantProducts): its printed sizes and description are still the source's words.
    ...variantLineWords(ctx),
  ];
  return normalised(parts.join("|"));
}

const SENTENCE = /[^.!?]+[.!?]*/g;

/** A text's sentences, trimmed, each with its closing mark. */
export function sentences(text: string): readonly string[] {
  return (text.match(SENTENCE) ?? []).map((sentence) => sentence.trim()).filter((sentence) => sentence !== "");
}

/** The first sentence of `selection` that `printed` does not print whole (spaces as they may be), or null when it prints them all. */
export function unprintedSentence(selection: string, printed: string): string | null {
  const squash = (text: string): string => text.replace(/\s+/g, " ").trim();
  const source = squash(printed);
  return sentences(selection).find((sentence) => !source.includes(squash(sentence))) ?? null;
}

/** Stops on prestige wording or on a measure collected.json does not print. */
export function checkWords(ctx: Context, field: string, text: string, printed: string): void {
  const prestige = PRESTIGE.exec(text);
  if (prestige !== null) refuse(ctx.files.site, field, `"${prestige[0].toLowerCase()}" describes prestige; describe material and use`);
  for (const measure of text.match(MEASURE) ?? []) {
    if (!printed.includes(normalised(measure))) refuse(ctx.files.site, field, `"${measure}" is not printed in collected.json`);
  }
}

export function checkCopy(ctx: Context, field: string, copy: Words, printed: string): void {
  checkWords(ctx, `${field}.el`, copy.el, printed);
  checkWords(ctx, `${field}.en`, copy.en, printed);
}

/** An introduction: the copy checks, and two sentences at most in each language. */
export function checkIntro(ctx: Context, field: string, copy: Words, printed: string): void {
  for (const lang of ["el", "en"] as const) {
    const count = copy[lang].match(SENTENCE_END)?.length ?? 0;
    if (count > INTRO_SENTENCES) refuse(ctx.files.site, `${field}.${lang}`, `${count} sentences; an introduction has two at most`);
  }
  checkCopy(ctx, field, copy, printed);
}

/** A printed text, in one string or in both languages, with a non-breaking space between each figure and its unit. */
export function typesetText<T extends string | Words>(value: T): T {
  return (typeof value === "string" ? nbsp(value) : { el: nbsp(value.el), en: nbsp(value.en) }) as T;
}

/** Copy with a non-breaking space between each number and its unit. */
export function typeset(copy: Words): Words {
  return { el: nbsp(copy.el), en: nbsp(copy.en) };
}

/** A value written one way in both languages is a plain string, as the content schemas keep names and codes. */
export function textValue(copy: Words): string | Words {
  return copy.el === copy.en ? copy.el : copy;
}
