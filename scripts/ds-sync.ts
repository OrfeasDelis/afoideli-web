// Copies a snapshot of the design-system artifact into design-system/vendor unchanged, records
// the artifact and a SHA-256 per file in MANIFEST.json, and fails if anything the system names is missing.
//
// Usage: node scripts/ds-sync.ts --from <snapshot dir> --version <artifact version> --saved <ISO time>
//
// The snapshot is the folder Claude's Artifact tool saves into: `project/**` as published, plus one
// `<asset id>.<ext>` per asset-store file. The artifact is private, so this script never downloads.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectWoff2 } from "./lib/woff2.ts";

export const ARTIFACT_URL = "https://claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb";
export const VENDOR_DIR = join(import.meta.dirname, "..", "design-system", "vendor");
export const MANIFEST_NAME = "MANIFEST.json";
const EXPECTED_ICON_COUNT = 27;
const EXT_BY_TYPE: Readonly<Record<string, string>> = {
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/png": "png",
  "application/pdf": "pdf",
};
const BLOB_REF = /\/_blob\/([0-9a-f]{32})/g;
const TEXT_FILE = /\.(json|js|css|html|md|ts|txt)$/;

export interface FileEntry { path: string; source: string; bytes: number; sha256: string }
export interface AssetEntry { id: string; group: string; name: string; path: string; bytes: number; sha256: string }
export interface Manifest {
  artifact: { url: string; version: string; savedAt: string };
  syncedAt: string;
  files: FileEntry[];
  assets: AssetEntry[];
}

interface AssetRecord { blob: string; name: string; size: number; type: string }
interface DesignSystemJson { assetGroups: Record<string, { files: Record<string, AssetRecord> }> }
interface TokensJson { type: { fonts: { file: string; weight: string }[] } }

export function toPosix(p: string): string {
  return p.split(sep).join("/");
}

export function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

export function digest(file: string): { bytes: number; sha256: string } {
  const data = readFileSync(file);
  return { bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

function parseArgs(argv: readonly string[]): { from: string; version: string; saved: string } {
  const value = (flag: string): string => {
    const at = argv.indexOf(flag);
    const found = at >= 0 ? argv[at + 1] : undefined;
    if (!found) throw new Error(`Missing ${flag}. Usage: ds-sync --from <dir> --version <v> --saved <ISO time>`);
    return found;
  };
  return { from: value("--from"), version: value("--version"), saved: value("--saved") };
}

function copyInto(src: string, rel: string): void {
  const dest = join(VENDOR_DIR, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

function vendorProjectFiles(projectDir: string): FileEntry[] {
  return listFiles(projectDir).map((src) => {
    const rel = toPosix(relative(projectDir, src));
    copyInto(src, rel);
    return { path: rel, source: `project/${rel}`, ...digest(join(VENDOR_DIR, rel)) };
  });
}

function vendorAssets(from: string, ds: DesignSystemJson, problems: string[]): AssetEntry[] {
  return Object.entries(ds.assetGroups).flatMap(([group, { files }]) =>
    Object.values(files).flatMap((asset) => {
      const ext = EXT_BY_TYPE[asset.type];
      const src = ext ? join(from, `${asset.blob}.${ext}`) : "";
      if (!ext || !existsSync(src)) {
        problems.push(`Asset not in the snapshot: ${group}/${asset.name} (${asset.blob}, ${asset.type})`);
        return [];
      }
      const rel = `assets/${group}/${asset.name}`;
      copyInto(src, rel);
      return [{ id: asset.blob, group, name: asset.name, path: rel, ...digest(join(VENDOR_DIR, rel)) }];
    }),
  );
}

function namesInBackticks(markdown: string, extension: RegExp): string[] {
  return [...markdown.matchAll(/`([^`\s]+)`/g)].map((m) => m[1] ?? "").filter((name) => extension.test(name));
}

function checkRequiredFiles(tokens: TokensJson): string[] {
  const problems: string[] = [];
  const need = (rel: string, why: string): void => {
    if (!existsSync(join(VENDOR_DIR, rel))) problems.push(`Missing ${rel} (named by ${why})`);
  };
  for (const font of tokens.type.fonts) need(font.file, "tokens.json");
  const logos = readFileSync(join(VENDOR_DIR, "assets/Logos/README.md"), "utf8");
  for (const name of new Set(namesInBackticks(logos, /\.(svg|pdf)$/))) need(`assets/Logos/${name}`, "Logos README");
  const icons = new Set(namesInBackticks(readFileSync(join(VENDOR_DIR, "assets/Icons/README.md"), "utf8"), /\.svg$/));
  if (icons.size !== EXPECTED_ICON_COUNT) problems.push(`Icons README names ${icons.size} icons, expected ${EXPECTED_ICON_COUNT}`);
  for (const name of icons) need(`assets/Icons/${name}`, "Icons README");
  return problems;
}

function checkBlobReferences(files: readonly FileEntry[], assets: readonly AssetEntry[]): string[] {
  const known = new Set(assets.map((a) => a.id));
  return files
    .filter((f) => TEXT_FILE.test(f.path))
    .flatMap((f) => {
      const text = readFileSync(join(VENDOR_DIR, f.path), "utf8");
      return [...new Set([...text.matchAll(BLOB_REF)].map((m) => m[1] ?? ""))]
        .filter((id) => !known.has(id))
        .map((id) => `${f.path} references /_blob/${id}, which is not a vendored asset`);
    });
}

function checkFonts(tokens: TokensJson): string[] {
  return tokens.type.fonts.flatMap((font) => {
    const report = inspectWoff2(readFileSync(join(VENDOR_DIR, font.file)));
    const hex = (cps: readonly number[]): string => cps.map((cp) => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
    return [
      ...(report.missingGreek.length ? [`${font.file}: no glyph for ${hex(report.missingGreek)}`] : []),
      ...(report.missingDigits.length ? [`${font.file}: no glyph for ${hex(report.missingDigits)}`] : []),
      ...(report.hasTabularFigures ? [] : [`${font.file}: no tnum feature (tabular figures)`]),
    ];
  });
}

export function main(argv: readonly string[]): number {
  const args = parseArgs(argv);
  const projectDir = join(args.from, "project");
  if (!existsSync(join(projectDir, "design-system.json"))) throw new Error(`No project/design-system.json in ${args.from}`);
  rmSync(VENDOR_DIR, { recursive: true, force: true });
  const problems: string[] = [];
  const files = vendorProjectFiles(projectDir);
  const ds = JSON.parse(readFileSync(join(projectDir, "design-system.json"), "utf8")) as DesignSystemJson;
  const assets = vendorAssets(args.from, ds, problems);
  const tokens = JSON.parse(readFileSync(join(VENDOR_DIR, "tokens.json"), "utf8")) as TokensJson;
  problems.push(...checkRequiredFiles(tokens), ...checkBlobReferences(files, assets), ...checkFonts(tokens));
  const manifest: Manifest = {
    artifact: { url: ARTIFACT_URL, version: args.version, savedAt: args.saved },
    syncedAt: new Date().toISOString(),
    files,
    assets,
  };
  writeFileSync(join(VENDOR_DIR, MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Vendored ${files.length} files and ${assets.length} assets into design-system/vendor.`);
  console.log(`Fonts checked: ${tokens.type.fonts.map((f) => f.weight).join(", ")} (monotonic Greek, figures, tnum).`);
  if (problems.length) {
    console.error(`\n${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
    return 1;
  }
  console.log("Every file named by tokens.json and the Logos and Icons READMEs is present; every /_blob/ id resolves.");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
