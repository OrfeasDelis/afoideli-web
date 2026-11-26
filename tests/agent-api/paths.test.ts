// lib/agent-api/paths.ts: what a changeset may touch, by path. Content paths are the forms classifyFile accepts, with
// names in slug form (lib/content/integrity/identity.ts); media paths are
// media/<brand>/<collection or product>/<name>.<extension>. Every path is taken as written: nothing is decoded, so an
// escape cannot turn into a "..", a "/" or a "\" after the check.
import { describe, expect, it } from "vitest";
import {
  checkContentPath,
  checkMediaPath,
  isChangesetId,
  isPublishId,
  newChangesetId,
  newPublishId,
} from "@/lib/agent-api/paths";

describe("checkContentPath", () => {
  it.each([
    ["site/settings.json", { kind: "settings" }],
    ["site/navigation.json", { kind: "navigation" }],
    ["site/redirects.json", { kind: "redirects" }],
    ["taxonomy/categories.json", { kind: "categories" }],
    ["pages/home.json", { kind: "page", key: "home" }],
    ["brands/kronos.json", { kind: "entity", type: "brand", id: "kronos" }],
    ["collections/kronos-kore.json", { kind: "entity", type: "collection", id: "kronos-kore" }],
    ["products/brand-a-product-1.json", { kind: "entity", type: "product", id: "brand-a-product-1" }],
    ["showrooms/peristeri.json", { kind: "entity", type: "showroom", id: "peristeri" }],
    ["moodboard/story-1.json", { kind: "entity", type: "story", id: "story-1" }],
  ])("accepts %s as the file kind classifyFile gives it", (path, kind) => {
    expect(checkContentPath(path)).toEqual({ ok: true, value: { path, kind } });
  });

  it.each([
    ["an empty path", ""],
    ["a parent segment", "../content/brands/x.json"],
    ["a parent segment inside", "brands/../site/settings.json"],
    ["an encoded parent segment", "brands/%2e%2e/x.json"],
    ["an encoded slash", "brands%2Fx.json"],
    ["an encoded name", "brands/%6Bronos.json"],
    ["a backslash", "brands\\x.json"],
    ["an absolute path", "/brands/x.json"],
    ["a drive letter", "C:/brands/x.json"],
    ["an alternate data stream", "brands/x.json:stream"],
    ["a NUL character", "brands/x\u0000.json"],
    ["a nested folder", "brands/a/x.json"],
    ["a trailing slash", "brands/x.json/"],
    ["a folder that holds no content", "media/x.json"],
    ["a page that does not exist", "pages/blog.json"],
    ["a fixed file in the wrong folder", "pages/settings.json"],
    ["an upper-case name", "brands/Kronos.json"],
    ["a space", "brands/a b.json"],
    ["an underscore", "brands/a_b.json"],
    ["a doubled hyphen", "brands/a--b.json"],
    ["a hidden file", "brands/.x.json"],
    ["another extension", "brands/x.js"],
    ["no extension", "brands/x"],
    ["an upper-case extension", "brands/x.JSON"],
    ["a Windows device name", "brands/con.json"],
    ["another device name", "collections/nul.json"],
    ["a numbered device name", "products/com1.json"],
    ["a printer port", "showrooms/lpt9.json"],
    ["a name over 64 characters", `brands/${"a".repeat(65)}.json`],
  ])("refuses %s", (_label, path) => {
    const result = checkContentPath(path);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/content path/u);
  });

  it("accepts a name of exactly 64 characters", () => {
    expect(checkContentPath(`brands/${"a".repeat(64)}.json`).ok).toBe(true);
  });
});

describe("checkMediaPath", () => {
  it.each([
    ["media/kronos/kronos-kore/kore-p4-1.webp", "webp", "image", "image/webp"],
    ["media/a/b/photo.jpg", "jpeg", "image", "image/jpeg"],
    ["media/a/b/photo.jpeg", "jpeg", "image", "image/jpeg"],
    ["media/a/b/photo.png", "png", "image", "image/png"],
    ["media/a/b/photo.avif", "avif", "image", "image/avif"],
    ["media/a/b/datasheet.pdf", "pdf", "document", "application/pdf"],
  ])("accepts %s as %s", (path, format, kind, type) => {
    expect(checkMediaPath(path)).toEqual({ ok: true, value: { path, publicPath: `/${path}`, format, kind, type } });
  });

  it.each([
    ["an SVG", "media/a/b/logo.svg"],
    ["an HTML file", "media/a/b/page.html"],
    ["a GIF", "media/a/b/photo.gif"],
    ["an upper-case extension", "media/a/b/photo.JPG"],
    ["a double extension", "media/a/b/photo.jpg.html"],
    ["an extension every object has", "media/a/b/photo.constructor"],
    ["another such extension", "media/a/b/photo.toString"],
    ["no extension", "media/a/b/photo"],
    ["a name that is only an extension", "media/a/b/.jpg"],
    ["one folder too few", "media/a/photo.jpg"],
    ["one folder too many", "media/a/b/c/photo.jpg"],
    ["a folder other than media", "categories/a/b/photo.jpg"],
    ["an empty segment", "media//b/photo.jpg"],
    ["a parent segment", "media/a/../photo.jpg"],
    ["an encoded parent segment", "media/a/%2e%2e/photo.jpg"],
    ["a backslash", "media/a\\b/photo.jpg"],
    ["an absolute path", "/media/a/b/photo.jpg"],
    ["an upper-case folder", "media/A/b/photo.jpg"],
    ["a Windows device name as a folder", "media/con/b/photo.jpg"],
    ["a Windows device name as a file", "media/a/b/aux.jpg"],
    ["a hidden file", "media/a/b/.photo.jpg"],
    ["a NUL character", "media/a/b/photo\u0000.jpg"],
  ])("refuses %s", (_label, path) => {
    const result = checkMediaPath(path);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/media path/u);
  });
});

describe("changeset and publish ids", () => {
  it("are generated in one form each, and never twice", () => {
    const changesets = Array.from({ length: 50 }, () => newChangesetId());
    const publishes = Array.from({ length: 50 }, () => newPublishId());
    for (const id of changesets) expect(id).toMatch(/^cs-[0-9a-f]{24}$/u);
    for (const id of publishes) expect(id).toMatch(/^pub-[0-9a-f]{24}$/u);
    expect(new Set(changesets).size).toBe(50);
    expect(new Set(publishes).size).toBe(50);
    expect(changesets.every(isChangesetId) && publishes.every(isPublishId)).toBe(true);
  });

  it.each([
    "cs-1",
    "cs-0123456789ABCDEF01234567",
    "cs-0123456789abcdef0123456",
    "cs-0123456789abcdef012345678",
    "../cs-0123456789abcdef01234567",
    "cs-0123456789abcdef01234567/",
    "pub-0123456789abcdef01234567",
    "",
  ])("refuses %j as a changeset id", (id) => {
    expect(isChangesetId(id)).toBe(false);
  });

  it("tells a publish id from a changeset id", () => {
    expect(isPublishId("pub-0123456789abcdef01234567")).toBe(true);
    expect(isPublishId("cs-0123456789abcdef01234567")).toBe(false);
  });
});
