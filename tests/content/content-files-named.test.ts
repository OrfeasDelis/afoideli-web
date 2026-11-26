// Every fixed content file the content layer reads (lib/content/schemas/index.ts, CONTENT_FILE_FORMS: the site's
// settings, navigation, redirects and synonyms, the taxonomy) is one an agent can learn of: the agent API's schema
// document (GET /schema, lib/agent-api/schema-doc.ts) names what it holds and gives its schema, and the API's manual
// (docs/agent-api.md) names it. Without this, a fixed file added for a feature (the search's
// content/site/synonyms.json, say) is accepted and validated by the API, yet named to an agent by neither.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { apiSchema } from "@/lib/agent-api/schema-doc";
import { classifyFile, CONTENT_FILE_FORMS } from "@/lib/content/schemas";

const FIXED = [...new Set(CONTENT_FILE_FORMS.match(/\b[a-z]+\/[a-z]+\.json\b/gu) ?? [])];
const MANUAL = readFileSync(join(import.meta.dirname, "..", "..", "docs", "agent-api.md"), "utf8");
const doc = apiSchema() as { contentPaths: { recordOf: Readonly<Record<string, string>> }; records: Readonly<Record<string, { type?: string }>> };

describe("the fixed content files", () => {
  it("are those the content layer classifies, the synonyms among them", () => {
    expect(FIXED).toContain("site/synonyms.json");
    for (const path of FIXED) expect(classifyFile(path), path).not.toBeNull();
  });

  it.each(FIXED)("%s is named by the schema document, with its schema", (path) => {
    const record = doc.contentPaths.recordOf[path];
    expect(record, path).toBeDefined();
    expect(["object", "array"], path).toContain(doc.records[record ?? ""]?.type);
  });

  it.each(FIXED)("%s is named by the API's manual", (path) => {
    expect(MANUAL).toContain(`\`${path}\``);
  });

  it("gives the synonyms' schema as the site's: a group holds at least two words, in each language", () => {
    const record = doc.contentPaths.recordOf["site/synonyms.json"];
    const schema = doc.records[record ?? ""] as { properties?: Readonly<Record<string, { items?: { minItems?: number } }>> } | undefined;
    expect(schema?.properties?.el?.items?.minItems).toBe(2);
    expect(schema?.properties?.en?.items?.minItems).toBe(2);
  });
});
