// content/ holds no placeholder record (round 17: R-14 made the placeholder seed test fixtures; CN-09 had the agent API
// refuse one; wave 9, the owner's «Yes» to «Should npm run content:check itself refuse placeholder records?»). One rule,
// lib/content/integrity/placeholder-records.ts: npm run content:check reports it at both stages
// (tests/scripts/content-check.test.ts), the agent API's refusal reads it at a put and at a validation (tests/agent-api),
// and the seed test reads it to prove that content/ holds none (seed-fixtures.test.ts). It is a rule of the served
// folder, not of every content set: the loader and the integrity pass still take a placeholder record, as the tests'
// fixtures are.
import { describe, expect, it } from "vitest";
import { NO_PLACEHOLDER_RECORD, placeholderRecordProblems, placeholderStatusProblem } from "@/lib/content/integrity/placeholder-records";
import { readContentDir } from "@/lib/content/sources/files";
import { checkContent } from "@/lib/content/sources/load";
import { contentFiles } from "./fixtures";

const statusOf = (value: unknown): unknown => (typeof value === "object" && value !== null ? (value as { status?: unknown }).status : undefined);

describe("the rule that content/ holds no placeholder record", () => {
  it("is one problem at a record's status when the status is placeholder, saying what to write instead", () => {
    expect(placeholderStatusProblem("brands/brand-a.json", { id: "brand-a", status: "placeholder" })).toEqual({
      file: "brands/brand-a.json",
      path: "status",
      rule: "gate-placeholder",
      message: NO_PLACEHOLDER_RECORD,
    });
    expect(NO_PLACEHOLDER_RECORD).toMatch(/^content\/ holds no placeholder record: write it with status "review"/u);
  });

  it.each([["review"], ["published"], [undefined], ["Placeholder"]])("is no problem for a record whose status is %s", (status) => {
    expect(placeholderStatusProblem("brands/brand-a.json", { id: "brand-a", status })).toBeNull();
  });

  it.each([[null], [[{ status: "placeholder" }]], ["placeholder"], [3]])("is no problem for a value that is no record (%j)", (value) => {
    expect(placeholderStatusProblem("brands/brand-a.json", value)).toBeNull();
  });

  it("finds every placeholder record of a content folder, in the order of the site's reports", () => {
    const files = contentFiles();
    const placeholders = Object.entries(files)
      .filter(([, value]) => statusOf(value) === "placeholder")
      .map(([file]) => file)
      .sort();

    expect(placeholders.length).toBeGreaterThan(10);
    expect(placeholderRecordProblems(files).map((item) => `${item.file} ${item.path}`)).toEqual(placeholders.map((file) => `${file} status`));
  });

  it("finds none in content/ today", async () => {
    expect(placeholderRecordProblems(await readContentDir("content"))).toEqual([]);
  });

  it("is not a rule of every content set: the integrity pass still takes the fixtures' placeholder records", () => {
    expect(checkContent(contentFiles()).problems).toEqual([]);
  });
});
