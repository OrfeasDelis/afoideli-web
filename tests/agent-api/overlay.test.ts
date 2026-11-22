// lib/agent-api/overlay.ts: a changeset is validated by the site's own checkContent over content/ with the changeset laid
// over it, and public/ with its uploads beside the published files; plus what no schema can see. The content set is the
// data layer's review fixture (tests/content/fixtures.ts); every record added here has [PLACEHOLDER] copy, in review.
import { describe, expect, it } from "vitest";
import type { Operation } from "@/lib/agent-api/changeset-model";
import { overlayContent, overlayPublicFiles, validateOverlay, type OverlayInput } from "@/lib/agent-api/overlay";
import { contentFiles, memoryPublicFiles, setIn } from "../content/fixtures";

const AT = "2026-11-19T15:00:00.000Z";
const DIGEST = "b".repeat(64);
const published = contentFiles("review");
const publicFiles = memoryPublicFiles({ "/media/brand-a/existing/photo.png": { size: 100, width: 40, height: 30 } });

const text = (slot: string) => ({ el: `[PLACEHOLDER] ${slot}`, en: `[PLACEHOLDER] ${slot}` });
const image = (src: string | null, width: number | null, height: number | null) => ({ src, width, height, alt: text("Alt text"), rights: "none" });

const NEW_BRAND = { id: "brand-c", slug: "brand-c", status: "review", sources: [], name: "[PLACEHOLDER] Brand C", summary: text("Brand summary") };
const newCollection = (src: string | null, width: number | null, height: number | null) => ({
  ...(published["collections/brand-b-collection-1.json"] as object),
  status: "review",
  id: "brand-c-collection-1",
  slug: "brand-c-collection-1",
  brand: "brand-c",
  name: "[PLACEHOLDER] Collection C1",
  media: { card: image(src, width, height), hero: image(src, width, height) },
});

const putContent = (path: string, base: string | null = null): Operation => ({ kind: "put-content", path, sha256: DIGEST, bytes: 10, base, at: AT });
const deleteContent = (path: string, base: string = DIGEST): Operation => ({ kind: "delete-content", path, base, at: AT });
const putMedia = (path: string, width: number, height: number): Operation => ({
  kind: "put-media",
  path,
  sha256: DIGEST,
  bytes: 1234,
  format: "png",
  width,
  height,
  base: null,
  at: AT,
});

function input(operations: readonly Operation[], records: Readonly<Record<string, unknown>> = {}, overrides: Partial<OverlayInput> = {}): OverlayInput {
  const digests = new Map(operations.map((operation) => [operation.path, operation.path in published ? DIGEST : null] as const));
  return { published, digests, publicFiles, operations, records: new Map(Object.entries(records)), stage: "review", ...overrides };
}

const HERO = "/media/brand-c/brand-c-collection-1/hero.png";

describe("validateOverlay", () => {
  it("finds nothing in the published content alone", () => {
    expect(validateOverlay(input([]))).toEqual([]);
  });

  it("passes a new brand and collection whose photograph the same changeset uploads", () => {
    const operations = [putContent("brands/brand-c.json"), putContent("collections/brand-c-collection-1.json"), putMedia(HERO.slice(1), 40, 30)];
    const records = { "brands/brand-c.json": NEW_BRAND, "collections/brand-c-collection-1.json": newCollection(HERO, 40, 30) };
    expect(validateOverlay(input(operations, records))).toEqual([]);
  });

  it("passes a record that names a photograph public/ already holds", () => {
    const operations = [putContent("brands/brand-c.json"), putContent("collections/brand-c-collection-1.json")];
    const records = { "brands/brand-c.json": NEW_BRAND, "collections/brand-c-collection-1.json": newCollection("/media/brand-a/existing/photo.png", 40, 30) };
    expect(validateOverlay(input(operations, records))).toEqual([]);
  });

  it("reports a record that names a photograph neither public/ nor the changeset holds (integrity rule 4)", () => {
    const operations = [putContent("brands/brand-c.json"), putContent("collections/brand-c-collection-1.json")];
    const records = { "brands/brand-c.json": NEW_BRAND, "collections/brand-c-collection-1.json": newCollection(HERO, 40, 30) };
    expect(validateOverlay(input(operations, records))).toContainEqual({
      file: "collections/brand-c-collection-1.json",
      path: "media.card.src",
      rule: "rule-4",
      message: `${HERO} is not a file under public/`,
    });
  });

  it("reports a photograph whose recorded size is not the uploaded file's", () => {
    const operations = [putContent("brands/brand-c.json"), putContent("collections/brand-c-collection-1.json"), putMedia(HERO.slice(1), 40, 30)];
    const records = { "brands/brand-c.json": NEW_BRAND, "collections/brand-c-collection-1.json": newCollection(HERO, 41, 30) };
    const problems = validateOverlay(input(operations, records));
    expect(problems.some((item) => item.rule === "rule-4" && item.path === "media.card.width")).toBe(true);
  });

  it("reports a collection whose brand no record holds (the references of integrity rule 2)", () => {
    const records = { "collections/brand-c-collection-1.json": newCollection(null, null, null) };
    const problems = validateOverlay(input([putContent("collections/brand-c-collection-1.json")], records));
    expect(problems.some((item) => item.file === "collections/brand-c-collection-1.json" && item.message.includes("brand-c"))).toBe(true);
  });

  it("reports a deleted record that others still reference", () => {
    const problems = validateOverlay(input([deleteContent("brands/brand-b.json")]));
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.some((item) => item.file !== "brands/brand-b.json" && item.message.includes("brand-b"))).toBe(true);
  });

  it("applies a put in place of the published file", () => {
    const changed = setIn(published, "collections/brand-b-collection-1.json", ["brand"], "brand-x")["collections/brand-b-collection-1.json"];
    const problems = validateOverlay(input([putContent("collections/brand-b-collection-1.json", DIGEST)], { "collections/brand-b-collection-1.json": changed }));
    expect(problems.some((item) => item.file === "collections/brand-b-collection-1.json" && item.message.includes("brand-x"))).toBe(true);
  });

  it("refuses to delete a required file", () => {
    expect(validateOverlay(input([deleteContent("pages/home.json")]))).toContainEqual(
      expect.objectContaining({ file: "pages/home.json", path: "", rule: "file", message: expect.stringMatching(/required file cannot be deleted/u) }),
    );
  });

  it("refuses to delete a file that is not published", () => {
    expect(validateOverlay(input([deleteContent("brands/brand-z.json")]))).toContainEqual(
      expect.objectContaining({ file: "brands/brand-z.json", message: expect.stringMatching(/no such file/u) }),
    );
  });

  it("refuses to replace a file public/ already holds", () => {
    expect(validateOverlay(input([putMedia("media/brand-a/existing/photo.png", 40, 30)]))).toContainEqual(
      expect.objectContaining({ file: "media/brand-a/existing/photo.png", message: expect.stringMatching(/never replaced/u) }),
    );
  });

  it("refuses an operation on a file that changed after it was made, or appeared after it was made", () => {
    const changed = validateOverlay(
      input([putContent("brands/brand-b.json", "c".repeat(64))], { "brands/brand-b.json": published["brands/brand-b.json"] }),
    );
    expect(changed).toContainEqual(expect.objectContaining({ file: "brands/brand-b.json", message: expect.stringMatching(/changed after the operation/u) }));
    const appeared = validateOverlay(input([putContent("brands/brand-b.json", null)], { "brands/brand-b.json": published["brands/brand-b.json"] }));
    expect(appeared).toContainEqual(expect.objectContaining({ file: "brands/brand-b.json", message: expect.stringMatching(/added this file/u) }));
  });

  it("checks with the gates of the stage: production adds the publish gates", () => {
    const problems = validateOverlay(input([], {}, { stage: "production" }));
    expect(problems.some((item) => item.rule.startsWith("gate-"))).toBe(true);
  });

  it("lists problems in the order of the site's own reports", () => {
    const problems = validateOverlay(input([deleteContent("pages/home.json"), deleteContent("brands/brand-b.json")]));
    const keys = problems.map((item) => `${item.file}\u0000${item.path}`);
    expect(keys).toEqual([...keys].sort());
  });
});

describe("the overlays", () => {
  it("lay puts over content/ and take deletes out of it, leaving the published set as it was", () => {
    const records = new Map<string, unknown>([["brands/brand-c.json", NEW_BRAND]]);
    const files = overlayContent(published, [putContent("brands/brand-c.json"), deleteContent("brands/brand-b.json")], records);
    expect(files["brands/brand-c.json"]).toEqual(NEW_BRAND);
    expect("brands/brand-b.json" in files).toBe(false);
    expect("brands/brand-b.json" in published).toBe(true);
  });

  it("show the changeset's uploads beside public/'s files, a document with no pixel size", () => {
    const pdf: Operation = { kind: "put-media", path: "media/a/b/sheet.pdf", sha256: DIGEST, bytes: 999, format: "pdf", width: null, height: null, base: null, at: AT };
    const files = overlayPublicFiles(publicFiles, [putMedia("media/a/b/c.png", 8, 6), pdf]);
    expect(files.dimensions("/media/a/b/c.png")).toEqual({ width: 8, height: 6 });
    expect(files.size("/media/a/b/sheet.pdf")).toBe(999);
    expect(files.dimensions("/media/a/b/sheet.pdf")).toBeNull();
    expect(files.size("/media/brand-a/existing/photo.png")).toBe(100);
    expect(files.size("/media/none.png")).toBeNull();
  });
});

describe("a record with status placeholder (CN-09)", () => {
  it("is a problem of the changeset that puts it, wherever it came from", () => {
    const path = "brands/brand-c.json";
    const problems = validateOverlay({
      published,
      digests: new Map([[path, null]]),
      publicFiles,
      operations: [putContent(path)],
      records: new Map([[path, { ...NEW_BRAND, status: "placeholder" }]]),
      stage: "review",
    });
    expect(problems).toContainEqual(expect.objectContaining({ file: path, path: "status", rule: "placeholder-status" }));
  });
});
