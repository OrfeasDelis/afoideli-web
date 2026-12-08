// Which escapes in a file's path proxy.ts refuses (lib/security/paths.ts, holdsRefusedEscape). In production every escape
// is refused: no address of the build holds one, and Next.js matches next.config.ts's header rules against the path as
// written while it reads the file at the path decoded. Under next dev, the build's own folder (/_next/static/) may also
// hold the escapes of next dev's chunk names, which Turbopack names after the files they hold and Next.js writes with
// encodeURIComponent: "[" and "]" (%5B, %5D) of [turbopack], [next] and [root-of-the-server], and "@" (%40) of a scoped
// package. Every other escape stays refused there, and every escape anywhere else.
import { describe, expect, it } from "vitest";
import type { RuntimeMode } from "@/lib/security/headers";
import { decodedOrSame, holdsRefusedEscape, isPagePath } from "@/lib/security/paths";

/** next dev's own chunk addresses, as Next.js 16.4.6 writes them in the pages of this site. */
const DEV_CHUNKS = [
  "/_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_0fb9-gqu7_t97._.js",
  "/_next/static/chunks/node_modules_%40swc_helpers_cjs_1r9vbqwj2323d._.js",
  "/_next/static/chunks/%5Bnext%5D_entry_page-loader_ts_0z3haqkb6-d3h._.js",
  "/_next/static/chunks/%5Broot-of-the-server%5D__0l4r13lr2xywy._.js",
  "/_next/static/chunks/%5Broot-of-the-server%5D__0l4r13lr2xywy._.js.map",
];

/** Paths without any escape: never refused for one. */
const PLAIN = ["/_next/static/chunks/a.js", "/_next/static/media/Manrope_300-s.p.3_i-1chjk1p50.woff2", "/media/kronos/kore/kore-p4-1.webp", "/robots.txt"];

/** Escaped paths refused in either mode, each with what its escape would change. */
const REFUSED_IN_BOTH: readonly (readonly [string, string])[] = [
  ["an escaped letter in a folder's name", "/%6Dedia/kronos/kore/kore-p4-1.webp"],
  ["an escaped slash", "/media%2Fkronos/kore/kore-p4-1.webp"],
  ["an escaped dot", "/media/kronos/kore/kore-p4-1%2Ewebp.x"],
  ["an escaped letter in a script's address", "/_next/static/chunks/%61.js"],
  ["escaped slashes that climb out of the build's folder once decoded", "/_next/static/chunks/..%2F..%2Fpackage.json"],
  ["escaped dots that climb out of the build's folder once decoded", "/_next/static/chunks/%2E%2E/%2E%2E/package.json"],
  ["escaped backslashes, a separator on Windows", "/_next/static/chunks/..%5C..%5Cpackage.json"],
  ["an escaped percent sign, which decodes into another escape", "/_next/static/chunks/%255Bturbopack%255D_x.js"],
  ["a control character beside an escaped bracket", "/_next/static/chunks/%1B%5B31mx.js"],
  ["a lone percent sign beside an escaped bracket", "/_next/static/chunks/%%5B5B.js"],
  ["brackets escaped in lower case, which Next.js never writes", "/_next/static/chunks/%5bturbopack%5d_x.js"],
  ["an escaped letter of an extension, which would dodge the download rule of PDFs", "/_next/static/media/sheet.0a1b2c.pd%66"],
  ["an escape in the build folder's own name", "/_next/st%61tic/chunks/%5Bturbopack%5D_x.js"],
  ["an escaped underscore before the build's folder", "/%5Fnext/static/chunks/%5Bturbopack%5D_x.js"],
  ["escaped brackets outside the build's folder", "/media/%5Bx%5D/kore-p4-1.webp"],
  ["an escaped @ outside the build's folder", "/brands/%40x.svg"],
];

const MODES: readonly RuntimeMode[] = ["production", "development"];

describe("an escape in a file's path", () => {
  it.each(MODES)("never refuses a path that holds none, in %s", (mode) => {
    for (const path of PLAIN) expect(holdsRefusedEscape(mode, path), path).toBe(false);
  });

  it.each(DEV_CHUNKS)("refuses next dev's chunk address %s in production, as every escape", (path) => {
    expect(holdsRefusedEscape("production", path)).toBe(true);
  });

  it.each(DEV_CHUNKS)("admits next dev's chunk address %s under next dev", (path) => {
    expect(holdsRefusedEscape("development", path)).toBe(false);
  });

  it.each(REFUSED_IN_BOTH)("refuses a path with %s, in production and under next dev alike", (_label, path) => {
    for (const mode of MODES) expect(holdsRefusedEscape(mode, path), mode).toBe(true);
  });

  it("admits under next dev only escapes that decode to a bracket or an @, none of which moves a path or its extension", () => {
    for (const path of DEV_CHUNKS) {
      const decoded = decodeURIComponent(path);
      expect(decoded.split("/").length).toBe(path.split("/").length);
      expect(decoded.split(".").length).toBe(path.split(".").length);
      expect([...decoded.matchAll(/[^A-Za-z0-9._~/-]/gu)].map(([character]) => character).every((character) => "[]@".includes(character))).toBe(true);
    }
  });
});

// A page's path, as proxy.ts and the password page's gate read it: neither a file's path (Next.js's own, an image folder's,
// robots.txt, the sitemap) nor any other dotted one, written as it is or decoded. Only a page is sent to the password
// page; a file is refused there.
describe("isPagePath", () => {
  it.each(["/", "/en", "/collections/kronos-kore", "/en/search", "/x%20y", "/x%25y", "/collections/%C0%AF", "/login"])("takes %s for a page", (path) => {
    expect(isPagePath(path)).toBe(true);
  });

  it.each([
    "/_next/static/chunks/a.js",
    "/_next/image",
    "/_vercel/insights",
    "/media/kronos/kore/kore-p4-1.webp",
    "/robots.txt",
    "/sitemap.xml",
    "/favicon.ico",
    "/%6Dedia/kronos/kore/kore-p4-1.webp",
    "/favicon%2Eico",
  ])("takes %s for no page", (path) => {
    expect(isPagePath(path)).toBe(false);
  });
});

describe("decodedOrSame", () => {
  it("decodes a path, and leaves one that cannot be decoded as it is", () => {
    expect(decodedOrSame("/x%20y")).toBe("/x y");
    expect(decodedOrSame("/collections/%C0%AF")).toBe("/collections/%C0%AF");
  });
});
