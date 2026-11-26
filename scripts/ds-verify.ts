// npm run ds:verify: the original design package in design-system/vendor is byte for byte as it was delivered. Every
// file its manifest, MANIFEST.json, lists is present with the SHA-256 recorded there, and the folder holds nothing else.
// The site loads its fonts, logos and demo data from the folder and the parity tests run its templates, so the folder
// is never edited: a change there would change the site, or the original the components are compared with.
// .gitattributes keeps git from converting its line endings, which would change the bytes.
// Usage: node scripts/ds-verify.ts   (exits 1 on any difference)
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

/** The original design package's folder, which the scripts and tests that read the package take from here. */
export const VENDOR_DIR = join(import.meta.dirname, "..", "design-system", "vendor");
export const MANIFEST_NAME = "MANIFEST.json";

/** A file as MANIFEST.json records it: its path in the folder, with forward slashes, and its SHA-256. */
interface ManifestEntry {
  readonly path: string;
  readonly sha256: string;
}

/** What the check reads of MANIFEST.json: the package's own files and the files of its asset store. */
interface Manifest {
  readonly files: readonly ManifestEntry[];
  readonly assets: readonly ManifestEntry[];
}

/** A path with forward slashes, as MANIFEST.json writes paths on every platform. */
export function toPosix(p: string): string {
  return p.split(sep).join("/");
}

/** Every file under a folder, at any depth, as full paths, sorted. */
export function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

/** A file's size and SHA-256, as MANIFEST.json records them. */
export function digest(file: string): { bytes: number; sha256: string } {
  const data = readFileSync(file);
  return { bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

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
