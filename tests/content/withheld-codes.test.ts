// A product whose sources print two different codes for one thing is kept on the site without the code (round 17, wave
// 8, CN-08, withheldCodes; wave 9, the owner's answer «Keep the product on the site without the code»): its summary shows
// neither code in either language, and its unknown says so in plain words, once: that the code is left out, the codes its
// sources print, and whose word keeps the product without it. The products are read from the sidecars, never named here.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Item {
  readonly withheldCodes?: readonly { readonly code: string }[];
}

interface Sidecar {
  readonly slug: string;
  readonly products?: { readonly items?: Readonly<Record<string, Item>> };
}

interface Product {
  readonly name: string;
  readonly code: string | null;
  readonly collection: string | null;
  readonly summary: { readonly el: string; readonly en: string };
  readonly unknown?: readonly string[];
}

/** Every collection folder's sidecars (data/site.json, or data/site.<name>.json for a folder that holds several records). */
const sidecars = (): readonly Sidecar[] =>
  readdirSync("scraping", { withFileTypes: true })
    .filter((brand) => brand.isDirectory() && !brand.name.startsWith("_") && brand.name !== "schemas")
    .flatMap((brand) => readdirSync(`scraping/${brand.name}`, { withFileTypes: true }).filter((folder) => folder.isDirectory()).map((folder) => `scraping/${brand.name}/${folder.name}/data`))
    .filter((data) => existsSync(data))
    .flatMap((data) => readdirSync(data).filter((name) => /^site(\.[a-z0-9-]+)?\.json$/.test(name)).map((name) => JSON.parse(readFileSync(`${data}/${name}`, "utf8")) as Sidecar));

const products = (): readonly Product[] =>
  readdirSync("content/products")
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(`content/products/${name}`, "utf8")) as Product);

/** A code standing whole in a text: no letter or digit touching it («L9003» on a chart is another string). */
const names = (text: string, code: string): boolean => new RegExp(`(?<![\\p{L}\\p{N}])${code}(?![\\p{L}\\p{N}])`, "u").test(text);

describe("a product whose sources print two codes for one thing", () => {
  const withheld = sidecars().flatMap((sidecar) =>
    Object.entries(sidecar.products?.items ?? {})
      .filter(([, item]) => (item.withheldCodes ?? []).length > 0)
      .map(([key, item]) => ({ sidecar, key, codes: (item.withheldCodes ?? []).map((entry) => entry.code) })),
  );
  const recordOf = (slug: string, key: string) => products().find((product) => product.collection === slug && (product.name === key || product.code === key));

  it("stays on the site without the code, in either language", () => {
    expect(withheld.length).toBeGreaterThan(0);
    for (const { sidecar, key, codes } of withheld) {
      const record = recordOf(sidecar.slug, key);
      expect(record, `${sidecar.slug}: ${key}`).toBeDefined();
      for (const code of codes) expect(names(`${record?.summary.el ?? ""} ${record?.summary.en ?? ""}`, code), `${key}: ${code}`).toBe(false);
    }
  });

  it("says in one plain sentence of its unknown that the code is left out, the codes its sources print, and the owner's word", () => {
    for (const { sidecar, key, codes } of withheld) {
      const said = (recordOf(sidecar.slug, key)?.unknown ?? []).filter((line) => codes.every((code) => names(line, code)));
      expect(said, `${sidecar.slug}: ${key}`).toHaveLength(1);
      expect(said[0]).toMatch(/\bcode is left out\b/u);
      expect(said[0]).toMatch(/\bstays on the site without the code, by the owner's word of \d{4}-\d{2}-\d{2}\b/u);
    }
  });
});
