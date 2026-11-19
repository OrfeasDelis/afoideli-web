// lib/agent-api/schema-doc.ts: the JSON Schema of each record type comes from the site's own Zod schema, so a record that
// the schema accepts has every required key the JSON Schema names, and one with an unknown key is outside both.
import { describe, expect, it } from "vitest";
import { apiSchema } from "@/lib/agent-api/schema-doc";
import { contentFiles } from "../content/fixtures";

const schema = apiSchema() as { records: Record<string, { required?: string[]; properties?: Record<string, unknown>; additionalProperties?: boolean }> };

describe("apiSchema", () => {
  it("is built once per process", () => {
    expect(apiSchema()).toBe(apiSchema());
  });

  it.each([
    ["brand", "brands/brand-a.json"],
    ["collection", "collections/brand-a-collection-1.json"],
    ["product", "products/brand-a-product-1.json"],
    ["showroom", "showrooms/peristeri.json"],
    ["story", "moodboard/story-1.json"],
  ])("gives the %s record's keys as the site's schema has them", (type, file) => {
    const record = contentFiles("review")[file] as Record<string, unknown>;
    const json = schema.records[type];
    expect(json?.additionalProperties).toBe(false);
    for (const key of json?.required ?? []) expect(Object.keys(record)).toContain(key);
    for (const key of Object.keys(record)) expect(Object.keys(json?.properties ?? {})).toContain(key);
  });
});
