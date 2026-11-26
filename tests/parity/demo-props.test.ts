// The demo records (components/ds-preview/demo) as the React components take them, with every Localized value
// resolved to the page's language. The expectations come from the original design package itself: AfoiDeli.L, and
// what the original's own templates render for the same records. No colour or font literal appears here: npm run
// verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  brandName,
  categoryLabel,
  localize,
  localizeList,
  resolveLocalized,
  resolveShowroom,
  type DemoLocalized,
} from "@/components/ds-preview/demo/data";
import { afoiDeli, demo, LANGS, renderTemplate } from "./harness.ts";

/** The category ids the original's footer links to, in its order (bundle.js, tpl.footer). */
const FOOTER_CATEGORIES = ["tiles", "sanitary", "taps", "furniture", "parquet", "kitchens"];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Every object under value whose only keys are el and en: the values the original passes to L(). */
function localizedValues(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(localizedValues);
  if (!isPlainObject(value)) return [];
  const keys = Object.keys(value);
  if (keys.length > 0 && keys.every((key) => key === "el" || key === "en")) return [value];
  return Object.values(value).flatMap(localizedValues);
}

function isStringLocalized(value: Record<string, unknown>): value is Record<string, unknown> & DemoLocalized {
  return Object.values(value).every((part) => typeof part === "string");
}

/** A copy made here of a value made in the bundle's jsdom window, so that the two compare as plain data. */
function asPlainData(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value)) as unknown;
}

const textOf = (node: Node | null | undefined): string => node?.textContent ?? "";

describe("the demo dataset", () => {
  it("is AfoiDeli.demo, the records the original design package's templates read", () => {
    expect(demo).toEqual(asPlainData(afoiDeli.demo));
  });

  it("is frozen, so that no fixture or component can change it", () => {
    expect(Object.isFrozen(demo)).toBe(true);
    expect(Object.isFrozen(demo.collections[0].colours[0])).toBe(true);
    expect(Object.isFrozen(demo.showrooms[1].hours)).toBe(true);
  });
});

describe("localize", () => {
  it("resolves every Localized value of the demo as AfoiDeli.L does, in both languages", () => {
    const values = localizedValues(demo).filter(isStringLocalized);
    expect(values.length).toBeGreaterThan(50);
    for (const lang of LANGS) {
      for (const value of values) expect(localize(value, lang), JSON.stringify(value)).toBe(afoiDeli.L(value, lang));
    }
  });

  it("follows L() at the edges: no value, a plain string, Greek only, English only, an empty translation", () => {
    const edges: readonly (DemoLocalized | null | undefined)[] = [
      null,
      undefined,
      "",
      "Kronos",
      { el: "Χρώμα" },
      { en: "Colour" },
      { el: "Χρώμα", en: "" },
      { el: "", en: "Colour" },
    ];
    for (const lang of LANGS) {
      for (const value of edges) {
        expect(localize(value, lang), `${lang}: ${JSON.stringify(value) ?? "undefined"}`).toBe(afoiDeli.L(value, lang) ?? "");
      }
    }
  });
});

describe("localizeList", () => {
  it("picks a paired list's language as the original design package's collection card does", () => {
    for (const lang of LANGS) {
      for (const collection of demo.collections) {
        const card = JSDOM.fragment(renderTemplate("collectionCard", collection, { lang }));
        const shown = [...card.querySelectorAll(".ad-facts li")].map(textOf);
        expect(localizeList(collection.facts, lang), `${collection.id} (${lang})`).toEqual(shown);
      }
    }
  });

  it("gives an empty list for no list", () => {
    expect(localizeList(null, "el")).toEqual([]);
    expect(localizeList(undefined, "en")).toEqual([]);
  });
});

describe("resolveLocalized", () => {
  it("leaves no Localized value in a resolved record, and resolves each as L() does", () => {
    const records = [...demo.collections, ...demo.models, demo.kitchen, ...demo.showrooms];
    for (const lang of LANGS) {
      for (const record of records) expect(localizedValues(resolveLocalized(record, lang)), record.id).toEqual([]);
      const [pierreVive] = demo.collections;
      const resolved = resolveLocalized(pierreVive, lang);
      expect(resolved.summary).toBe(localize(pierreVive.summary, lang));
      expect(resolved.facts).toEqual(localizeList(pierreVive.facts, lang));
      expect(resolved.media.hero?.alt).toBe(localize(pierreVive.media.hero?.alt, lang));
      expect(resolved.downloads?.map((download) => download.label)).toEqual(
        pierreVive.downloads?.map((download) => localize(download.label, lang)),
      );
    }
  });

  it("keeps objects that are more than a Localized value: categories, opening hours, the company", () => {
    expect(resolveLocalized(demo.categories, "en")).toEqual(demo.categories);
    expect(resolveLocalized(demo.showrooms[1].hours, "en")).toEqual(demo.showrooms[1].hours);
    expect(resolveLocalized(demo.company, "en")).toEqual(demo.company);
  });

  it("returns new objects and leaves the demo as it was", () => {
    const [highline] = demo.models;
    const before = JSON.stringify(highline);
    const resolved = resolveLocalized(highline, "en");
    expect(resolved).not.toBe(highline);
    expect(JSON.stringify(highline)).toBe(before);
  });
});

describe("brandName and categoryLabel", () => {
  it("name a brand as the original design package's cards do, and fall back to the id", () => {
    for (const collection of demo.collections) {
      const card = JSDOM.fragment(renderTemplate("collectionCard", collection, { lang: "el" }));
      expect(brandName(collection.brand)).toBe(textOf(card.querySelector(".ad-card__brand")));
    }
    expect(brandName("no-such-brand")).toBe("no-such-brand");
  });

  it("label a category as the original design package's footer does, and fall back to the id", () => {
    for (const lang of LANGS) {
      const footer = JSDOM.fragment(renderTemplate("footer", { lang }));
      const links = [...(footer.querySelector("nav.ad-footer__col")?.querySelectorAll("a") ?? [])].map(textOf);
      expect(links.slice(0, FOOTER_CATEGORIES.length)).toEqual(FOOTER_CATEGORIES.map((id) => categoryLabel(id, lang)));
    }
    expect(categoryLabel("no-such-category", "en")).toBe("no-such-category");
  });
});

describe("resolveShowroom", () => {
  it("gives what the original design package's showroom card shows: name, address lines, hours, phones, email and map link", () => {
    for (const lang of LANGS) {
      for (const showroom of demo.showrooms) {
        const card = JSDOM.fragment(renderTemplate("showroomCard", showroom, { lang }));
        const props = resolveShowroom(showroom, lang);
        const address = [...(card.querySelector("address")?.childNodes ?? [])].filter((node) => node.nodeType === 3);
        const days = [...card.querySelectorAll(".ad-hours dt")].map(textOf);
        const times = [...card.querySelectorAll(".ad-hours dd")].map(textOf);
        expect(props.id).toBe(showroom.id);
        expect(props.name).toBe(textOf(card.querySelector(".ad-showroom__name")));
        expect(props.address).toEqual(address.map(textOf));
        expect(props.hours).toEqual(days.map((day, i) => ({ days: day, time: times[i] })));
        expect(props.phones).toEqual([...card.querySelectorAll('a[href^="tel:"]')].map(textOf));
        expect(props.email).toBe(textOf(card.querySelector('a[href^="mailto:"]')));
        expect(props.maps).toBe(card.querySelector('a[target="_blank"]')?.getAttribute("href"));
      }
    }
  });
});
