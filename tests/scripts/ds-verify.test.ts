import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { digest } from "../../scripts/ds-sync.ts";
import { verifyVendor } from "../../scripts/ds-verify.ts";

const made: string[] = [];

function fakeVendor(): string {
  const dir = mkdtempSync(join(tmpdir(), "ds-verify-"));
  made.push(dir);
  mkdirSync(join(dir, "assets", "Icons"), { recursive: true });
  writeFileSync(join(dir, "tokens.json"), "{}\n");
  writeFileSync(join(dir, "assets", "Icons", "menu.svg"), "<svg/>\n");
  const entry = (path: string) => ({ path, ...digest(join(dir, path)) });
  const manifest = {
    artifact: { url: "https://claude.ai/artifact/example", version: "1", savedAt: "2026-10-03T11:52:55Z" },
    syncedAt: "2026-10-03T12:00:00.000Z",
    files: [{ ...entry("tokens.json"), source: "project/tokens.json" }],
    assets: [{ id: "0".repeat(32), group: "Icons", name: "menu.svg", ...entry("assets/Icons/menu.svg") }],
  };
  writeFileSync(join(dir, "MANIFEST.json"), JSON.stringify(manifest));
  return dir;
}

afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

describe("manifest check", () => {
  it("accepts the committed design-system/vendor folder", () => {
    expect(verifyVendor()).toEqual([]);
  });

  it("accepts a folder that matches its manifest", () => {
    expect(verifyVendor(fakeVendor())).toEqual([]);
  });

  it("reports a changed file", () => {
    const dir = fakeVendor();
    writeFileSync(join(dir, "tokens.json"), '{"edited":true}\n');
    expect(verifyVendor(dir)).toEqual(["Changed: tokens.json"]);
  });

  it("reports a missing file and a file the manifest does not list", () => {
    const dir = fakeVendor();
    rmSync(join(dir, "assets", "Icons", "menu.svg"));
    writeFileSync(join(dir, "extra.css"), "");
    expect(verifyVendor(dir)).toEqual(["Missing: assets/Icons/menu.svg", "Not in the manifest: extra.css"]);
  });

  it("reports a folder without a manifest", () => {
    const dir = fakeVendor();
    rmSync(join(dir, "MANIFEST.json"));
    expect(verifyVendor(dir)[0]).toContain("MANIFEST.json is missing");
  });
});
