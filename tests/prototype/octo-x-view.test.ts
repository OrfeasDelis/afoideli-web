// Zucchetti Octo X on the one product sheet: its page states what its collection record and the configurator's data state,
// and leaves the choice of function, model and finish to the configurator in the sheet's slot. The opening photograph
// names the exact products it shows, each leading to the configurator with that model and finish chosen.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { OCTO_PATH } from "@/components/prototype/configurator/octo-x";
import { octoXData } from "@/components/prototype/configurator/octo-x-data";
import { OCTO_X_SLUG, octoXProductView } from "@/components/prototype/octo-x-view";
import { getCollection, type CollectionView } from "@/lib/content";

const data = octoXData("el");
const models = data.groups.reduce((count, group) => count + group.models.length, 0);

async function record(): Promise<CollectionView> {
  const view = await getCollection("el", OCTO_X_SLUG);
  if (view === null) throw new Error("no Octo X record");
  return view;
}

describe("octoXProductView", () => {
  it("stands at the configurator's own address, named as the data names it, with the record's brand and summary", async () => {
    const source = await record();
    const view = octoXProductView(source, data, "el");

    expect(view.slug).toBe("zucchetti-octo-x");
    expect(view.href).toBe(OCTO_PATH);
    expect(view.name).toBe(data.name);
    expect(view.brand).toEqual(source.brand);
    expect(view.summary).toBe(source.summary);
    expect(view.collection).toBeNull();
    expect(view.back).toEqual({ href: "/categories/taps", label: "Μπαταρίες", external: false });
    expect(view.enquiry).toEqual({ types: source.enquiry.types, href: "#enquiry" });
  });

  it("states how many models and finishes the configurator holds, and leaves the choices to it", async () => {
    const view = octoXProductView(await record(), data, "el");

    expect(view.keyFacts).toEqual([
      { label: "Μοντέλα", value: String(models) },
      { label: "Φινιρίσματα", value: String(data.finishes.length) },
    ]);
    expect(view.finishes).toEqual([]);
    expect(view.formats).toEqual([]);
    expect(view.downloads).toEqual([]);
    expect(view.related).toEqual([]);
    expect(view.type).toBe("");
  });

  it("opens with the record's photograph, which names its two products, each leading to the configurator set to it", async () => {
    const source = await record();
    const [hero] = octoXProductView(source, data, "el").gallery;

    expect(hero?.src).toBe(source.media.hero?.src);
    expect(hero?.alt).toBe(source.media.hero?.alt);
    // The rows name what the caption would say, so the caption is not said twice.
    expect(hero?.caption).toBeUndefined();
    expect(hero?.shown?.map((row) => [row.product, row.href])).toEqual([
      ["ZOX5515 · PVD Brushed British Gold", expect.stringMatching(/^\/products\/zucchetti-octo-x\?fn=\w+&g=[\w-]+&m=ZOX5515&f=xp31#configurator$/u)],
      ["ZOX5516 · PVD Brushed Gold", expect.stringMatching(/^\/products\/zucchetti-octo-x\?fn=\w+&g=[\w-]+&m=ZOX5516&f=xp41#configurator$/u)],
    ]);
    expect(hero?.shown?.every((row) => row.size === null)).toBe(true);
    expect(octoXProductView(source, data, "el").imageMode).toBe("context");
  });

  it("without its record, still names the page and shows the image-pending frame rather than invent a photograph", () => {
    const view = octoXProductView(null, data, "el");

    expect(view.name).toBe(data.name);
    expect(view.brand).toEqual({ slug: "zucchetti", name: "Zucchetti", href: "/brands/zucchetti" });
    expect(view.summary).toBe("");
    expect(view.gallery).toEqual([null]);
    expect(view.media.card).toBeNull();
  });
});

describe("octoXProductView in English (round 17)", () => {
  it("stands at the English address, its facts in English and its photograph's rows leading to the English configurator", async () => {
    const source = await getCollection("en", OCTO_X_SLUG);
    const view = octoXProductView(source, octoXData("en"), "en");

    expect(view.href).toBe(`/en${OCTO_PATH}`);
    expect(view.back).toEqual({ href: "/en/categories/taps", label: "Taps", external: false });
    expect(view.keyFacts.map((fact) => fact.label)).toEqual(["Models", "Finishes"]);
    expect(view.keyFacts.map((fact) => fact.value)).toEqual([String(models), String(data.finishes.length)]);
    expect(view.gallery[0]?.shown?.every((row) => row.href?.startsWith(`/en${OCTO_PATH}?`))).toBe(true);
  });
});
