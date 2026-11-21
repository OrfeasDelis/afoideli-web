// The server's lookup of the site's pages for an enquiry (finding 2): against the site's own content, each path named by
// the record's words and the address the site builds, and everything else named by nothing.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const { sitePage } = await import("@/components/prototype/enquiry-pages");

describe("sitePage", () => {
  it("names a record's page by the record's own words, in Greek, in either language's address", async () => {
    expect(await sitePage("/products/fantini-nostromo-24028436")).toEqual({ href: "/products/fantini-nostromo-24028436", key: "/products/fantini-nostromo-24028436", label: "Fantini Nostromo 24028436" });
    expect(await sitePage("/en/products/ceramica-cielo-enjoy-ejbi")).toEqual({
      href: "/en/products/ceramica-cielo-enjoy-ejbi",
      key: "/products/ceramica-cielo-enjoy-ejbi",
      label: "Ceramica Cielo Back to wall one hole bidet",
    });
    expect((await sitePage("/collections/kronos-kore"))?.label).toBe("Kronos Kore");
    expect((await sitePage("/showrooms/kolonaki"))?.label).toBe("Κολωνάκι");
  });

  it("says what a page is whatever its language, by its Greek address, so that an email lists each once (follow-up 2)", async () => {
    for (const path of ["/brands/effe", "/showrooms/kolonaki", "/collections/kronos-kore"]) {
      expect((await sitePage(path))?.key, path).toBe(path);
      expect((await sitePage(`/en${path}`))?.key, `/en${path}`).toBe(path);
    }
    const query = "t=on-top&cc=ceramic-bl&o=without&a=none";
    expect(await sitePage(`/en/collections/ceramica-cielo-itaca?${query}`)).toMatchObject({ href: `/en/collections/ceramica-cielo-itaca?${query}`, key: `/collections/ceramica-cielo-itaca?${query}` });
    expect((await sitePage("/en/contact"))?.key).toBe("/contact");
  });

  it("names a configurator's selection as its summary does, at the address the configurator builds", async () => {
    const itaca = "/collections/ceramica-cielo-itaca?t=on-top&cc=ceramic-bl&o=without&a=none";
    expect(await sitePage(itaca)).toMatchObject({ href: itaca, label: expect.stringMatching(/^Itaca · /u) });
    expect((await sitePage(`/en${itaca}`))?.href).toBe(`/en${itaca}`);
    const octo = "/collections/zucchetti-octo-x?fn=bidet&g=single-lever-bidet-mixer&m=ZOX379&f=xp21";
    expect(await sitePage(octo)).toMatchObject({ href: octo, label: expect.stringMatching(/^Octo X · ZOX379 · .* · ZOX379\.XP21$/u) });
    expect(await sitePage("/collections/ceramica-cielo-itaca?zz=1")).toBeNull();
    expect(await sitePage("/collections/kronos-kore?t=on-top")).toBeNull();
  });

  it.each([
    ["Itaca, values the data does not hold", "/collections/ceramica-cielo-itaca?t=EVIL&c=zzz&w=999&cc=PHISH&af=evil.example"],
    ["Itaca, a query that leaves out what the choice needs", "/collections/ceramica-cielo-itaca?t=on-top"],
    ["Itaca, a key that does not apply to the choice", "/en/collections/ceramica-cielo-itaca?t=on-top&c=floor&cc=ceramic-bl&o=without&a=none"],
    ["Octo X, values the data does not hold", "/collections/zucchetti-octo-x?fn=EVIL&g=x&m=y&f=z"],
    ["Octo X, a model of another group", "/en/collections/zucchetti-octo-x?fn=bidet&g=single-lever-bidet-mixer&m=ZOX564&f=xp21"],
    ["Octo X, a query that leaves the finish out", "/collections/zucchetti-octo-x?fn=bidet&g=single-lever-bidet-mixer&m=ZOX379"],
  ])("names no selection for %s, rather than the configurator's defaults (follow-up 3)", async (_label, path) => {
    expect(await sitePage(path)).toBeNull();
  });

  it("gives a page of the site's own no words, and names nothing else", async () => {
    expect(await sitePage("/contact")).toEqual({ href: "/contact", key: "/contact", label: null });
    expect(await sitePage("/en/contact")).toEqual({ href: "/en/contact", key: "/contact", label: null });
    for (const path of ["/collections/no-such-collection", "/)(https://evil.test", "/products/brand-a-product-1", "/about", "/categories/mirrors", "//evil.test"]) {
      expect(await sitePage(path), path).toBeNull();
    }
  });
});
