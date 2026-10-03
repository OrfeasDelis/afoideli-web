// The manifest check: every file recorded in design-system/vendor/MANIFEST.json is present with its
// recorded SHA-256, and the folder holds nothing else. The vendored design system is never edited.
// Usage: node scripts/ds-verify.ts   (exits 1 on any difference)
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { digest, listFiles, MANIFEST_NAME, toPosix, VENDOR_DIR } from "./ds-sync.ts";
import type { Manifest } from "./ds-sync.ts";

export function verifyVendor(vendorDir: string = VENDOR_DIR): string[] {
  const manifestPath = join(vendorDir, MANIFEST_NAME);
  if (!existsSync(manifestPath)) return [`${MANIFEST_NAME} is missing from ${vendorDir}`];
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;
  const expected = new Map([...manifest.files, ...manifest.assets].map((entry) => [entry.path, entry.sha256]));
  const problems: string[] = [];
  for (const [path, sha256] of expected) {
    const file = join(vendorDir, path);
    if (!existsSync(file)) problems.push(`Missing: ${path}`);
    else if (digest(file).sha256 !== sha256) problems.push(`Changed: ${path}`);
  }
  for (const file of listFiles(vendorDir)) {
    const path = toPosix(relative(vendorDir, file));
    if (path !== MANIFEST_NAME && !expected.has(path)) problems.push(`Not in the manifest: ${path}`);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = verifyVendor();
  if (problems.length) {
    console.error(`design-system/vendor does not match ${MANIFEST_NAME}:\n- ${problems.join("\n- ")}`);
    process.exitCode = 1;
  } else {
    console.log(`design-system/vendor matches ${MANIFEST_NAME}.`);
  }
}
