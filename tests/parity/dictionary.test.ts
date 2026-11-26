// The original design package's dictionary in messages/, and messages/register.json, which classifies every
// dictionary key and every string the templates write as interface or fact. Interface strings live in messages: the
// original's dictionary under "ds", with its keys and values, and the templates' own strings under "tpl.<template>".
// A fact never does, since a string that states a fact is content: it moves into content or waits for the owner's
// confirmation.
// No colour or font literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import * as z from "zod";
import elMessages from "../../messages/el.json";
import enMessages from "../../messages/en.json";
import { afoiDeli, LANGS, TEMPLATE_NAMES, type Lang } from "./harness.ts";
import {
  expectedMessage,
  leaves,
  messagePath,
  parsedRegister as parsed,
  registerEntries as entries,
  SYSTEM_DICTIONARY,
  systemValue,
  TEMPLATE_KEY,
  type RegisterEntry,
} from "./register.ts";
import { greekStringsInTemplates, systemText } from "./system-text.ts";

const templateEntries = entries.filter(([key]) => key.startsWith("template:"));
const dictionaryEntries = entries.filter(([key]) => !key.startsWith("template:"));
const MESSAGES: Readonly<Record<Lang, unknown>> = { el: elMessages, en: enMessages };

const DICTIONARY_KEY = /^[a-zA-Z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)?$/;
const SYSTEM_DICTIONARY_KEYS = 78;

/** Greek strings written in the templates and behaviours that no visitor sees, and why. */
const NOT_SHOWN: ReadonlyMap<string, string> = new Map([
  ["Δευτέρα – Παρασκευή", "footer: the day names it shortens; the short form is registered"],
  ["Σάββατο", "footer: the day name it shortens; the short form is registered"],
  ["νιπτηρασ νιπτηρεσ washbasin", "searchIndex: search keywords added to the models, never displayed"],
  ["κουζινα outdoor εξωτερικη", "searchIndex: search keywords of the kitchen, never displayed"],
]);

/** The literal parts of a recorded text: what lies between its {values} and <link> tags. */
function literalParts(text: string): string[] {
  return text.split(/\{[a-zA-Z]+\}|<\/?[a-z]+>/).filter((part) => part !== "");
}

const keysWhere = (predicate: (key: string, entry: RegisterEntry) => boolean): string[] =>
  entries.filter(([key, entry]) => predicate(key, entry)).map(([key]) => key);

describe("messages/register.json", () => {
  it("gives every entry a class, a place, an action and a note", () => {
    expect(parsed.success, parsed.success ? "" : z.prettifyError(parsed.error)).toBe(true);
    expect(entries.length).toBeGreaterThan(0);
  });

  it("keys every entry by a dictionary key, or by template:<one of the 37 templates>:<id>", () => {
    expect(keysWhere((key) => !DICTIONARY_KEY.test(key) && !TEMPLATE_KEY.test(key))).toEqual([]);
    const unknownTemplate = (key: string): boolean => {
      const name = TEMPLATE_KEY.exec(key)?.[1];
      return name !== undefined && !TEMPLATE_NAMES.some((template) => template === name);
    };
    expect(keysWhere(unknownTemplate)).toEqual([]);
  });

  it("records the text of every template string, and of no dictionary key, whose text the dictionary holds", () => {
    expect(keysWhere((key, entry) => key.startsWith("template:") && entry.text === undefined)).toEqual([]);
    expect(keysWhere((key, entry) => !key.startsWith("template:") && entry.text !== undefined)).toEqual([]);
  });

  it("never sends a fact to messages, and explains every string it keeps out of them or replaces", () => {
    expect(keysWhere((_, entry) => entry.class === "fact" && entry.action === "messages")).toEqual([]);
    const unexplained = (_: string, entry: RegisterEntry): boolean =>
      (entry.action !== "messages" || entry.replacement !== undefined) && entry.note.trim() === "";
    expect(keysWhere(unexplained)).toEqual([]);
  });

  it("classifies every key of the original design package's dictionary, in both languages, and nothing more", () => {
    expect(Object.keys(afoiDeli.i18n.el)).toHaveLength(SYSTEM_DICTIONARY_KEYS);
    expect(Object.keys(afoiDeli.i18n.en)).toHaveLength(SYSTEM_DICTIONARY_KEYS);
    const [el, en] = LANGS.map((lang) => [...SYSTEM_DICTIONARY[lang].keys()]);
    expect(en).toEqual(el);
    expect(dictionaryEntries.map(([key]) => key).sort()).toEqual([...el].sort());
  });

  it("classifies every Greek string written in the templates and in their behaviours", () => {
    const texts = templateEntries.map(([, entry]) => entry.text?.el ?? "");
    const pieces = greekStringsInTemplates();
    expect(pieces.length).toBeGreaterThan(50);
    const unregistered = pieces.filter((piece) => !NOT_SHOWN.has(piece) && !texts.some((text) => text.includes(piece)));
    expect(unregistered).toEqual([]);
    expect([...NOT_SHOWN.keys()].filter((piece) => !pieces.includes(piece))).toEqual([]);
  });

  it.each(LANGS)("records each template string as the original design package shows it in %s", (lang) => {
    const shown = systemText(lang);
    const missing = templateEntries.flatMap(([key, entry]) =>
      literalParts(entry.text?.[lang] ?? "")
        .filter((part) => !shown.includes(part))
        .map((part) => `${key}: ${JSON.stringify(part)}`),
    );
    expect(missing).toEqual([]);
  });
});

describe("messages/el.json and messages/en.json", () => {
  it("have the same keys, and only non-empty strings as values", () => {
    const [el, en] = LANGS.map((lang) => leaves(MESSAGES[lang]));
    expect([...en.keys()]).toEqual([...el.keys()]);
    for (const lang of LANGS) {
      const notText = [...leaves(MESSAGES[lang])].filter(([, value]) => typeof value !== "string" || value.trim() === "");
      expect(notText.map(([path]) => path), lang).toEqual([]);
    }
  });

  it.each(LANGS)("hold in %s every interface string where the register puts it, with the original design package's text or the noted replacement", (lang) => {
    const messages = leaves(MESSAGES[lang]);
    const wrong = entries.flatMap(([key, entry]) => {
      const expected = expectedMessage(key, entry, lang);
      const actual = messages.get(messagePath(key));
      if (expected === undefined || actual === expected) return [];
      return [`${messagePath(key)}: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`];
    });
    expect(wrong).toEqual([]);
  });

  it.each(LANGS)("hold in %s no string the register keeps out, and no fact's text under any key", (lang) => {
    const messages = leaves(MESSAGES[lang]);
    const keptOut = (key: string, entry: RegisterEntry): boolean =>
      expectedMessage(key, entry, lang) === undefined && messages.has(messagePath(key));
    expect(keysWhere(keptOut)).toEqual([]);
    const values = [...messages.values()].filter((value): value is string => typeof value === "string");
    // Every literal part of a fact, four characters or longer, so that punctuation between values does not count.
    const factParts = entries
      .filter(([, entry]) => entry.class === "fact")
      .flatMap(([key, entry]): [string, string][] => {
        const text = systemValue(key, entry, lang);
        if (typeof text !== "string") return [];
        return literalParts(text)
          .map((part) => part.trim())
          .filter((part) => part.length >= 4)
          .map((part): [string, string] => [key, part]);
      });
    const leaked = factParts.filter(([, part]) => values.some((value) => value.includes(part)));
    expect(leaked.map(([key, part]) => `${key}: ${part}`)).toEqual([]);
  });

  it.each(LANGS)("hold in %s nothing under ds or tpl that the register does not account for", (lang) => {
    const accounted = new Set(keysWhere((key, entry) => expectedMessage(key, entry, lang) !== undefined).map(messagePath));
    const unaccounted = [...leaves(MESSAGES[lang]).keys()].filter((path) => /^(?:ds|tpl)\./.test(path) && !accounted.has(path));
    expect(unaccounted).toEqual([]);
  });
});
