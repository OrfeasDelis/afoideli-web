// lib/agent-api/media.ts: an upload is checked on its bytes, never on its name or its declared type. Its leading bytes
// must be the format its extension names; the file must be complete; a photograph's pixel size must be readable (the
// site's own reader, lib/content/sources/image-size.ts) and within the limits; and its size within the format's limit.
import { describe, expect, it } from "vitest";
import { checkMedia, sniffFormat } from "@/lib/agent-api/media";
import { MAX_IMAGE_BYTES, MAX_IMAGE_SIDE, MAX_PDF_BYTES } from "@/lib/agent-api/limits";
import { ascii, u32be } from "../content/image-bytes";
import { avifFile, cut, htmlFile, jpegFile, pdfFile, pngFile, pngHeaderOnly, svgFile, webpFile, withTail } from "./media-files";

/** An AVIF of 4 by 3 pixels whose last box, the mdat, is written as `mdat` gives (header and content). */
function avifEndingWith(mdat: readonly number[]): Uint8Array {
  const whole = avifFile(4, 3);
  // avifFile's mdat is its last 12 bytes: the size, the type and four bytes of content.
  return Uint8Array.from([...cut(whole, -12), ...mdat]);
}

const MDAT = ascii("mdat");

function refusal(bytes: Uint8Array, format: Parameters<typeof checkMedia>[1]): string {
  const result = checkMedia(bytes, format);
  if (result.ok) throw new Error("expected a refusal");
  return result.reason;
}

describe("sniffFormat", () => {
  it.each([
    ["a PNG", pngFile(4, 3), "png"],
    ["a JPEG", jpegFile(4, 3), "jpeg"],
    ["a WebP", webpFile(4, 3), "webp"],
    ["an AVIF", avifFile(4, 3), "avif"],
    ["a PDF", pdfFile(), "pdf"],
    ["an SVG", svgFile(), null],
    ["an HTML page", htmlFile(), null],
    ["a GIF", Uint8Array.from(ascii("GIF89a\u0004\u0000\u0003\u0000")), null],
    ["nothing", new Uint8Array(0), null],
  ])("reads %s from its leading bytes", (_label, bytes, format) => {
    expect(sniffFormat(bytes)).toBe(format);
  });
});

describe("checkMedia", () => {
  it.each([
    ["a PNG", pngFile(40, 30), "png", 40, 30],
    ["a JPEG", jpegFile(1600, 1200), "jpeg", 1600, 1200],
    ["a WebP", webpFile(1200, 800), "webp", 1200, 800],
    ["an AVIF", avifFile(800, 600), "avif", 800, 600],
  ] as const)("accepts %s and gives its pixel size", (_label, bytes, format, width, height) => {
    expect(checkMedia(bytes, format)).toEqual({ ok: true, facts: { format, bytes: bytes.length, width, height } });
  });

  it("accepts a PDF, which has no pixel size", () => {
    const pdf = pdfFile();
    expect(checkMedia(pdf, "pdf")).toEqual({ ok: true, facts: { format: "pdf", bytes: pdf.length, width: null, height: null } });
  });

  it("accepts a JPEG padded with zero bytes after its end", () => {
    expect(checkMedia(withTail(jpegFile(4, 3), [0, 0, 0]), "jpeg").ok).toBe(true);
  });

  it.each([
    ["runs to the end of the file (size 0)", avifEndingWith([...u32be(0), ...MDAT, 1, 2, 3, 4])],
    ["gives its size in 64 bits (size 1)", avifEndingWith([...u32be(1), ...MDAT, ...u32be(0), ...u32be(20), 1, 2, 3, 4])],
  ])("accepts an AVIF whose last box %s, as an ISO base media file may write it, and gives its pixel size", (_label, bytes) => {
    expect(checkMedia(bytes, "avif")).toEqual({ ok: true, facts: { format: "avif", bytes: bytes.length, width: 4, height: 3 } });
  });

  it.each([
    ["an SVG named .jpg", svgFile(), "jpeg"],
    ["an HTML page named .png", htmlFile(), "png"],
    ["an SVG named .webp", svgFile(), "webp"],
    ["an HTML page named .pdf", htmlFile(), "pdf"],
    ["an empty file", new Uint8Array(0), "jpeg"],
  ] as const)("refuses %s: its bytes are none of the accepted formats", (_label, bytes, format) => {
    expect(refusal(bytes, format)).toMatch(/not a JPEG, PNG, WebP, AVIF or PDF file/u);
  });

  it.each([
    ["a PNG named .jpg", pngFile(4, 3), "jpeg", /is a PNG, but its name says JPEG/u],
    ["a JPEG named .png", jpegFile(4, 3), "png", /is a JPEG, but its name says PNG/u],
    ["a PDF named .webp", pdfFile(), "webp", /is a PDF, but its name says WebP/u],
    ["a WebP named .pdf", webpFile(4, 3), "pdf", /is a WebP, but its name says PDF/u],
  ] as const)("refuses %s", (_label, bytes, format, message) => {
    expect(refusal(bytes, format)).toMatch(message);
  });

  it.each([
    ["a PNG cut before its end", cut(pngFile(40, 30), -5), "png"],
    ["a JPEG without its end of image", cut(jpegFile(4, 3), -2), "jpeg"],
    ["a JPEG with a page after its end", withTail(jpegFile(4, 3), ascii("<script>alert(1)</script>")), "jpeg"],
    ["a WebP shorter than its RIFF size", cut(webpFile(4, 3), -1), "webp"],
    ["a WebP longer than its RIFF size", withTail(webpFile(4, 3), [0, 0]), "webp"],
    ["an AVIF whose last box runs past the end", cut(avifFile(4, 3), -2), "avif"],
    ["an AVIF with bytes after its last box, fewer than a box's header", withTail(avifFile(4, 3), [0, 0, 0]), "avif"],
    ["an AVIF whose box gives a size smaller than its own header", avifEndingWith([...u32be(4), ...MDAT, 1, 2, 3, 4]), "avif"],
    ["an AVIF cut off where a box's 64-bit size should follow its type", avifEndingWith([...u32be(1), ...MDAT]), "avif"],
    ["an AVIF whose box gives a 64-bit size past 4 GB", avifEndingWith([...u32be(1), ...MDAT, ...u32be(1), ...u32be(20), 1, 2, 3, 4]), "avif"],
    ["a PDF without its end-of-file marker", cut(pdfFile(), -7), "pdf"],
  ] as const)("refuses %s as incomplete", (_label, bytes, format) => {
    expect(refusal(bytes, format)).toMatch(/incomplete/u);
  });

  it("refuses a photograph whose pixel size cannot be read", () => {
    const png = pngFile(4, 3);
    // The signature and IEND stay, the header between them is gone.
    expect(refusal(Uint8Array.from([...png.subarray(0, 8), ...png.subarray(-12)]), "png")).toMatch(/pixel size cannot be read/u);
  });

  it("refuses a photograph wider or taller than the longest side", () => {
    expect(refusal(pngHeaderOnly(MAX_IMAGE_SIDE + 1, 10), "png")).toMatch(/at most 6000 pixels/u);
    expect(refusal(pngHeaderOnly(10, MAX_IMAGE_SIDE + 1), "png")).toMatch(/at most 6000 pixels/u);
  });

  it("refuses a photograph of more pixels than the optimizer is asked to decode", () => {
    expect(refusal(pngHeaderOnly(4000, 3001), "png")).toMatch(/at most 12000000 pixels/u);
    expect(checkMedia(pngFile(4000, 3000), "png").ok).toBe(true);
  });

  it("refuses a photograph over its size limit, and a PDF over its own", () => {
    const image = new Uint8Array(MAX_IMAGE_BYTES + 1);
    image.set(pngFile(4, 3));
    expect(refusal(image, "png")).toMatch(/larger than 15 MB/u);
    const pdf = new Uint8Array(MAX_PDF_BYTES + 1);
    expect(refusal(pdf, "pdf")).toMatch(/larger than 40 MB/u);
  });
});
