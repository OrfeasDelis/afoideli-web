// No tracking tag: no page of the site loads a script, a pixel or a tag manager from another host. The page policy admits
// scripts with the response's nonce alone, and images from the site and, with MEDIA_BASE_URL, the picture store's /media/
// folder (lib/security/headers.ts); and no file of app/ or components/ writes one: no Next.js Script component, no
// <script src>, no known tracker's host. The structured data of a showroom is the one <script> a page writes, inline
// JSON, not a script that runs. The owner's tracking with a consent banner is on the launch list, not built
// (docs/launch-list.md); when it comes, this test changes with it. tests/e2e/site-password.spec.ts watches the browser
// load nothing from another host.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/security/headers";

const ROOT = join(import.meta.dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(?:ts|tsx|js|mjs)$/u.test(entry.name) ? [full] : [];
  });
}

/** What a tracking tag writes: Next.js's Script component, a script loaded by address, or a known tracker's host or call. */
const TRACKING = [
  /from\s+["']next\/script["']/u,
  /<script\b[^>]*\bsrc=/u,
  /googletagmanager|google-analytics|gtag\(|\bfbq\(|connect\.facebook\.net|@vercel\/analytics|@vercel\/speed-insights|plausible\.io|hotjar|clarity\.ms|segment\.(?:io|com)/u,
];

describe("tracking", () => {
  it("is written by no file of app/ or components/", () => {
    const files = [...sourceFiles(join(ROOT, "app")), ...sourceFiles(join(ROOT, "components"))];
    expect(files.length).toBeGreaterThan(100);
    const found = files.flatMap((file) => {
      const text = readFileSync(file, "utf8");
      return TRACKING.filter((pattern) => pattern.test(text)).map((pattern) => `${relative(ROOT, file).split(sep).join("/")}: ${String(pattern)}`);
    });
    expect(found).toEqual([]);
  });

  it("is in no dependency of the site", () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { readonly dependencies: Readonly<Record<string, string>> };
    expect(Object.keys(manifest.dependencies).filter((name) => /analytics|insights|gtag|tag-?manager|pixel|segment|hotjar/iu.test(name))).toEqual([]);
  });

  it("could not run: the page policy admits scripts with the response's nonce alone, and no other host for images", () => {
    const policy = contentSecurityPolicy("production", "bm9uY2Vub25jZW5vbmNlMQ==");
    expect(policy).toContain("script-src 'self' 'nonce-bm9uY2Vub25jZW5vbmNlMQ==' 'strict-dynamic';");
    expect(policy).toContain("img-src 'self' data:;");
    expect(policy).toContain("connect-src 'self';");
  });
});
