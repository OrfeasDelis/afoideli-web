// messages/register.json as the tests read it: every key of the original design package's dictionary and every string
// its templates write, classified as interface or fact, with the text messages hold for it. A string that states a
// fact about a supplier's products or about the business is content, not interface, so it stays out of messages until
// it moves into content or the owner confirms it. dictionary.test.ts checks the register against the original and
// messages; wording.ts reads the original's strings in the site's wording through it.
import * as z from "zod";
import registerJson from "../../messages/register.json";
import { afoiDeli, type Lang } from "./harness.ts";

const BothLanguages = z.strictObject({ el: z.string().min(1), en: z.string().min(1) });

export const RegisterEntry = z.strictObject({
  class: z.enum(["interface", "fact"]),
  where: z.string().min(1),
  action: z.enum(["messages", "content", "confirm"]),
  note: z.string(),
  // A template string's text as the original shows it: {name} marks a value the template inserts, <link> a link.
  text: BothLanguages.optional(),
  // The interface string messages hold in place of the original's, when the original's is a fact or lacks a language.
  replacement: BothLanguages.optional(),
});
export type RegisterEntry = z.infer<typeof RegisterEntry>;

/** The register as parsed; dictionary.test.ts reports a failure field by field. */
export const parsedRegister = z.record(z.string(), RegisterEntry).safeParse(registerJson);
export const register: Readonly<Record<string, RegisterEntry>> = parsedRegister.success ? parsedRegister.data : {};
export const registerEntries: readonly (readonly [string, RegisterEntry])[] = Object.entries(register);

export const TEMPLATE_KEY = /^template:([a-zA-Z]+):([a-zA-Z][a-zA-Z0-9]*)$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Every leaf of nested objects, by dotted path: "search", "roles.wall", "tpl.swatch.unavailable". */
export function leafEntries(value: unknown, prefix = ""): [string, unknown][] {
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([key, item]): [string, unknown][] => {
    const path = prefix ? `${prefix}.${key}` : key;
    return isRecord(item) ? leafEntries(item, path) : [[path, item]];
  });
}

export const leaves = (value: unknown): ReadonlyMap<string, unknown> => new Map(leafEntries(value));

/** The original's dictionary (AfoiDeli.i18n) by dotted path, in each language. */
export const SYSTEM_DICTIONARY: Readonly<Record<Lang, ReadonlyMap<string, unknown>>> = {
  el: leaves(afoiDeli.i18n.el),
  en: leaves(afoiDeli.i18n.en),
};

/** Where an entry's string lives in messages/<locale>.json. */
export function messagePath(key: string): string {
  const template = TEMPLATE_KEY.exec(key);
  return template ? `tpl.${template[1]}.${template[2]}` : `ds.${key}`;
}

/** The original's own text for an entry: the dictionary's value, or the template string as the register records it. */
export function systemValue(key: string, entry: RegisterEntry, lang: Lang): unknown {
  return entry.text ? entry.text[lang] : SYSTEM_DICTIONARY[lang].get(key);
}

/** What messages must hold for an entry in one language, or undefined when its string stays out of them. */
export function expectedMessage(key: string, entry: RegisterEntry, lang: Lang): unknown {
  if (entry.replacement) return entry.replacement[lang];
  return entry.action === "messages" ? systemValue(key, entry, lang) : undefined;
}

/**
 * A word of the original's dictionary (AfoiDeli.i18n) by its dotted path, in one language: what a template writes,
 * for the fixtures and the props adapters that pass the original's own words.
 */
export function systemWord(lang: Lang, key: string): string {
  const value = SYSTEM_DICTIONARY[lang].get(key);
  if (typeof value !== "string") throw new Error(`AfoiDeli.i18n.${lang}.${key} is not a string`);
  return value;
}
