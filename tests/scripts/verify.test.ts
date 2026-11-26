import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it } from "vitest";
import {
  checkHardcodedStyles,
  checkLinks,
  checkRecordPages,
  checkSpecValues,
  classifyHref,
  crawlLimit,
  extractHrefs,
  hasId,
  hasSource,
  isPlaceholderValue,
  newerThan,
  pageFacts,
  publicPath,
  scanText,
  specValues,
  toInternalRoute,
} from "../../scripts/verify.ts";
import type { JsonObject, SiteOutput } from "../../scripts/verify.ts";

// Colour and font samples are assembled from fragments so that this file holds no literal itself.
const HASH = "#";
const FN = (name: string, args: string): string => `${name}(${args})`;
const FONT_FAMILY_CSS = "font-" + "family";
const FONT_FAMILY_JS = "font" + "Family";

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "verify-"));
  made.push(dir);
  return dir;
}
function writeRecord(contentDir: string, folder: string, record: JsonObject): void {
  mkdirSync(join(contentDir, folder), { recursive: true });
  writeFileSync(join(contentDir, folder, `${String(record.id)}.json`), JSON.stringify(record));
}
afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

describe("addresses", () => {
  it("maps visitor paths to prerendered routes and back", () => {
    expect(toInternalRoute("/")).toBe("/el");
    expect(toInternalRoute("/brands/brand-a/")).toBe("/el/brands/brand-a");
    expect(toInternalRoute("/en")).toBe("/en");
    expect(toInternalRoute("/en/products")).toBe("/en/products");
    expect(publicPath("/el")).toBe("/");
    expect(publicPath("/el/collections")).toBe("/collections");
    expect(publicPath("/en/collections")).toBe("/en/collections");
  });

  it("classifies hrefs", () => {
    const origins = ["https://www.example.test"];
    expect(classifyHref("#enquiry", origins)).toEqual({ kind: "fragment", id: "enquiry" });
    expect(classifyHref("/contact?type=info#enquiry", origins)).toEqual({ kind: "internal", pathname: "/contact", id: "enquiry" });
    expect(classifyHref("https://www.example.test/en", origins)).toEqual({ kind: "internal", pathname: "/en", id: "" });
    expect(classifyHref("https://maps.example.org/x", origins)).toEqual({ kind: "external" });
    expect(classifyHref("tel:2105772304", origins)).toEqual({ kind: "external" });
    expect(classifyHref("", origins).kind).toBe("invalid");
    expect(classifyHref("brands", origins).kind).toBe("invalid");
  });

  it("extracts anchors and canonical or alternate links, decoding entities", () => {
    const html =
      '<link rel="stylesheet" href="/x.css"><link rel="canonical" href="https://www.example.test/">' +
      '<a class="ad-link" href="/contact?type=info&amp;showroom=kolonaki#enquiry">x</a><a href=\'#main\'>y</a>';
    expect(extractHrefs(html)).toEqual(["/contact?type=info&showroom=kolonaki#enquiry", "#main", "https://www.example.test/"]);
  });
});

describe("check 1: record pages", () => {
  it("passes when each record has a page in both languages and names the ones missing", () => {
    const content = tempDir();
    writeRecord(content, "brands", { id: "brand-a", slug: "brand-a" });
    writeRecord(content, "products", { id: "brand-a-product-1", slug: "brand-a-product-1" });
    const all = new Set(["/el", "/en", "/el/brands/brand-a", "/en/brands/brand-a", "/el/products/brand-a-product-1", "/en/products/brand-a-product-1"]);
    expect(checkRecordPages(content, all).problems).toEqual([]);
    expect(checkRecordPages(content, all).summary).toBe("2 records × 2 languages (el, en) = 4 pages");
    all.delete("/en/products/brand-a-product-1");
    expect(checkRecordPages(content, all).problems).toEqual([
      expect.stringContaining("no page answers 200 at /en/products/brand-a-product-1"),
    ]);
  });

  it("counts a record whose page leads with a permanent redirect to a page that answers 200, as a kitchen composition's does (round 17, R-51)", () => {
    const content = tempDir();
    writeRecord(content, "products", { id: "brand-a-composition-1", slug: "brand-a-composition-1" });
    const served = new Set(["/el/collections/brand-a-kitchens", "/en/collections/brand-a-kitchens"]);
    const redirects = new Map([
      ["/el/products/brand-a-composition-1", "/el/collections/brand-a-kitchens"],
      ["/en/products/brand-a-composition-1", "/en/collections/brand-a-kitchens"],
    ]);
    expect(checkRecordPages(content, served, redirects).problems).toEqual([]);
    expect(checkRecordPages(content, served, new Map([["/el/products/brand-a-composition-1", "/el/nowhere"]])).problems).toEqual([
      expect.stringContaining("no page answers 200 at /products/brand-a-composition-1"),
      expect.stringContaining("no page answers 200 at /en/products/brand-a-composition-1"),
    ]);
  });

  // A record whose one page stands elsewhere answers at its own address with a permanent redirect (round 14: a kitchen
  // composition leads to its place on the collection page). That is an address that works, by decision, so it passes
  // and the summary counts it; a temporary redirect promises nothing and is still listed. (Round 18's test, merged in
  // round 17: both languages are asked for, and a permanent redirect counts only when the page it leads to answers 200.)
  it("accepts a record whose address leads to its page for good, and counts it", () => {
    const content = tempDir();
    writeRecord(content, "products", { id: "brand-a-product-1", slug: "brand-a-product-1" });
    writeRecord(content, "products", { id: "brand-a-product-2", slug: "brand-a-product-2" });
    writeRecord(content, "products", { id: "brand-a-product-3", slug: "brand-a-product-3" });
    const result = checkRecordPages(
      content,
      new Set(["/el", "/en", "/el/products/brand-a-product-3", "/en/products/brand-a-product-3"]),
      new Map([
        ["/el/products/brand-a-product-1", "/el/products/brand-a-product-3"],
        ["/en/products/brand-a-product-1", "/en/products/brand-a-product-3"],
      ]),
      new Map([
        ["/el/products/brand-a-product-1", 308],
        ["/en/products/brand-a-product-1", 308],
        ["/el/products/brand-a-product-2", 307],
        ["/en/products/brand-a-product-2", 307],
      ]),
    );
    expect(result.problems).toEqual([
      expect.stringMatching(/no page answers 200 at \/products\/brand-a-product-2 \(it answers 307, a temporary redirect\)$/),
      expect.stringMatching(/no page answers 200 at \/en\/products\/brand-a-product-2 \(it answers 307, a temporary redirect\)$/),
    ]);
    expect(result.summary).toBe("3 records × 2 languages (el, en) = 6 pages, 2 of them permanent redirects to their pages");
  });
});

describe("check 3: where it does not look (round 17, R-51)", () => {
  const write = (root: string, file: string, text: string): void => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };

  it("leaves out the documentation and the brands' own logo files, and still finds a literal in a stylesheet", () => {
    const root = tempDir();
    write(root, "docs/history/round-17/punch-list.json", JSON.stringify({ quoted: `${HASH}857d72` }));
    write(root, "public/brands/maker.svg", `<svg><path fill="${HASH}c00d0d"/></svg>`);
    write(root, "styles/base.css", `.a{color:${HASH}111111}`);
    expect(checkHardcodedStyles(root).problems).toEqual([expect.stringMatching(/^styles\/base\.css:1 /u)]);
  });

  // Round 17, wave 6: the makers' collected data is the makers' words as printed, a colour value among them (Mutina's
  // collected.json names two), and their pages and logos as saved: data and evidence, never a source of the site's styles.
  it("leaves out the makers' collected data under scraping/, and still lists the stylesheets", () => {
    const root = tempDir();
    write(root, "scraping/MUTINA/FACES-FIGURES/data/collected.json", JSON.stringify({ colours: [{ name: "Clay", hex: `${HASH}b0663c` }] }));
    write(root, "scraping/EUVAL/MATHERIA/raw/page.html", `<style>.x{color:${FN("rgb", "1, 2, 3")}}</style>`);
    write(root, "scraping/_logos/maker.svg", `<svg><path fill="${HASH}c00d0d"/></svg>`);
    write(root, "styles/pages/home.css", `.a{color:${HASH}2b2a27}`);
    write(root, "styles/pages/brands.css", `.b{background:${FN("rgba", "0, 0, 0, .5")}}`);
    expect(checkHardcodedStyles(root).problems).toEqual([expect.stringMatching(/^styles\/pages\/brands\.css:1 /u), expect.stringMatching(/^styles\/pages\/home\.css:1 /u)]);
  });
});

describe("check 2: internal links", () => {
  const page = (body: string): string => `<html><body>${body}</body></html>`;
  const build = (pages: Record<string, string>, shortfall: readonly string[] = []): SiteOutput => ({
    served: new Set([...Object.keys(pages), "/sitemap.xml"]),
    unserved: new Map(),
    pages: new Map(Object.entries(pages).map(([route, html]) => [route, pageFacts(html)])),
    shortfall,
  });

  it("fails when the crawl stopped short", () => {
    expect(checkLinks(build({}, ["the crawl stopped at 5000 pages"]), tempDir(), []).problems).toEqual(["the crawl stopped at 5000 pages"]);
  });

  it("accepts links to prerendered routes, public files and ids on the page", () => {
    const pub = tempDir();
    writeFileSync(join(pub, "file.pdf"), "");
    const result = checkLinks(
      build({
        "/el": page('<a href="/brands">b</a><a href="/en">en</a><a href="#main">skip</a><main id="main"></main><a href="/file.pdf">f</a>'),
        "/el/brands": page('<a href="/#main">home</a><a href="/sitemap.xml">s</a>'),
        "/en": page('<a href="/">el</a><main id="main"></main>'),
      }),
      pub,
      [],
    );
    expect(result.problems).toEqual([]);
  });

  it("reports missing routes, missing ids and /el-prefixed links", () => {
    const result = checkLinks(
      build({ "/el": page('<a href="/nowhere">x</a><a href="#enquiry">y</a><a href="/el/brands">z</a>') }),
      tempDir(),
      [],
    );
    expect(result.problems).toEqual([
      "/: /nowhere points to no route",
      "/: #enquiry names no element on the page",
      expect.stringContaining("uses the /el prefix"),
    ]);
  });
});

describe("what a page keeps for checks 1 and 2 (wave 8, CD-08)", () => {
  // The crawl keeps each page's links and ids, never its HTML: at ten times the catalogue the pages' HTML outgrew the
  // machine's memory. What it keeps must answer every question the HTML answered.
  it("keeps the page's hrefs as extractHrefs reads them, and the id of every element", () => {
    const html = '<link rel="canonical" href="/x"><main id="main"><a href="/a#top">a</a><h2 id = \'top\'>t</h2><p data-id="no">n</p></main>';
    const facts = pageFacts(html);
    expect(facts.hrefs).toEqual(extractHrefs(html));
    expect([...facts.ids].sort()).toEqual(["main", "top"]);
  });

  // A regular expression's match is, in V8, a slice that keeps the whole string it was taken from alive: kept as matched,
  // the links and ids of ten times today's catalogue held every page, 4.5 GB, as the HTML itself had (seen at 21:13).
  it("keeps no part of the page's HTML alive: its links and ids are strings of their own", () => {
    setFlagsFromString("--expose-gc");
    const gc = runInNewContext("gc") as () => void;
    // About 1.1 MB in memory each: Greek text is stored at two bytes a character.
    const page = (i: number): string => `<main id="main-of-page-${i}"><p>${"Πλακάκια και είδη υγιεινής. ".repeat(20_000)}</p><a href="/collections/kronos-kore-${i}#main-of-page-${i}">x</a></main>`;
    gc();
    const before = process.memoryUsage().heapUsed;
    const kept = Array.from({ length: 40 }, (_, i) => pageFacts(page(i)));
    gc();
    const held = process.memoryUsage().heapUsed - before;
    expect(kept.map((facts) => [facts.hrefs.length, facts.ids.size])).toEqual(Array.from({ length: 40 }, () => [1, 1]));
    expect(held, "bytes the kept facts of 40 pages of 1.1 MB hold").toBeLessThan(8 * 1024 * 1024);
  });

  it("finds each id hasId finds on the HTML, even where a broken attribute runs into the next", () => {
    const html = '<p id="x id="y">a</p><span id="it\'s">b</span><div\nid="z">c</div><i data-id="d">d</i>';
    for (const id of ["x id=", "y", "it's", "z", "d", "q"]) expect(pageFacts(html).ids.has(id), id).toBe(hasId(html, id));
  });
});

describe("the crawl's limit (wave 8, CD-08)", () => {
  // Derived from the records, not fixed: 5,000 pages stopped a catalogue ten times today's (7,236 record pages). Twice
  // the record pages, and a thousand more for the site's own pages, leaves a crawl that never ends as the only one it stops.
  it("is twice the record pages, plus a thousand", () => {
    expect(crawlLimit(0)).toBe(1000);
    expect(crawlLimit(846)).toBe(2692);
    expect(crawlLimit(7236)).toBe(15472);
  });
});

describe("check 3: hardcoded colours and fonts", () => {
  it("finds colour literals, colour functions, named colours and font families", () => {
    const css = [
      `.a { color: ${HASH}fff; }`,
      `.b { background: ${FN("rg" + "ba", "0, 0, 0, 0.5")}; }`,
      `.c { border: 1px solid ${"bl" + "ack"}; }`,
      `.d { ${FONT_FAMILY_CSS}: ${"Ari" + "al"}, sans-serif; }`,
    ].join("\n");
    expect(scanText(css).map((h) => h.line)).toEqual([1, 2, 3, 4]);
  });

  it("finds colours in style objects and attributes", () => {
    const tsx = `const s = { color: "${"whi" + "te"}" };\nconst i = <path fill="${HASH}abcdef" />;\nconst f = { ${FONT_FAMILY_JS}: "${"Geor" + "gia"}" };`;
    expect(scanText(tsx).map((h) => h.line)).toEqual([1, 2, 3]);
  });

  it("allows tokens, keywords and anchors", () => {
    const ok = [
      ".a { color: var(--color-text-primary); border-color: var(--color-feedback-error); }",
      ".b { background: transparent; fill: currentColor; font-family: var(--font-sans); }",
      'const link = <a href="#main">skip</a>; const ref = "PV#001";',
    ].join("\n");
    expect(scanText(ok)).toEqual([]);
  });
});

// Round 17, wave 8, phase two: check 3 reads what git tracks, and the new files it would track, never what it ignores, so
// that the evidence folders the owner keeps beside the site (reference/, product-pages-drafts/: other sites' pages, with
// their own colours) cannot fail it on his computer; a tracked file with a colour literal still does, wherever it lies.
describe("check 3: the files git tracks", () => {
  const git = (root: string, ...args: string[]): void => {
    execFileSync("git", ["-C", root, ...args], { stdio: "ignore" });
  };
  const write = (root: string, file: string, text: string): void => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const checkout = (): string => {
    const root = tempDir();
    git(root, "init", "--quiet");
    write(root, ".gitignore", "product-pages-drafts/\nreference/\nnotes/\n");
    write(root, "product-pages-drafts/faucets.html", `<style>.x{color:${HASH}6e6e6e}</style>`);
    write(root, "reference/page.html", `<style>.y{background:${FN("rgb", "1, 2, 3")}}</style>`);
    write(root, "notes/sample.css", `.z{color:${HASH}fff}`);
    write(root, "styles/base.css", `.a{color:${HASH}111111}`);
    git(root, "add", ".gitignore", "styles/base.css");
    return root;
  };
  const files = (root: string): readonly string[] => checkHardcodedStyles(root).problems.map((problem) => problem.split(":")[0] ?? "");

  it("leaves out every file git ignores, the evidence folders' pages among them, and finds the literal in a tracked file", () => {
    const root = checkout();
    expect(files(root)).toEqual(["styles/base.css"]);
    expect(checkHardcodedStyles(root).summary).toMatch(/git/u);
  });

  it("finds a literal in a new file git would track, before it is added", () => {
    const root = checkout();
    write(root, "styles/pages/new.css", `.b{color:${HASH}222222}`);
    expect([...files(root)].sort()).toEqual(["styles/base.css", "styles/pages/new.css"]);
  });

  it("finds a literal in a tracked file even where an ignore rule would leave it out, and skips a tracked file no longer on disk", () => {
    const root = checkout();
    git(root, "add", "--force", "notes/sample.css");
    write(root, "styles/gone.css", `.c{color:${HASH}333333}`);
    git(root, "add", "styles/gone.css");
    rmSync(join(root, "styles/gone.css"));
    expect([...files(root)].sort()).toEqual(["notes/sample.css", "styles/base.css"]);
  });

  it("keeps its other rules within git's list: design-system/, docs/, public/brands/ and scraping/ are not read", () => {
    const root = checkout();
    write(root, "design-system/floor-bath/vendor/css/site.css", `.d{color:${HASH}444444}`);
    write(root, "docs/notes.json", JSON.stringify({ quoted: `${HASH}555555` }));
    write(root, "public/brands/maker.svg", `<svg><path fill="${HASH}c00d0d"/></svg>`);
    write(root, "scraping/MAKER/LINE/data/collected.json", JSON.stringify({ hex: `${HASH}b0663c` }));
    git(root, "add", "--all");
    expect(files(root)).toEqual(["styles/base.css"]);
  });

  it("outside a git checkout reads every file under the folder, by the same rules, and says so", () => {
    const root = tempDir();
    write(root, "product-pages-drafts/faucets.html", `<style>.x{color:${HASH}6e6e6e}</style>`);
    write(root, "styles/base.css", `.a{color:${HASH}111111}`);
    expect([...files(root)].sort()).toEqual(["product-pages-drafts/faucets.html", "styles/base.css"]);
    expect(checkHardcodedStyles(root).summary).toMatch(/not a git checkout/u);
  });
});

describe("check 3: what is scanned", () => {
  it("scans the site's sources and public files, and leaves the suppliers' own logos alone", () => {
    const root = tempDir();
    const write = (path: string, text: string): void => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    const coloured = `<svg><path fill="${HASH}c00d0d"/></svg>`;
    write("styles/base.css", `.a { color: ${HASH}fff; }`);
    write("public/icon.svg", coloured);
    write("public/brands/supplier.svg", coloured);
    write("design-system/vendor/components/bundle.css", `.b { color: ${HASH}000; }`);
    const result = checkHardcodedStyles(root);
    expect(result.problems.map((problem) => problem.split(":")[0]).sort()).toEqual(["public/icon.svg", "styles/base.css"]);
  });

  it("leaves out styles/tokens.css, the one token file, and finds a literal in every other sheet of styles/", () => {
    const root = tempDir();
    const write = (path: string, text: string): void => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    write("styles/tokens.css", `:root { --ink: ${HASH}1d1c19; --font-sans: Manrope, sans-serif; }`);
    write("styles/components/button.css", `.a { color: ${HASH}1d1c19; }`);
    write("styles/pages/tokens.css", `.b { font-${"family"}: Manrope; }`);
    const result = checkHardcodedStyles(root);
    expect(result.problems.map((problem) => problem.split(":")[0]).sort()).toEqual(["styles/components/button.css", "styles/pages/tokens.css"]);
  });
});

describe("build staleness", () => {
  // The build reads design-system/ too: the fonts (app/fonts.ts), the logo files and the gallery's demo data and images.
  it("names the build inputs newer than the build, design-system/ included, and nothing else", () => {
    const root = tempDir();
    const builtAt = Date.now();
    const files: Record<string, number> = {
      "app/[locale]/layout.tsx": builtAt - 60_000,
      "styles/tokens.css": builtAt + 60_000,
      "design-system/vendor/fonts/Manrope-400.woff2": builtAt + 60_000,
      "design-system/generated/demo-assets.ts": builtAt + 60_000,
      "notes/readme.md": builtAt + 60_000,
    };
    for (const [path, mtime] of Object.entries(files)) {
      const file = join(root, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, "");
      utimesSync(file, new Date(mtime), new Date(mtime));
    }
    expect(newerThan(root, builtAt).sort()).toEqual([
      "design-system/generated/demo-assets.ts",
      "design-system/vendor/fonts/Manrope-400.woff2",
      "styles/tokens.css",
    ]);
  });

  // The two configurators import their data from configurator-data/ (components/pages/configurator/): the build holds
  // it, and a change there needs a new build.
  it("names a file of configurator-data/ newer than the build", () => {
    const root = tempDir();
    const builtAt = Date.now();
    const files: Record<string, number> = {
      "configurator-data/itaca.json": builtAt + 60_000,
      "configurator-data/octo-x.json": builtAt - 60_000,
    };
    for (const [path, mtime] of Object.entries(files)) {
      const file = join(root, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, "{}");
      utimesSync(file, new Date(mtime), new Date(mtime));
    }
    expect(newerThan(root, builtAt)).toEqual(["configurator-data/itaca.json"]);
  });
});

describe("check 4: spec values", () => {
  it("collects key facts, technical values, format rows, thicknesses and file sizes", () => {
    const record: JsonObject = {
      keyFacts: [{ label: { el: "a", en: "a" }, value: null }],
      technical: { rows: [{ norm: null, values: [null, "[PLACEHOLDER] value"] }] },
      formats: { noble: [{ format: "[PLACEHOLDER] Format", thickness: null, codes: { loire: null } }] },
      surfaces: [{ id: "noble", thickness: [] }],
      thickness: [],
      downloads: [{ sizeBytes: null }],
    };
    expect(specValues(record).map((v) => v.path)).toEqual([
      "keyFacts[0].value",
      "technical.rows[0].norm",
      "technical.rows[0].values[0]",
      "technical.rows[0].values[1]",
      "formats.noble[0].format",
      "formats.noble[0].thickness",
      "formats.noble[0].codes.loire",
      "downloads[0].sizeBytes",
    ]);
  });

  it("accepts placeholders and sourced records, and reports an unsourced value", () => {
    expect(isPlaceholderValue(null)).toBe(true);
    expect(isPlaceholderValue({ el: "[PLACEHOLDER] α", en: "[PLACEHOLDER] a" })).toBe(true);
    expect(isPlaceholderValue(6)).toBe(false);
    expect(hasSource({ sources: [{ label: "Catalogue 2026", file: null }] })).toBe(true);
    expect(hasSource({ sources: [] })).toBe(false);

    const content = tempDir();
    writeRecord(content, "products", { id: "p1", slug: "p1", sources: [], formats: [{ format: "[PLACEHOLDER] F", thickness: 6, codes: {} }] });
    writeRecord(content, "products", { id: "p2", slug: "p2", sources: [{ label: "Catalogue", file: null }], formats: [{ format: "60×120", thickness: 9, codes: {} }] });
    const result = checkSpecValues(content);
    expect(result.problems).toEqual([expect.stringContaining("formats[0].thickness = 6 is neither [PLACEHOLDER] nor sourced")]);
  });
});
