// lib/agent-api/actions/operations.ts through the handler, for photographs and documents: an upload is checked on its
// bytes, sent with the type its extension names, kept beside the changeset, and named by records under /media/…. A file
// public/ already holds is never replaced; no path, and no link inside public/media, leads an upload anywhere else.
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "@/lib/agent-api/limits";
import { API, createHarness, EXISTING_PHOTO, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { avifFile, cut, htmlFile, jpegFile, pdfFile, pngFile, svgFile } from "./media-files";

let harness: Harness;
let id = "";

beforeEach(async () => {
  harness = await createHarness();
  id = await newChangesetIn(harness);
});

afterEach(() => harness.cleanup());

const media = (path: string): string => `${API}/changesets/${id}/media/${path}`;
const HERO = "media/brand-z/brand-z-collection-1/hero.png";

describe("PUT media/<path>", () => {
  it("keeps a photograph with its pixel size, which a record of the same changeset may name", async () => {
    const reply = await harness.call("PUT", media(HERO), { body: pngFile(64, 48), type: "image/png" });
    expect(reply.status).toBe(200);
    expect(reply.body?.data.operation).toMatchObject({ kind: "put-media", path: HERO, format: "png", width: 64, height: 48, bytes: pngFile(64, 48).length });
    await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
    await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
    });
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data).toMatchObject({ ok: true, problems: [] });
  });

  it("refuses a photograph that carries an EXIF rotation, before anything is kept (CD-10)", async () => {
    const rotated = new Uint8Array(
      await sharp({ create: { width: 40, height: 20, channels: 3, background: { r: 255, g: 0, b: 0 } } }).withMetadata({ orientation: 6 }).jpeg().toBuffer(),
    );
    const reply = await harness.call("PUT", media("media/brand-z/brand-z-collection-1/portrait.jpg"), { body: rotated, type: "image/jpeg" });
    expect(reply.status).toBe(422);
    expect(reply.body?.error).toMatchObject({ code: "invalid_media", message: expect.stringContaining("EXIF orientation of 6") });
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.operations).toEqual([]);
  });

  it("keeps a PDF document", async () => {
    const reply = await harness.call("PUT", media("media/brand-z/brand-z-collection-1/datasheet.pdf"), { body: pdfFile(), type: "application/pdf" });
    expect(reply.body?.data.operation).toMatchObject({ format: "pdf", width: null, height: null });
  });

  it.each([
    ["an SVG named .jpg", "media/a/b/photo.jpg", svgFile(), "image/jpeg"],
    ["an HTML page named .png", "media/a/b/photo.png", htmlFile(), "image/png"],
    ["a PNG named .jpg", "media/a/b/photo.jpg", pngFile(4, 3), "image/jpeg"],
    ["a truncated PNG", "media/a/b/photo.png", cut(pngFile(40, 30), -6), "image/png"],
    ["a JPEG cut before its end", "media/a/b/photo.jpg", cut(jpegFile(40, 30), -2), "image/jpeg"],
    // Its boxes are complete, but it holds no image the optimizer's library can open (lib/agent-api/decode.ts).
    ["an AVIF with no image in it", "media/a/b/photo.avif", avifFile(40, 30), "image/avif"],
  ])("refuses %s on its bytes", async (_label, path, bytes, type) => {
    const reply = await harness.call("PUT", media(path), { body: bytes, type });
    expect(reply.status).toBe(422);
    expect(reply.body?.error?.code).toBe("invalid_media");
  });

  it("refuses a file sent with a type other than the one its extension names, or with none", async () => {
    expect((await harness.call("PUT", media("media/a/b/photo.png"), { body: pngFile(4, 3), type: "image/jpeg" })).status).toBe(415);
    expect((await harness.call("PUT", media("media/a/b/photo.png"), { body: pngFile(4, 3), type: "application/octet-stream" })).status).toBe(415);
    expect((await harness.call("PUT", media("media/a/b/photo.png"), { body: pngFile(4, 3) })).status).toBe(415);
  });

  it("refuses a photograph cut off on its way, its bytes no whole file, and keeps nothing", async () => {
    const whole = pngFile(64, 48);
    const reply = await harness.call("PUT", media(HERO), { body: cut(whole, -20), type: "image/png", headers: { "content-length": String(whole.length) } });
    expect(reply.status).toBe(422);
    expect(reply.body?.error).toMatchObject({ code: "invalid_media", message: expect.stringContaining("incomplete") });
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.operations).toEqual([]);
  });

  it("refuses a photograph over 15 MB, by its Content-Length and as it streams", async () => {
    const declared = await harness.call("PUT", media("media/a/b/photo.png"), { body: pngFile(4, 3), type: "image/png", headers: { "content-length": String(MAX_IMAGE_BYTES + 1) } });
    expect(declared.status).toBe(413);
    const streamed = await harness.call("PUT", media("media/a/b/photo.png"), { body: new Uint8Array(MAX_IMAGE_BYTES + 1), type: "image/png" });
    expect(streamed.status).toBe(413);
  });

  it("refuses to replace a file public/ already holds", async () => {
    const reply = await harness.call("PUT", media(EXISTING_PHOTO), { body: pngFile(40, 30), type: "image/png" });
    expect(reply.status).toBe(409);
    expect(reply.body?.error?.code).toBe("media_exists");
  });

  it.each([
    ["an SVG extension", "media/a/b/logo.svg"],
    ["an HTML extension", "media/a/b/page.html"],
    ["a folder other than media", "brands/a/b/logo.png"],
    ["one folder too few", "media/a/photo.png"],
    ["an encoded slash", "media/a/b%2F..%2F..%2Fphoto.png"],
    ["an encoded parent segment inside a name", "media/a/b/%2e%2e%2fphoto.png"],
    ["an upper-case extension", "media/a/b/photo.PNG"],
    ["a device name", "media/a/b/nul.png"],
  ])("refuses %s as an invalid path", async (_label, path) => {
    const reply = await harness.call("PUT", media(path), { body: pngFile(4, 3), type: "image/png" });
    expect(reply.status).toBe(400);
    expect(reply.body?.error?.code).toBe("invalid_path");
  });

  it("refuses a path through a link placed inside public/media", async () => {
    const outside = mkdtempSync(join(tmpdir(), "agent-outside-"));
    try {
      symlinkSync(outside, join(harness.root, "public", "media", "evil"), "junction");
      const reply = await harness.call("PUT", media("media/evil/b/photo.png"), { body: pngFile(4, 3), type: "image/png" });
      expect(reply.status).toBe(400);
      expect(reply.body?.error?.code).toBe("invalid_path");
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });
});

describe("DELETE media/<path>", () => {
  it("drops the draft's upload, and answers 404 when there is none", async () => {
    await harness.call("PUT", media(HERO), { body: pngFile(8, 6), type: "image/png" });
    expect((await harness.call("DELETE", media(HERO))).body?.data.removed).toBe(HERO);
    expect((await harness.call("DELETE", media(HERO))).status).toBe(404);
  });
});
