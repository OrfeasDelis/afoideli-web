// components/ui/EnquiryForm/page-path.ts: the page's own address as the site's form writes it in its markup, so that a
// form sent without scripts and without a Referer still names its page. It is the path the router renders the page at,
// in the page's language and the site's own grammar. The router may hand the server the path next-intl rewrote a Greek
// page to (/el/…); the form writes the address visitors use.
import { describe, expect, it } from "vitest";
import { formPagePath } from "@/components/ui/EnquiryForm/page-path";

describe("formPagePath", () => {
  it("writes a Greek page's address without a language prefix, whether the router names the rewrite or not", () => {
    expect(formPagePath("/collections/kronos-kore", "el")).toBe("/collections/kronos-kore");
    expect(formPagePath("/el/collections/kronos-kore", "el")).toBe("/collections/kronos-kore");
    expect(formPagePath("/el/contact", "el")).toBe("/contact");
    expect(formPagePath("/el", "el")).toBe("/");
  });

  it("writes an English page's address under /en", () => {
    expect(formPagePath("/en/brands/effe", "en")).toBe("/en/brands/effe");
    expect(formPagePath("/en/contact", "en")).toBe("/en/contact");
    expect(formPagePath("/en", "en")).toBe("/en");
  });

  it("drops a trailing slash, as the site's addresses have none", () => {
    expect(formPagePath("/showrooms/kolonaki/", "el")).toBe("/showrooms/kolonaki");
  });

  it("writes nothing where there is no path, or one outside the site's grammar, rather than an address the server refuses", () => {
    expect(formPagePath(null, "el")).toBeNull();
    for (const path of ["/collections/Kronos-Kore", "/collections/kronos%20kore", "/collections/kronos kore", "/products/κ"]) {
      expect(formPagePath(path, "el"), path).toBeNull();
    }
  });
});
