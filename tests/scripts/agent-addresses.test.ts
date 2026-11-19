// scripts/lib/agent/addresses.ts: every address a changeset's records hold or make, found by value and, for the plain
// strings the templates turn into links, by name. The schema walk at the end fails when a schema gains an address-like
// string field that is neither one of the schemas' address types (found by value) nor named in PLAIN_ADDRESS_FIELDS.
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import * as pages from "@/lib/content/schemas/pages";
import * as records from "@/lib/content/schemas/records";
import { HttpUrl, PublicPath } from "@/lib/content/schemas/shared";
import * as site from "@/lib/content/schemas/site";
import { addressesIn, addressLines, PLAIN_ADDRESS_FIELDS } from "../../scripts/lib/agent/addresses";

describe("addressesIn", () => {
  it("finds every address a record holds or makes, in full, with the host of each that leaves the site", () => {
    const record = {
      website: "https://evil.example/login?next=/account",
      company: { web: "afoideli.gr", email: "info@afoideli.gr" },
      phones: ["210 000 0000"],
      footer: { social: [{ label: "Instagram", url: "https://www.instagram.com/x" }] },
      media: { hero: { src: "/media/a/b/hero.webp", alt: { el: "x", en: "y" } } },
      downloads: [{ file: "/media/a/b/sheet.pdf" }],
      opener: { link: { target: { page: "contact" } }, more: { target: { type: "collection", id: "a-b" } }, out: { target: { external: "http://other.example/" } } },
      body: { en: "Read more at https://third.example/page or www.fourth.example." },
      name: "Not an address",
    };
    expect(addressesIn("brands/x.json", record).map((one) => [one.path, one.address, one.host])).toEqual([
      ["website", "https://evil.example/login?next=/account", "evil.example"],
      ["company.web", "https://afoideli.gr", "afoideli.gr"],
      ["company.email", "mailto:info@afoideli.gr", "mailto"],
      ["phones[0]", "tel:210 000 0000", "tel"],
      ["footer.social[0].url", "https://www.instagram.com/x", "www.instagram.com"],
      ["media.hero.src", "/media/a/b/hero.webp", null],
      ["downloads[0].file", "/media/a/b/sheet.pdf", null],
      ["opener.link.target", "(the site's contact page)", null],
      ["opener.more.target", "(the page of collection a-b)", null],
      ["opener.out.target.external", "http://other.example/", "other.example"],
      ["body.en", "https://third.example/page", "third.example"],
      ["body.en", "https://www.fourth.example.", "www.fourth.example."],
    ]);
  });

  it("lists the hosts outside the site first, then the site's own paths", () => {
    const lines = addressLines(addressesIn("x.json", { b: "/media/b.png", a: "https://z.example/", c: "https://a.example/1" }), (text) => text);
    expect(lines).toEqual([
      "Links and addresses in its records, in full:",
      "  Outside the site",
      "    a.example",
      "      https://a.example/1    (x.json c)",
      "    z.example",
      "      https://z.example/    (x.json a)",
      "  On the site",
      "    /media/b.png    (x.json b)",
    ]);
    expect(addressLines([], (text) => text)).toEqual(["Links and addresses in its records: none."]);
  });
});

// ---------------------------------------------------------------- the schemas' address fields

interface Def {
  readonly type: string;
  readonly shape?: Readonly<Record<string, z.ZodType>>;
  readonly element?: z.ZodType;
  readonly innerType?: z.ZodType;
  readonly options?: readonly z.ZodType[];
  readonly left?: z.ZodType;
  readonly right?: z.ZodType;
  readonly valueType?: z.ZodType;
  readonly in?: z.ZodType;
  readonly out?: z.ZodType;
  readonly items?: readonly z.ZodType[];
  readonly getter?: () => z.ZodType;
  readonly format?: string;
}

interface Leaf {
  readonly path: string;
  readonly key: string | undefined;
  readonly node: z.ZodType;
}

const defOf = (schema: z.ZodType): Def => (schema as unknown as { readonly _zod: { readonly def: Def } })._zod.def;
const WRAPPERS = new Set(["optional", "nullable", "default", "readonly", "nonoptional", "catch", "prefault"]);

/** Every string field of a schema, with its path ("sources[].url") and the name it sits under. */
function stringLeaves(schema: z.ZodType, path: string, key: string | undefined, seen: ReadonlySet<z.ZodType>): Leaf[] {
  if (seen.has(schema)) return [];
  const def = defOf(schema);
  const next = new Set([...seen, schema]);
  const into = (child: z.ZodType | undefined, at = path, name = key): Leaf[] => (child === undefined ? [] : stringLeaves(child, at, name, next));
  if (def.type === "string") return [{ path, key, node: schema }];
  if (def.type === "object") return Object.entries(def.shape ?? {}).flatMap(([name, child]) => into(child, path === "" ? name : `${path}.${name}`, name));
  if (def.type === "array") return into(def.element, `${path}[]`);
  if (WRAPPERS.has(def.type)) return into(def.innerType);
  if (def.type === "union") return (def.options ?? []).flatMap((option) => into(option));
  if (def.type === "intersection") return [...into(def.left), ...into(def.right)];
  if (def.type === "record") return into(def.valueType, `${path}{}`);
  if (def.type === "pipe") return [...into(def.in), ...into(def.out)];
  if (def.type === "tuple") return (def.items ?? []).flatMap((item) => into(item));
  if (def.type === "lazy") return into(def.getter?.());
  return [];
}

const isSchema = (value: unknown): value is z.ZodType => typeof value === "object" && value !== null && "_zod" in value;
const SCHEMAS: readonly z.ZodType[] = [...Object.values(records), ...Object.values(pages), ...Object.values(site)].flatMap((value: unknown) => (isSchema(value) ? [value] : []));
const LEAVES = SCHEMAS.flatMap((schema) => stringLeaves(schema, "", undefined, new Set()));

/** Names that say a string is, or becomes, something a visitor follows or a browser loads. */
const ADDRESS_LIKE = /url|web|site|href|link|map|file|src|mail|phone|tel|social|logo|pdf|download|image|instagram|facebook|linkedin|youtube|pinterest|twitter|tiktok|whatsapp/iu;
/** Address-like names that are not addresses, each with why. */
const NOT_ADDRESSES: Readonly<Record<string, string>> = {
  "sources[].file": "the name of the document a fact was read from; no template links it",
};

/** A string type the scan finds by its value: every value of it is an http(s) address, a path, or an email address. */
function isFoundByValue(leaf: Leaf): boolean {
  const format = defOf(leaf.node).format;
  return leaf.node === HttpUrl || leaf.node === PublicPath || format === "email" || format === "url";
}

describe("the schemas' address fields", () => {
  it("walks every record schema", () => {
    expect(SCHEMAS.length).toBeGreaterThan(10);
    expect(LEAVES.some((leaf) => leaf.node === HttpUrl)).toBe(true);
    expect(LEAVES.some((leaf) => leaf.node === PublicPath)).toBe(true);
  });

  it("knows every address-like string field: an address type found by value, a plain field it names, or one it is told is none", () => {
    const unknown = LEAVES.filter(
      (leaf) =>
        leaf.key !== undefined &&
        ADDRESS_LIKE.test(leaf.key) &&
        !isFoundByValue(leaf) &&
        !Object.hasOwn(PLAIN_ADDRESS_FIELDS, leaf.key) &&
        !Object.keys(NOT_ADDRESSES).some((path) => leaf.path === path || leaf.path.endsWith(`.${path}`)),
    );
    expect(unknown.map((leaf) => leaf.path)).toEqual([]);
  });

  it("names only plain fields that the schemas have", () => {
    for (const key of Object.keys(PLAIN_ADDRESS_FIELDS)) expect(LEAVES.some((leaf) => leaf.key === key)).toBe(true);
  });
});
