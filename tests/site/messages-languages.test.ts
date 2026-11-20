// The interface text in both languages (round 17: the site launches in Greek and English). messages/el.json and
// messages/en.json hold the same keys in the same order, every value a non-empty string; a message names the same
// {arguments} and the same <tags> in both, so no value the page passes is lost in one language; and the English file
// holds no Greek letter, but for the Greek language's own name, which the language switch reads to a visitor in Greek.
import { describe, expect, it } from "vitest";
import elMessages from "../../messages/el.json";
import enMessages from "../../messages/en.json";

type Leaf = readonly [path: string, value: unknown];

function isGroup(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Every leaf of the nested messages, by dotted path, in the file's order. */
function leaves(value: unknown, prefix = ""): readonly Leaf[] {
  if (!isGroup(value)) return [];
  return Object.entries(value).flatMap(([key, item]): readonly Leaf[] => {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    return isGroup(item) ? leaves(item, path) : [[path, item]];
  });
}

const EL = leaves(elMessages);
const EN = leaves(enMessages);
const enByPath = new Map(EN);

/** The ICU arguments a message names, plural and select arguments by their name: «{count, plural, …}» gives count. */
function argumentsOf(message: string): readonly string[] {
  return [...new Set([...message.matchAll(/\{\s*([A-Za-z][A-Za-z0-9]*)\s*[,}]/gu)].map((match) => match[1] ?? ""))].sort();
}

/** The rich-text tags a message holds: «<link>…</link>» gives link. */
function tagsOf(message: string): readonly string[] {
  return [...new Set([...message.matchAll(/<\/?([a-z][a-z0-9]*)>/gu)].map((match) => match[1] ?? ""))].sort();
}

const GREEK = /[Ͱ-Ͽἀ-῿]/u;
/** The one English message that is Greek on purpose: the Greek language's name in Greek, as the switch reads it. */
const GREEK_IN_ENGLISH: ReadonlySet<string> = new Set(["tpl.header.langNameEl"]);

describe("messages/el.json and messages/en.json", () => {
  it("hold the same keys, in the same order", () => {
    expect(EN.map(([path]) => path)).toEqual(EL.map(([path]) => path));
  });

  it("hold only non-empty strings", () => {
    const empty = (leaves: readonly Leaf[]): readonly string[] => leaves.filter(([, value]) => typeof value !== "string" || value.trim() === "").map(([path]) => path);
    expect(empty(EL)).toEqual([]);
    expect(empty(EN)).toEqual([]);
  });

  it("name the same arguments and the same tags in both languages", () => {
    const differ = EL.flatMap(([path, value]) => {
      const english = enByPath.get(path);
      if (typeof value !== "string" || typeof english !== "string") return [];
      const same = argumentsOf(value).join() === argumentsOf(english).join() && tagsOf(value).join() === tagsOf(english).join();
      return same ? [] : [`${path}: ${JSON.stringify(value)} / ${JSON.stringify(english)}`];
    });
    expect(differ).toEqual([]);
  });

  it("write no Greek in English, but the Greek language's own name", () => {
    const greek = EN.filter(([path, value]) => typeof value === "string" && GREEK.test(value) && !GREEK_IN_ENGLISH.has(path)).map(([path]) => path);
    expect(greek).toEqual([]);
    expect([...GREEK_IN_ENGLISH].every((path) => GREEK.test(String(enByPath.get(path))))).toBe(true);
  });

  it("are read by the checks above: an argument, a tag and a Greek letter are found where they are", () => {
    expect(argumentsOf("{count, plural, one {# result} other {# results}} for {query}")).toEqual(["count", "query"]);
    expect(tagsOf("Or <link>ask an adviser</link>.")).toEqual(["link"]);
    expect(GREEK.test("Ελληνικά")).toBe(true);
    expect(GREEK.test("English")).toBe(false);
  });
});
