// Step 1.10 (SITE_PLAN.md 4.4): scripts/build-demo-assets.ts writes design-system/generated/demo-assets.ts, the typed
// map from each /_blob/<id> address of the vendored demo data to a static import of the vendored file it names
// (design-system/vendor/MANIFEST.json), so that the preview route serves the demo's images and documents from
// design-system/vendor/assets and never from a copy in public/. The tests read the manifest and the demo data
// themselves, so the expectations do not reuse the code they check. No colour or font literal appears here: npm run
// verify scans this file too.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildDemoAssets,
  DEMO_DATA_PATH,
  demoAssets,
  main,
  MANIFEST_PATH,
  OUTPUT_PATH,
} from "../../scripts/build-demo-assets.ts";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";
import { measureImage } from "../vitest/image-size.ts";

interface ManifestAsset {
  readonly id: string;
  readonly group: string;
  readonly name: string;
  readonly path: string;
}

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8")) as { readonly assets: readonly ManifestAsset[] };
const demoText = readFileSync(DEMO_DATA_PATH, "utf8");
const demo: unknown = JSON.parse(demoText);

/** Every id the demo data names as /_blob/<id>, read from its text. */
const DEMO_IDS = [...new Set([...demoText.matchAll(/\/_blob\/([0-9a-f]{32})/g)].map((match) => match[1]))];
const ASSETS_BY_ID = new Map(manifest.assets.map((asset) => [asset.id, asset] as const));

const tempDirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "demo-assets-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const ID_IMAGE = "1".repeat(32);
const ID_DOCUMENT = "2".repeat(32);
const ID_OTHER = "3".repeat(32);

function asset(id: string, path: string): ManifestAsset & { readonly bytes: number; readonly sha256: string } {
  return { id, group: path.split("/")[1] ?? "", name: basename(path), path, bytes: 1, sha256: "0".repeat(64) };
}

/** A manifest of three files and demo data that names the first two. */
function fixture(): { readonly manifest: unknown; readonly demo: unknown } {
  return {
    manifest: {
      assets: [
        asset(ID_DOCUMENT, "assets/Docs/[test]-journal.pdf"),
        asset(ID_IMAGE, "assets/Proof/[test]-photo.webp"),
        asset(ID_OTHER, "assets/Stationery/[test]-card.png"),
      ],
    },
    demo: { media: { hero: { src: `/_blob/${ID_IMAGE}` } }, downloads: [{ url: `/_blob/${ID_DOCUMENT}` }, { url: "" }] },
  };
}

describe("the demo's assets", () => {
  it("are the files the demo data names, each once, in the order of their paths", () => {
    const assets = demoAssets(manifest, demo);
    expect(assets.map((entry) => entry.id).sort()).toEqual([...DEMO_IDS].sort());
    expect(assets.map((entry) => entry.path)).toEqual(assets.map((entry) => entry.path).sort());
    for (const entry of assets) expect(entry.path).toBe(ASSETS_BY_ID.get(entry.id)?.path);
  });

  it("are images, imported as next/image takes them, except the documents, imported for their address", () => {
    const assets = demoAssets(manifest, demo);
    const documents = assets.filter((entry) => entry.kind === "file").map((entry) => entry.path);
    expect(documents).toEqual(["assets/Docs/kronos-kore-and-more-journal-2026.pdf"]);
    for (const entry of assets.filter((candidate) => candidate.kind === "image")) {
      expect(entry.path).toMatch(/\.(?:svg|webp|png)$/);
    }
  });

  it("refuse an address the manifest does not list, naming it", () => {
    const { manifest: listed } = fixture();
    expect(() => demoAssets(listed, { image: `/_blob/${"4".repeat(32)}` })).toThrow(`/_blob/${"4".repeat(32)}`);
  });

  it("refuse a /_blob address that does not name an id in full", () => {
    const { manifest: listed } = fixture();
    expect(() => demoAssets(listed, { image: `/_blob/${ID_IMAGE}.webp` })).toThrow("not a /_blob/<id> address");
  });

  it("refuse a file that no static import serves, naming it", () => {
    const listed = { assets: [asset(ID_OTHER, "assets/Docs/[test]-drawing.dwg")] };
    expect(() => demoAssets(listed, { file: `/_blob/${ID_OTHER}` })).toThrow("assets/Docs/[test]-drawing.dwg");
  });

  it("refuse a manifest path outside the vendored assets", () => {
    const listed = { assets: [asset(ID_IMAGE, "assets/../tokens.webp")] };
    expect(() => demoAssets(listed, { image: `/_blob/${ID_IMAGE}` })).toThrow("assets/../tokens.webp");
  });
});

describe("design-system/generated/demo-assets.ts", () => {
  it("matches what the script writes (rerun npm run demo-assets:build)", () => {
    expect(readFileSync(OUTPUT_PATH, "utf8")).toBe(buildDemoAssets(manifest, demo));
  });

  it("is deterministic, with LF line endings and one final newline", () => {
    const generated = buildDemoAssets(manifest, demo);
    expect(buildDemoAssets(JSON.parse(JSON.stringify(manifest)), JSON.parse(demoText))).toBe(generated);
    expect(generated).not.toContain("\r");
    expect(generated.endsWith(";\n")).toBe(true);
    expect(generated.endsWith("\n\n")).toBe(false);
  });

  it("imports each file where it is, through the @/ alias, and never from public/", () => {
    const generated = buildDemoAssets(manifest, demo);
    const imports = [...generated.matchAll(/^import \w+ from "([^"]+)";$/gm)].map((match) => match[1]);
    expect(imports).toHaveLength(DEMO_IDS.length);
    for (const path of imports) expect(path).toMatch(/^@\/design-system\/vendor\/assets\/[A-Za-z]+\/[^/]+$/);
  });

  it("gives every image as next/image's StaticImageData of the vendored file, and the journal's served address", async () => {
    const { DEMO_FILES, DEMO_IMAGES } = await import("../../design-system/generated/demo-assets.ts");
    const images: Readonly<Record<string, { readonly src: string; readonly width: number; readonly height: number }>> = DEMO_IMAGES;
    const files: Readonly<Record<string, string>> = DEMO_FILES;
    expect(Object.keys(images).length + Object.keys(files).length).toBe(DEMO_IDS.length);
    for (const [id, image] of Object.entries(images)) {
      const vendored = ASSETS_BY_ID.get(id);
      expect(vendored).toBeDefined();
      const file = join(VENDOR_DIR, ...(vendored?.path ?? "").split("/"));
      expect(image.src.endsWith(`/${vendored?.name}`)).toBe(true);
      expect({ width: image.width, height: image.height }).toEqual(measureImage(file));
    }
    expect(Object.values(files)).toEqual([expect.stringMatching(/kronos-kore-and-more-journal-2026\.pdf$/)]);
  });
});

describe("npm run demo-assets:build", () => {
  it("writes the module for the given manifest and demo data and returns 0", () => {
    const dir = tempDir();
    const { manifest: listed, demo: data } = fixture();
    writeFileSync(join(dir, "MANIFEST.json"), JSON.stringify(listed));
    writeFileSync(join(dir, "demo.json"), JSON.stringify(data));
    const output = join(dir, "generated", "demo-assets.ts");
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    expect(main(join(dir, "MANIFEST.json"), join(dir, "demo.json"), output)).toBe(0);
    expect(readFileSync(output, "utf8")).toBe(buildDemoAssets(listed, data));
    expect(log).toHaveBeenCalledWith(expect.stringContaining("1 image and 1 document"));
  });

  it("returns 1 with the reason, and writes nothing, when the demo names a file the manifest lacks", () => {
    const dir = tempDir();
    const { manifest: listed } = fixture();
    writeFileSync(join(dir, "MANIFEST.json"), JSON.stringify(listed));
    writeFileSync(join(dir, "demo.json"), JSON.stringify({ image: `/_blob/${"5".repeat(32)}` }));
    const output = join(dir, "generated", "demo-assets.ts");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(main(join(dir, "MANIFEST.json"), join(dir, "demo.json"), output)).toBe(1);
    expect(existsSync(output)).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining(`/_blob/${"5".repeat(32)}`));
  });
});
