// BR-11: an address that names no page and no file answers a small plain Not found from proxy.ts, before any page is
// rendered. No page of the site holds a dot in its path (record slugs are SLUG_PATTERN, the prototype's own pages are
// plain words), so a dotted path that is no file (isFilePath: Next.js's own, an image folder's, robots.txt, sitemap.xml)
// is a browser's /favicon.ico or a bot's /.env.local, /wp-login.php, /package.json: each was the whole 207 KB Not found
// page, its search list included, rendered for nothing. It now answers «Not Found» in 9 bytes of plain text, with the
// strict policy of a file that may load nothing and run nothing. Old addresses of the redirects list are answered first,
// and the site password before both; an address without a dot still gets the site's own Not found page.
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { PREVIEWS } from "@/components/ds-preview";
import { servedPagePaths } from "@/components/prototype/site-pages";
import { SLUG_PATTERN } from "@/lib/content/constants";
import { FILE_CONTENT_SECURITY_POLICY } from "@/lib/security/headers";
import { isDottedPath, isFilePath } from "@/lib/security/paths";
import proxy from "../../proxy.ts";
import { answeredAtOnce } from "./answered-at-once";

// The page list reads content through lib/content, which only a server component may import.
vi.mock("server-only", () => ({}));

const ORIGIN = "http://localhost:3000";
const call = (path: string): Response => answeredAtOnce(proxy(new NextRequest(new URL(path, ORIGIN))));

const NO_PAGE_NO_FILE = ["/favicon.ico", "/.env.local", "/.git/config", "/wp-login.php", "/package.json", "/a.b/c", "/products/a.b", "/en/x.html", "/favicon%2Eico"];

describe("an address that names no page and no file", () => {
  it.each(NO_PAGE_NO_FILE)("answers %s with a small plain Not found that loads nothing, and renders no page", async (path) => {
    const response = call(path);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not Found");
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("content-security-policy")).toBe(FILE_CONTENT_SECURITY_POLICY);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBeNull();
  });

  it("is a dotted path that is no file of the site", () => {
    for (const path of NO_PAGE_NO_FILE) expect(isDottedPath(path) || isDottedPath(decodeURIComponent(path))).toBe(true);
    for (const path of NO_PAGE_NO_FILE) expect(isFilePath(path)).toBe(false);
    for (const path of ["/", "/contact", "/collections/kronos-kore", "/en/brands/kronos", "/no-such-page"]) expect(isDottedPath(path)).toBe(false);
  });

  it("leaves an address without a dot to the site's own Not found page, with its frame and the page policy", () => {
    const response = call("/no-such-page");
    expect(response.headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/no-such-page`);
    expect(response.headers.get("content-security-policy")).toMatch(/'nonce-[A-Za-z0-9+/]+={0,2}'/u);
  });

  it("passes every file path on as before", () => {
    for (const path of ["/robots.txt", "/sitemap.xml", "/media/kronos/kore/kore-p4-1.webp", "/brands/fantini.svg", "/_next/static/chunks/a.js"]) {
      expect(call(path).headers.get("x-middleware-next")).toBe("1");
    }
  });
});

describe("the pages the site serves", () => {
  it("hold no dot in their paths, so that no page is ever answered the small Not found", async () => {
    expect(SLUG_PATTERN.test("a.b")).toBe(false);
    const pages = await servedPagePaths();
    expect(pages.length).toBeGreaterThan(100);
    for (const path of [...pages, ...PREVIEWS.map(({ name }) => `/ds-preview/${name}`)]) expect(isDottedPath(path), path).toBe(false);
  });
});
