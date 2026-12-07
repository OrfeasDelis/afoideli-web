// A copy of content/ in which a handful of records are published, to run the production stage over. No
// record of the real content/ is published: that waits for the owner's texts and his photographs' rights. The copy names, in
// test copy, what the real records still need before a production build serves them: the site record and the showrooms are
// published with their placeholder copy replaced by test text, and every published record's photographs marked cleared.
// Nothing here is real copy or a real fact: every replaced string begins «Δοκιμή:» or "Test:", and the copy lives in a
// temporary folder that the test removes.
import { cpSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** What the copy publishes: records by their content-relative path, without .json («brands/tubes»), and a published collection's products but those held back. */
export interface Publication {
  readonly records: readonly string[];
  /** Products of a published collection that stay as they are: a record with flags cannot be published. */
  readonly holdBack: readonly string[];
}

/**
 * The records the production-stage test publishes: a radiator, a tile and a tap collection, each with its brand and its
 * products, the two Zucchetti accessories the Octo X products name as related, and one showroom. ZOX379 is held back: its
 * record has flags (which product it is), and a record with flags is never published; so are ZOX417 and ZOX5737, which name
 * it as related, and a published record never names a hidden one. Mutina DIN cannot be published yet:
 * its technical table has blank cells (null in a declared row).
 */
export const TEST_PUBLICATION: Publication = {
  records: [
    "brands/tubes",
    "collections/tubes-terre",
    "brands/kronos",
    "collections/kronos-kore",
    "brands/zucchetti",
    "collections/zucchetti-octo-x",
    "products/zucchetti-z94005",
    "products/zucchetti-z94251",
    "showrooms/peristeri",
  ],
  holdBack: ["products/zucchetti-zox379", "products/zucchetti-zox417", "products/zucchetti-zox5737"],
};

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const PLACEHOLDER = "[PLACEHOLDER]";

/** A copy of a value: every placeholder string replaced by test text in its language, every image with a file cleared. */
function testCopy(value: Json, locale: "el" | "en" | null = null): Json {
  if (typeof value === "string") {
    if (!value.startsWith(PLACEHOLDER)) return value;
    const slot = value.slice(PLACEHOLDER.length).trim();
    return locale === "el" ? `Δοκιμή: ${slot}` : `Test: ${slot}`;
  }
  if (Array.isArray(value)) return value.map((item) => testCopy(item, locale));
  if (value === null || typeof value !== "object") return value;
  const isImage = "src" in value && "rights" in value && "alt" in value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      if (isImage && key === "rights" && value.src !== null) return [key, "cleared"];
      return [key, testCopy(item, key === "el" ? "el" : key === "en" ? "en" : locale)];
    }),
  );
}

/** Publishes a record of the copy: its status published, its placeholder copy test text, its photographs cleared. */
function publish(file: string): void {
  const record = JSON.parse(readFileSync(file, "utf8")) as { [key: string]: Json };
  writeFileSync(file, `${JSON.stringify({ ...(testCopy(record) as { [key: string]: Json }), status: "published" }, null, 2)}\n`);
}

/** The product records of a published collection, which the copy publishes with it. */
function productsOf(content: string, collection: string): readonly string[] {
  return readdirSync(join(content, "products"))
    .filter((name) => name.endsWith(".json"))
    .filter((name) => (JSON.parse(readFileSync(join(content, "products", name), "utf8")) as { collection?: string | null }).collection === collection)
    .map((name) => `products/${name.replace(/\.json$/u, "")}`);
}

/**
 * Makes `root` a site folder for the production stage: root/content, a copy of `fromContent` with the site record and the
 * publication's records published (a collection's products with it), root/public, a link to `fromPublic`, and
 * root/generated, a link to the folder of the picture list beside `fromContent` (generated/media-manifest.json), which
 * integrity rule 4 reads. Returns the content-relative paths it published.
 */
export function publishedCopy(fromContent: string, fromPublic: string, root: string, publication: Publication = TEST_PUBLICATION): readonly string[] {
  const content = join(root, "content");
  mkdirSync(root, { recursive: true });
  cpSync(fromContent, content, { recursive: true });
  // A junction, as the agent API's tests link folders: on Windows a "dir" link needs the right to create symbolic links
  // (an administrator, or Developer Mode), which an ordinary account lacks; elsewhere the kind is ignored.
  symlinkSync(fromPublic, join(root, "public"), "junction");
  symlinkSync(join(dirname(fromContent), "generated"), join(root, "generated"), "junction");
  const collections = publication.records.filter((path) => path.startsWith("collections/")).map((path) => path.slice("collections/".length));
  const products = collections.flatMap((slug) => productsOf(content, slug)).filter((path) => !publication.holdBack.includes(path));
  const published = ["site/settings", ...publication.records, ...products];
  for (const path of published) publish(join(content, `${path}.json`));
  return published;
}
