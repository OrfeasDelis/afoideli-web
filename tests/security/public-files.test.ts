// public/ is served as it is, to anyone (RD-23): it holds the site's pictures and documents only, each under an image
// folder (lib/security/images.ts), and no data. A file the code imports, as the category photographs' credits are, is
// read at build time and needs no address: it lives beside its reader, so that nothing the code reads is served for it.
import { readdirSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/** What public/ may hold: photographs and logos, and the documents the agent API may add (lib/agent-api's media paths). */
const SERVED_KINDS: ReadonlySet<string> = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg", ".pdf"]);

describe("public/", () => {
  it("holds pictures and documents only, never a data file", () => {
    const files = readdirSync("public", { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative("public", join(entry.parentPath, entry.name)).split(sep).join("/"));
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((file) => !SERVED_KINDS.has(extname(file).toLowerCase()))).toEqual([]);
  });
});
