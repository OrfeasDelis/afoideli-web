// The content layer's boundary: `import "server-only"` sits in lib/content/index.ts alone, so the schemas, the checks
// and the adapters also run from the command line and in tests, while the layer itself never reaches a client bundle.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const CONTENT_DIR = join(import.meta.dirname, "..", "..", "lib", "content");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe("the server-only boundary", () => {
  it("is imported by lib/content/index.ts and by no other file of lib/content", () => {
    const importing = sourceFiles(CONTENT_DIR)
      .filter((file) => /^\s*import\s+["']server-only["'];?\s*$/m.test(readFileSync(file, "utf8")))
      .map((file) => relative(CONTENT_DIR, file).split(sep).join("/"));
    expect(importing).toEqual(["index.ts"]);
  });

  it("stops the layer from loading outside a server component", async () => {
    await expect(import("@/lib/content")).rejects.toThrow(/cannot be imported from a Client Component module/);
  });
});
