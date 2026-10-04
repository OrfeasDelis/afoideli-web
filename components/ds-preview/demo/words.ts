// The words the demo's views need besides the demo data (steps 1.6 and 1.10), read from the site's own files and never
// from bundle.js, which the site does not load:
// - an interface word from messages: the ds namespace holds the system's dictionary under its own keys, and
//   tests/parity/dictionary.test.ts proves it holds the system's words;
// - a template string that the site keeps as content, in the system's own text as messages/register.json records it;
// - the one word of the system's dictionary that the demo's views show and the site keeps as content, not in messages
//   (register action "content"): the name of Pierre Vive's anti-slip rows. A test proves it is the system's.
import * as z from "zod";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import register from "@/messages/register.json";
import type { Lang } from "./data";

const INTERFACE: Readonly<Record<Lang, unknown>> = { el: el.ds, en: en.ds };

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** An interface word of messages' ds namespace by its dotted key ("products", "facets.brand"), in one language. */
export function interfaceWord(lang: Lang, key: string): string {
  const value = key.split(".").reduce<unknown>((node, part) => (isRecord(node) ? node[part] : undefined), INTERFACE[lang]);
  if (typeof value !== "string") throw new Error(`messages/${lang}.json holds no word at ds.${key}`);
  return value;
}

/** What the register records of a template string: the system's text in each language, when it records one. */
const RegisteredTexts = z.record(z.string(), z.object({ text: z.strictObject({ el: z.string(), en: z.string() }).optional() }));
const TEXTS = RegisteredTexts.parse(register);

/**
 * A template string as the register records the system's text in one language, its {placeholders} filled in: text a
 * template writes that the site keeps as content (the footer line, the composition's captions, the consent line).
 */
export function registeredText(key: string, lang: Lang, values: Readonly<Record<string, string>> = {}): string {
  const text = TEXTS[key]?.text?.[lang];
  if (text === undefined) throw new Error(`messages/register.json records no text for ${key}`);
  return Object.entries(values).reduce((result, [name, value]) => result.replace(`{${name}}`, value), text);
}

/**
 * The words of the system's dictionary (AfoiDeli.i18n) that the demo's views show and the site keeps as content: a
 * record names its anti-slip rows itself, and the demo's Pierre Vive names them as the system does.
 */
export const CONTENT_WORDS = Object.freeze({
  grip: Object.freeze({ el: "Grip", en: "Grip" }),
}) satisfies Readonly<Record<string, Readonly<Record<Lang, string>>>>;

export type ContentWord = keyof typeof CONTENT_WORDS;

/** A word of the system's dictionary that the site keeps as content, in one language. */
export function contentWord(lang: Lang, key: ContentWord): string {
  return CONTENT_WORDS[key][lang];
}
