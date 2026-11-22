// Round 17, wave 8 (CN-10): every page is rendered for its request (the locale layout's `dynamic`), so a route's
// `dynamicParams` decides nothing and GitHub's line removed it from every page (round 18). No file under app/ exports it
// again, so that the next page does not copy it from the one that did.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const APP = join(import.meta.dirname, "..", "..", "app");

/** Every TypeScript file under app/. */
function sources(dir: string): readonly string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/u.test(entry.name) ? [path] : [];
  });
}

describe("the routes under app/ (CN-10)", () => {
  it("export no dynamicParams", () => {
    const files = sources(APP);
    expect(files.length).toBeGreaterThan(20);
    expect(files.filter((file) => /export\s+const\s+dynamicParams\b/u.test(readFileSync(file, "utf8"))).map((file) => relative(APP, file))).toEqual([]);
  });
});
