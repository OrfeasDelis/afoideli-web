// What the image optimizer (/_next/image) may serve (lib/security/images.ts): the folders of public/ that hold the site's
// photographs and logos, and the build's own media (static imports, the preview route's demo images), with no query; the
// optimizer refuses any other local path, so it cannot be made to fetch a page, an API or a script. Every image the site
// has must stay reachable: each file under public/, each image the content records and the configurators' data name, and
// each vendored image the preview route imports. Next.js's own matcher is asked, as the optimizer asks it. The saved list
// checks an image read back from storage with isOptimizableImagePath, the same rule written out. No colour or font literal
// appears here: npm run verify scans this file too.
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { hasLocalMatch } from "next/dist/shared/lib/match-local-pattern";
import { describe, expect, it } from "vitest";
import { SEARCH_THUMBNAIL_SIZE } from "@/components/ui/Search/SearchResults";
import { SHORTLIST_THUMBNAIL_SIZE } from "@/components/ui/Shortlist/SavedItems";
import { SWATCH_PIXELS } from "@/components/site/product-pictures";
import { IMAGE_DEVICE_SIZES, IMAGE_FOLDERS, IMAGE_SIZES, imageLocalPatterns, isOptimizableImageAddress, isOptimizableImagePath } from "@/lib/security/images";
import { parseMediaManifest } from "@/lib/content/sources/media-manifest";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const IMAGE_FILE = /\.(?:jpe?g|png|webp|avif|gif)$/iu;

/** Every file under a folder, as paths relative to it with forward slashes. */
function filesUnder(folder: string): readonly string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join("/"));
}

/** Every string in a JSON value that names an image on this site. */
function imagePathsIn(value: unknown): readonly string[] {
  if (typeof value === "string") return value.startsWith("/") && IMAGE_FILE.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(imagePathsIn);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(imagePathsIn);
  return [];
}

function jsonImagePaths(folder: string): readonly string[] {
  const files = filesUnder(join(ROOT, folder)).filter((file) => file.endsWith(".json"));
  return files.flatMap((file) => imagePathsIn(JSON.parse(readFileSync(join(ROOT, folder, file), "utf8"))));
}

const optimizerAllows = (path: string): boolean => hasLocalMatch(imageLocalPatterns(), path);

describe("the image optimizer's folders", () => {
  it("are the public folders of photographs and logos, and the build's own media", () => {
    expect(IMAGE_FOLDERS).toEqual(["/media/", "/categories/", "/showrooms/", "/floor-bath/", "/brands/", "/_next/static/media/"]);
    expect(imageLocalPatterns()).toEqual(IMAGE_FOLDERS.map((folder) => ({ pathname: `${folder}**`, search: "" })));
  });

  it("hold every image file in public/, and every picture of the picture list, whether or not public/media is on this disk", () => {
    const onDisk = filesUnder(join(ROOT, "public"))
      .filter((file) => IMAGE_FILE.test(file))
      .map((file) => `/${file}`);
    const listed = parseMediaManifest(readFileSync(join(ROOT, "generated", "media-manifest.json"), "utf8")).files.map((entry) => entry.path);
    const images = [...new Set([...onDisk, ...listed])];
    expect(images.length).toBeGreaterThan(800);
    expect(images.filter((path) => !optimizerAllows(path) || !isOptimizableImagePath(path))).toEqual([]);
  });

  it("hold every image the content records and the configurators' data name", () => {
    const named = [...jsonImagePaths("content"), ...jsonImagePaths("configurator-data")];
    expect(named.length).toBeGreaterThan(800);
    expect(named.filter((path) => !optimizerAllows(path) || !isOptimizableImagePath(path))).toEqual([]);
  });

  it("hold every vendored image the preview route imports, at the address a static import gives it", () => {
    const assets = filesUnder(join(ROOT, "design-system", "vendor", "assets"))
      .filter((file) => IMAGE_FILE.test(file))
      .map((file) => `/_next/static/media/${basename(file)}`);
    expect(assets.length).toBeGreaterThan(0);
    expect(assets.filter((path) => !optimizerAllows(path) || !isOptimizableImagePath(path))).toEqual([]);
  });

  it.each([
    ["a page", "/collections/kronos-kore"],
    ["an API address", "/api/upload/photo.png"],
    ["a file outside the folders", "/robots.txt"],
    ["a script of the build", "/_next/static/chunks/main.js"],
    ["the optimizer itself", "/_next/image?url=%2Fmedia%2Fphoto.webp&w=64&q=75"],
    ["an image with a query", "/media/photo.webp?v=1"],
    ["a path that climbs out of its folder", "/media/../api/photo.png"],
    ["a path that climbs out with encoded dots", "/media/%2e%2e/api/photo.png"],
  ])("refuse %s", (_label, path) => {
    expect(optimizerAllows(path)).toBe(false);
    expect(isOptimizableImagePath(path)).toBe(false);
  });
});

describe("an image path read back from the browser", () => {
  it.each([
    ["an image on another site", "https://example.com/photo.jpg"],
    ["a protocol-relative image", "//example.com/photo.jpg"],
    ["an image with a backslash", "/media\\photo.jpg"],
    ["an image with a space", "/media/a photo.jpg"],
    ["an image with an encoded character", "/media/photo%20one.jpg"],
    ["an image with an empty segment", "/media//photo.jpg"],
    ["an image with a hash", "/media/photo.jpg#x"],
    ["a folder alone", "/media/"],
    ["a script address", "javascript:alert(1)"],
    ["nothing", ""],
  ])("is refused when it is %s", (_label, path) => {
    expect(isOptimizableImagePath(path)).toBe(false);
  });

  it("is kept when it is a file in one of the folders", () => {
    expect(isOptimizableImagePath("/media/kronos/kore/kore-p4-1.webp")).toBe(true);
    expect(isOptimizableImagePath("/_next/static/media/afoideli-logo-gr-ink.0a1b2c3d.svg")).toBe(true);
  });
});

describe("an image address with MEDIA_BASE_URL set", () => {
  const STORE = "https://abc123.public.blob.vercel-storage.com";

  it("is kept for a picture of the store's /media/ folder, and for every file the site's own folders hold", () => {
    expect(isOptimizableImageAddress(`${STORE}/media/kronos/kore/kore-p4-1.webp`, STORE)).toBe(true);
    expect(isOptimizableImageAddress("/media/kronos/kore/kore-p4-1.webp", STORE)).toBe(true);
    expect(isOptimizableImageAddress("/brands/fantini.svg", STORE)).toBe(true);
  });

  it.each([
    ["another folder of the store", `${STORE}/brands/fantini.svg`],
    ["a climbing path", `${STORE}/media/../secret.webp`],
    ["a query", `${STORE}/media/a.webp?x=1`],
    ["an encoded character", `${STORE}/media/a%20b.webp`],
    ["a host that begins as the store's", "https://abc123.public.blob.vercel-storage.com.evil.example/media/a.webp"],
    ["the store over http", "http://abc123.public.blob.vercel-storage.com/media/a.webp"],
    ["another site", "https://example.com/media/a.webp"],
  ])("is refused for %s", (_label, address) => {
    expect(isOptimizableImageAddress(address, STORE)).toBe(false);
  });

  it("is refused for the store's pictures without the setting, which is the build's by default", () => {
    expect(isOptimizableImageAddress(`${STORE}/media/a.webp`, null)).toBe(false);
    expect(isOptimizableImageAddress(`${STORE}/media/a.webp`)).toBe(false);
  });
});

describe("the image widths", () => {
  it("are those the pages ask for, and none above the widest photograph's useful width", () => {
    // When counted, the site's 950 images (871 in public/, 79 vendored for the preview route) were 2640px wide at most,
    // and only two wider than 2000px; the optimizer never enlarges, so a wider file would only repeat the photograph.
    expect(IMAGE_DEVICE_SIZES).toEqual([640, 828, 1080, 1200, 1920]);
    expect(IMAGE_SIZES).toEqual([48, 64, 96, 128, 256, 384]);
  });

  it.each([
    ["a search result's thumbnail", SEARCH_THUMBNAIL_SIZE],
    ["a saved item's thumbnail", SHORTLIST_THUMBNAIL_SIZE],
    ["a finish swatch", SWATCH_PIXELS],
  ])("give %s a file at the width it is drawn", (_label, width) => {
    expect(IMAGE_SIZES).toContain(width);
  });
});
