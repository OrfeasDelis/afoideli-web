// lib/content/placeholder-copy.ts: on the live site, by the owner's decision, copy that begins with «[PLACEHOLDER]»
// renders nothing, and the block it leaves empty is not drawn; in the review stage the markers stay, as the content
// rules require, so that the owner sees what copy is owed. The content layer blanks such copy in every view it gives
// at the production stage. The publish gates also refuse a published record that holds a placeholder
// (lib/content/integrity/placeholders.ts): this is the safety under them.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { PLACEHOLDER } from "@/lib/content/constants";
import { withoutPlaceholders } from "@/lib/content/placeholder-copy";
import type { ContentSource } from "@/lib/content/source";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles } from "./fixtures";

const P = PLACEHOLDER;

describe("withoutPlaceholders", () => {
  it("blanks every string that begins with the marker, at any depth, and keeps every other value", () => {
    const view = {
      name: "Kore",
      summary: `${P} Collection introduction`,
      facts: ["5×30 cm", `${P} Fact`],
      image: { src: "/media/a.webp", width: 10, height: 10, alt: `${P} Alt text` },
      nested: [{ body: `${P} Body`, count: 3, open: true, none: null }],
    };
    expect(withoutPlaceholders(view)).toEqual({
      name: "Kore",
      summary: "",
      facts: ["5×30 cm", ""],
      image: { src: "/media/a.webp", width: 10, height: 10, alt: "" },
      nested: [{ body: "", count: 3, open: true, none: null }],
    });
  });

  it("keeps a string that holds the marker anywhere but at its start, and changes nothing it is given", () => {
    const view = Object.freeze({ line: `See ${P}`, list: Object.freeze([`${P} x`]) });
    expect(withoutPlaceholders(view)).toEqual({ line: `See ${P}`, list: [""] });
    expect(view.list[0]).toBe(`${P} x`);
  });
});

describe("the content layer's views", () => {
  /**
   * A source that serves the review fixtures as published: the publish gates would refuse records that hold placeholders,
   * so this one leaves the gates out, to show what the production stage does with copy that reaches it all the same.
   */
  function publishedAnyway(): ContentSource {
    const inner = createMemorySource(contentFiles());
    const publish = <T extends { readonly status: string }>(record: T): T => ({ ...record, status: "published" });
    return {
      site: async () => publish(await inner.site()),
      page: async (key) => {
        const page = await inner.page(key);
        return page === null ? null : publish(page);
      },
      all: async (type) => (await inner.all(type)).map((record) => publish(record)),
      bySlug: async (type, slug) => {
        const record = await inner.bySlug(type, slug);
        return record === null ? null : publish(record);
      },
    };
  }

  it("blank the placeholder copy at the production stage: the help block, a summary, a showroom's description", async () => {
    const api = createContentApi(publishedAnyway(), { stage: "production" });
    const site = await api.getSite("el");
    expect(site.assist).toEqual({ title: "", body: "" });
    expect(site.footer.line).toBe("");
    expect(site.seo.description).toBe("");
    const product = await api.getProduct("en", "brand-a-product-1");
    expect(product?.summary).toBe("");
    expect(product?.name).toBe("");
    const room = await api.getShowroom("el", "kolonaki");
    expect(room?.description.every((paragraph) => paragraph === "")).toBe(true);
    expect((await api.listCollections("en")).items.every((card) => !card.summary.startsWith(P))).toBe(true);
    expect((await api.getSearchIndex("el")).every((entry) => !entry.extra.includes(P) && !entry.meta.startsWith(P))).toBe(true);
  });

  it("keep the markers in the review stage, so the owner sees what copy is owed", async () => {
    const api = createContentApi(publishedAnyway(), { stage: "review" });
    expect((await api.getSite("el")).assist.title.startsWith(P)).toBe(true);
    expect((await api.getProduct("en", "brand-a-product-1"))?.summary.startsWith(P)).toBe(true);
  });
});
