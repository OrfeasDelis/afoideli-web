// The site's redirects (content/site/redirects.json): an address the site does not serve (one of the shop's present
// website, www.afoideli.gr, or a retired address of this site) and the page that takes its place. An entry matches its
// path exactly as written, escaped or not; an entry whose address holds a query matches that query alone, and one
// without matches the path whatever the query. The file is optional, and an invalid one is refused, naming it.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { redirectTable, redirectsIn } from "@/lib/content/redirects";

/** Where the demo dataset's six Pierre Vive decor pages lead: retired, because the collection is its maker's record. */
const PIERRE_VIVE_DECOR_REDIRECTS = [
  ...[
    ["vestige", "kronos-pierre-vive-vestige"],
    ["collage", "kronos-pierre-vive-collage-a-b"],
    ["trace-mix", "kronos-pierre-vive-trace-mix"],
    ["papillon", "kronos-pierre-vive-papillon"],
    ["mosaico-35x15", "kronos-pierre-vive-mosaico-3-5x15"],
  ].flatMap(([old, record]) => [
    { from: `/products/pierre-vive-${old}`, to: `/products/${record}` },
    { from: `/en/products/pierre-vive-${old}`, to: `/en/products/${record}` },
  ]),
  { from: "/products/pierre-vive-mosaico-3x3", to: "/collections/kronos-pierre-vive" },
  { from: "/en/products/pierre-vive-mosaico-3x3", to: "/en/collections/kronos-pierre-vive" },
];

/** The demo collections' and the retired kitchen's former addresses: this list holds every redirect, in one place. */
const RETIRED_DEMO_REDIRECTS = [
  ...[
    ["kore", "kronos-kore"],
    ["giant", "kronos-giant"],
    ["crush", "kronos-crush"],
    ["pierre-vive", "kronos-pierre-vive"],
    ["sensiterre", "florim-sensiterre"],
  ].flatMap(([old, record]) => [
    { from: `/collections/${old}`, to: `/collections/${record}` },
    { from: `/en/collections/${old}`, to: `/en/collections/${record}` },
  ]),
  { from: "/kitchens/kover-kitchen-outdoor", to: "/categories/kitchens" },
  { from: "/en/kitchens/kover-kitchen-outdoor", to: "/en/categories/kitchens" },
];


const table = redirectTable([
  { from: "/proionta/plakakia/", to: "/categories/tiles" },
  { from: "/?page_id=12", to: "/showrooms/peristeri" },
  { from: "/index.php?lang=en", to: "/en" },
  { from: "/epikoinonia", to: "/contact" },
  { from: "/προϊόντα", to: "/collections" },
]);

describe("redirectTable", () => {
  it("leads an old address to its new page", () => {
    expect(table.lookup("/proionta/plakakia/", "")).toBe("/categories/tiles");
    expect(table.lookup("/epikoinonia", "")).toBe("/contact");
  });

  it("matches the path exactly as written: no other case, no other trailing slash", () => {
    expect(table.lookup("/proionta/plakakia", "")).toBeNull();
    expect(table.lookup("/Epikoinonia", "")).toBeNull();
    expect(table.lookup("/epikoinonia/", "")).toBeNull();
  });

  it("matches a path without a query whatever the request's query", () => {
    expect(table.lookup("/epikoinonia", "?utm_source=x")).toBe("/contact");
  });

  it("matches an address with a query only with that query", () => {
    expect(table.lookup("/", "?page_id=12")).toBe("/showrooms/peristeri");
    expect(table.lookup("/", "?page_id=13")).toBeNull();
    expect(table.lookup("/", "")).toBeNull();
    expect(table.lookup("/index.php", "?lang=en")).toBe("/en");
  });

  it("matches an address written in Greek letters whether the request escapes them or not", () => {
    expect(table.lookup("/%CF%80%CF%81%CE%BF%CF%8A%CF%8C%CE%BD%CF%84%CE%B1", "")).toBe("/collections");
    expect(table.lookup("/προϊόντα", "")).toBe("/collections");
  });

  it("leaves a path it cannot decode to the routes, which answer it", () => {
    expect(table.lookup("/%C0%AF", "")).toBeNull();
  });

  it("is empty with no entries", () => {
    expect(redirectTable([]).lookup("/anything", "")).toBeNull();
  });
});

describe("redirectsIn", () => {
  let root: string;

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const write = (text: string): string => {
    root = mkdtempSync(join(tmpdir(), "redirects-"));
    mkdirSync(join(root, "site"), { recursive: true });
    writeFileSync(join(root, "site", "redirects.json"), text);
    return root;
  };

  it("reads the entries of site/redirects.json", () => {
    expect(redirectsIn(write('[{ "from": "/old", "to": "/brands" }]'))).toEqual([{ from: "/old", to: "/brands" }]);
  });

  it("gives no entries when the file is absent", () => {
    root = mkdtempSync(join(tmpdir(), "redirects-"));
    expect(redirectsIn(root)).toEqual([]);
  });

  it("refuses an invalid file, naming it", () => {
    expect(() => redirectsIn(write('[{ "from": "https://elsewhere.example/x", "to": "/brands" }]'))).toThrow(/site\/redirects\.json/u);
    expect(() => redirectsIn(write("not json"))).toThrow(/site\/redirects\.json/u);
  });

  it("reads the real content/: the address Decor Walther's three collections replaced (S-01), until the owner gives the current site's addresses", () => {
    root = mkdtempSync(join(tmpdir(), "redirects-"));
    expect(redirectsIn(join(import.meta.dirname, "..", "..", "content"))).toEqual([
      { from: "/collections/decor-walther-accessories", to: "/categories/accessories" },
      { from: "/en/collections/decor-walther-accessories", to: "/en/categories/accessories" },
      ...PIERRE_VIVE_DECOR_REDIRECTS,
      ...RETIRED_DEMO_REDIRECTS,
    ]);
  });
});
