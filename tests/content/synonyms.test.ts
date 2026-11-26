// content/site/synonyms.json, a short list the owner edits so that the search finds the words visitors type («βρύση»
// for «μπαταρία»): groups of words that find one another, one list for each language. content:check reads it with its
// schema (single words in lower case, two or more to a group) and holds it to the rule the owner was given: every group
// leads to something the site holds, so at least one of its words, in any of its forms, is in the records or the
// categories of that language; and a word belongs to one group. The site reads the file once per server process, as it
// reads the taxonomy.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkContent } from "@/lib/content/sources/load";
import { SynonymsSchema } from "@/lib/content/schemas/site";
import { classifyFile } from "@/lib/content/schemas/index";
import { synonymsIn } from "@/lib/content/synonyms";
import { contentFiles, withFile } from "./fixtures";

const FILE = "site/synonyms.json";
const made: string[] = [];

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function problemsWith(synonyms: unknown): readonly { readonly path: string; readonly rule: string; readonly message: string }[] {
  return checkContent(withFile(contentFiles(), FILE, synonyms)).problems.filter((item) => item.file === FILE);
}

describe("the synonyms file", () => {
  it("is a content file of its own kind", () => {
    expect(classifyFile(FILE)).toEqual({ kind: "synonyms" });
  });

  it("holds groups of two or more single words in lower case, one list per language", () => {
    expect(SynonymsSchema.safeParse({ el: [["βρύση", "μπαταρία"]], en: [["tap", "faucet", "mixer"]] }).success).toBe(true);
    expect(SynonymsSchema.safeParse({ el: [], en: [] }).success).toBe(true);
    expect(SynonymsSchema.safeParse({ el: [["βρύση"]], en: [] }).success).toBe(false);
    expect(SynonymsSchema.safeParse({ el: [["έπιπλο μπάνιου", "έπιπλα"]], en: [] }).success).toBe(false);
    expect(SynonymsSchema.safeParse({ el: [["Βρύση", "μπαταρία"]], en: [] }).success).toBe(false);
    expect(SynonymsSchema.safeParse({ el: [], en: [], de: [] }).success).toBe(false);
  });

  it("passes when each group has a word that the records or the categories hold, in any of its forms", () => {
    expect(problemsWith({ el: [["πλακάκι", "πλακίδιο"]], en: [["tile", "ceramic"]] })).toEqual([]);
  });

  it("refuses a group none of whose words the site holds, naming the group", () => {
    const problems = problemsWith({ el: [["πλακάκι", "πλακίδιο"], ["βρύση", "κρουνός"]], en: [] });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ path: "el[1]", rule: "synonyms" });
    expect(problems[0]?.message).toMatch(/leads to nothing the site holds/u);
  });

  it("refuses a word in two groups of a language, in any of its forms", () => {
    const problems = problemsWith({ el: [["πλακάκι", "πλακίδιο"], ["πλακάκια", "κεραμικό"]], en: [] });
    expect(problems.map((item) => item.path)).toEqual(["el[1][0]"]);
    expect(problems[0]?.message).toMatch(/also in group 1/u);
  });

  it("is read once per process for a folder, one list per language, and is no list at all when the file is absent", () => {
    const dir = mkdtempSync(join(tmpdir(), "synonyms-"));
    made.push(dir);
    expect(synonymsIn(dir, "el")).toEqual([]);
    mkdirSync(join(dir, "site"));
    const other = mkdtempSync(join(tmpdir(), "synonyms-"));
    made.push(other);
    mkdirSync(join(other, "site"));
    writeFileSync(join(other, FILE), JSON.stringify({ el: [["βρύση", "μπαταρία"]], en: [["tap", "mixer"]] }));
    expect(synonymsIn(other, "el")).toEqual([["βρύση", "μπαταρία"]]);
    expect(synonymsIn(other, "en")).toEqual([["tap", "mixer"]]);
    writeFileSync(join(other, FILE), JSON.stringify({ el: [], en: [] }));
    expect(synonymsIn(other, "el")).toEqual([["βρύση", "μπαταρία"]]);
  });

  it("names the file when it fails its schema", () => {
    const dir = mkdtempSync(join(tmpdir(), "synonyms-"));
    made.push(dir);
    mkdirSync(join(dir, "site"));
    writeFileSync(join(dir, FILE), JSON.stringify({ el: [["μόνη"]], en: [] }));
    expect(() => synonymsIn(dir, "el")).toThrow(/site\/synonyms\.json/u);
  });
});
