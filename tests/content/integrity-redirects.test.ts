// The redirects' integrity (round 17, R-31): content:check refuses a list the proxy could not apply as meant. An address
// leads to one page; an entry never leads to itself or to another redirected address; an address never holds a #, whose
// part after it never reaches the server; and no entry takes the address of a page the site serves (a record's page, a
// page of the site's own or a category's, in either language), since the proxy redirects before any page answers. The
// agent API's and Next.js's own addresses are never redirected.
import { describe, expect, it } from "vitest";
import { checkContent } from "@/lib/content/sources/load";
import { contentFiles, withFile } from "./fixtures";

const FILE = "site/redirects.json";

function found(entries: readonly { readonly from: string; readonly to: string }[]): { path: string; rule: string; message: string }[] {
  return checkContent(withFile(contentFiles(), FILE, entries))
    .problems.filter((problem) => problem.file === FILE)
    .map(({ path, rule, message }) => ({ path, rule, message }));
}

describe("the redirects' integrity", () => {
  it("accepts old addresses that lead to the site's pages", () => {
    expect(found([{ from: "/proionta/plakakia/", to: "/categories/tiles" }, { from: "/?page_id=12", to: "/showrooms/peristeri" }])).toEqual([]);
  });

  it("refuses an address redirected twice", () => {
    expect(found([{ from: "/old", to: "/brands" }, { from: "/old", to: "/contact" }])).toEqual([
      { path: "[1].from", rule: "redirect", message: '"/old" is redirected by an earlier entry: each address leads to one page' },
    ]);
  });

  it("refuses an entry that leads to its own address or to another redirected address", () => {
    expect(found([{ from: "/loop", to: "/loop" }, { from: "/a", to: "/b" }, { from: "/b", to: "/brands" }])).toEqual([
      { path: "[0].to", rule: "redirect", message: "leads to its own address: the browser would go round in a loop" },
      { path: "[1].to", rule: "redirect", message: '"/b" is itself redirected: lead straight to the page it ends at' },
    ]);
  });

  it("refuses an address with a #", () => {
    expect(found([{ from: "/old#part", to: "/brands" }]).map(({ path, rule }) => ({ path, rule }))).toEqual([{ path: "[0].from", rule: "redirect" }]);
  });

  it("refuses the address of a page the site serves, in either language", () => {
    const pages = ["/brands", "/en/contact", "/", "/en", "/collections/brand-a-collection-1", "/en/products/brand-a-product-1", "/showrooms/kolonaki", "/brands/brand-b", "/categories/tiles", "/en/categories/tiles/stone"];
    const problems = found(pages.map((from) => ({ from, to: "/collections" })));
    expect(problems.map(({ path }) => path)).toEqual(pages.map((_page, index) => `[${index}].from`));
    expect(problems[0]?.message).toBe('"/brands" is a page of the site: a redirect would hide it');
  });

  it("keeps the query apart: an old address with a query on a page's path is no page of the site", () => {
    expect(found([{ from: "/?page_id=12", to: "/contact" }, { from: "/brands?old=1", to: "/collections" }])).toEqual([]);
  });

  it("refuses the agent API's and Next.js's own addresses, which no redirect reaches", () => {
    const problems = found([{ from: "/api/old", to: "/brands" }, { from: "/_next/static/x.js", to: "/brands" }]);
    expect(problems.map(({ path, rule }) => ({ path, rule }))).toEqual([{ path: "[0].from", rule: "redirect" }, { path: "[1].from", rule: "redirect" }]);
  });
});
