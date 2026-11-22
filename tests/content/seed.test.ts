// SITE_PLAN.md 4.4, step 4, Done when: `npm run content:check` passes on the seed of 2.10; every copy string in the
// brand, collection, product, story and page records carries [PLACEHOLDER], and no measured field in them holds a
// value; the only strings without it are the category labels of taxonomy/categories.json, the navigation labels of
// 1.2, and the showroom and company values of section 5, the last two each in a record with status review and a named
// source. A string is copy or a value unless its field holds an id, a reference, a closed-list value or a file path.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import demoData from "../../design-system/vendor/data/catalogue-demo.json";
import registerJson from "../../messages/register.json";
import { PLACEHOLDER } from "@/lib/content/constants";
import { isDownload, isFormatRow, isImageRef, isMaterialImage, isOption, isSpecRow, isTechRow, walk } from "@/lib/content/integrity/walk";
import { formatPath } from "@/lib/content/problems";
import type { PathSegment } from "@/lib/content/problems";
import type { Source } from "@/lib/content/schemas";
import { ROOT, readSeed } from "./seed-files";
import type { Seed } from "./seed-files";

const MARK = `${PLACEHOLDER} `;

/** Where the design system recorded the showroom and company values from afoideli.gr, and when (2.10, section 5). */
const DEMO_FILE = "design-system/vendor/data/catalogue-demo.json";
const RECORDED = "2026-10-03";

/** Fields whose strings are ids, references, closed-list values or file paths (SITE_PLAN.md 2.2 to 2.6): never copy. */
const STRUCTURAL = new Set([
  "id", "slug", "status", "key", "brand", "collection", "category", "sub", "type", "page", "external",
  "enquiry", "showroom", "defaultType", "types", "items", "imageMode", "rights", "src", "swatch", "file", "position",
]);

/** The records whose every copy string is a placeholder: brands, collections, products, stories and pages (2.10). */
const PLACEHOLDER_RECORDS = /^(?:brands|collections|products|moodboard|pages)\//;

/** The fields that may hold a string without [PLACEHOLDER], by file (SITE_PLAN.md 2.10, 1.2 and section 5). */
const PLAIN_FIELDS: readonly { readonly files: RegExp; readonly fields: readonly string[] }[] = [
  { files: /^taxonomy\/categories\.json$/, fields: ["[].label.el", "[].label.en", "[].subs[].label.el", "[].subs[].label.en"] },
  {
    files: /^site\/navigation\.json$/,
    fields: ["header[].label.el", "header[].label.en", "footer[].title.el", "footer[].title.en", "footer[].items[].label.el", "footer[].items[].label.en"],
  },
  { files: /^site\/settings\.json$/, fields: ["company.name.el", "company.name.en", "company.email", "company.web"] },
  // Round 17, wave 2 (S-01): the one Decor Walther collection became three; its old address leads to their category.
  { files: /^site\/redirects\.json$/, fields: ["[].from", "[].to"] },
  // Wave 8 (BR-03): the search's synonyms, words the owner lists and a line for whoever edits them; never shown as copy.
  { files: /^site\/synonyms\.json$/, fields: ["note", "el[][]", "en[][]"] },
  {
    files: /^showrooms\//,
    fields: [
      "name.el", "name.en", "address.el[]", "address.en[]", "phones[]", "email", "maps",
      "hours[].days.el", "hours[].days.en", "hours[].daysShort.el", "hours[].daysShort.en", "hours[].time.el", "hours[].time.en",
    ],
  },
];

function nav(el: string, en: string, page: string) {
  return { label: { el, en }, target: { page } };
}

/**
 * SITE_PLAN.md 1.2: the six header items in the client's order; the footer's catalogue column, titled with the system's
 * word «Προϊόντα», and its company column, titled «Εταιρεία», whose first item is the About page. English is the
 * system's dictionary (Products, Company, Contact) and «Συλλογές» / Collections.
 */
/**
 * SITE_PLAN.md 1.2's navigation, trimmed to the pages the site serves (round 17): Moodboard is built later (D-06), and the
 * Products and Company (About) pages do not exist (R-17).
 */
const NAVIGATION = {
  header: [nav("Brands", "Brands", "brands"), nav("Συλλογές", "Collections", "collections"), nav("Επικοινωνία", "Contact", "contact"), nav("Showrooms", "Showrooms", "showrooms")],
  footer: [
    { title: { el: "Προϊόντα", en: "Products" }, items: [nav("Brands", "Brands", "brands"), nav("Συλλογές", "Collections", "collections")] },
    { title: { el: "Εταιρεία", en: "Company" }, items: [nav("Showrooms", "Showrooms", "showrooms"), nav("Επικοινωνία", "Contact", "contact")] },
  ],
};

/** The system marks a proposed label with a final asterisk, which its templates strip (bundle.js, clean()). */
const PROPOSED = /\*$/;

function systemLabel(el: string, en: string) {
  const proposed = PROPOSED.test(el) || PROPOSED.test(en);
  return { label: { el: el.replace(PROPOSED, ""), en: en.replace(PROPOSED, "") }, ...(proposed ? { proposed: true } : {}) };
}

/** The English names the owner gave a category of the design system's (round 17, wave 8: «Σκίαστρα» is «Sunbreaks», CN-31). */
const OWNER_ENGLISH: Readonly<Record<string, string>> = { shading: "Sunbreaks" };

/** The design system's eleven categories with its own labels, in the stored shape (SITE_PLAN.md 2.7, item 15), but the owner's English. */
const SYSTEM_CATEGORIES = demoData.categories.map((category) => ({
  id: category.id,
  ...systemLabel(category.el, OWNER_ENGLISH[category.id] ?? category.en),
  subs: category.subs.map((sub) => ({ id: sub.id, ...systemLabel(sub.el, sub.en) })),
}));

/**
 * The families the owner added after the design system's eleven (round 17: accessories, from the Decor Walther material;
 * wave 5: natural materials and wall panels, their labels proposed until he confirms them).
 */
const OWNER_CATEGORIES = [
  { id: "accessories", label: { el: "Αξεσουάρ", en: "Accessories" }, subs: [] },
  {
    id: "natural-materials",
    label: { el: "Φυσικά υλικά", en: "Natural materials" },
    proposed: true,
    subs: [
      { id: "natural-terrazzo", label: { el: "Φυσικό terrazzo", en: "Natural terrazzo" }, proposed: true },
      { id: "surfaces", label: { el: "Επιφάνειες", en: "Surfaces" }, proposed: true },
    ],
  },
  { id: "wall-panels", label: { el: "Πάνελ τοίχου", en: "Wall panels" }, proposed: true, subs: [] },
];

/** The footer template's short day names, which step 1.6 moved into content with each showroom (register.json). */
const SHORT_DAYS: Readonly<Record<string, { readonly el: string; readonly en: string }>> = {
  "Δευτέρα – Παρασκευή": registerJson["template:footer:weekdaysShort"].text,
  Σάββατο: registerJson["template:footer:saturdayShort"].text,
};

/** A showroom's values as the design system recorded them, in the stored shape (SITE_PLAN.md 2.6, 2.7 item 8). */
function recordedShowroom(id: string) {
  const room = demoData.showrooms.find((item) => item.id === id);
  if (!room) throw new Error(`the design system's demo data has no showroom "${id}"`);
  return {
    name: room.name,
    address: room.address,
    phones: room.phones,
    email: room.email,
    hours: room.hours.map((hour) => ({
      days: { el: hour.el, en: hour.en },
      daysShort: SHORT_DAYS[hour.el],
      time: { el: hour.t, en: hour.tEn ?? hour.t },
    })),
    maps: room.maps,
  };
}

interface Found {
  readonly path: string;
  readonly value: string;
}

/** The field a value belongs to: the last named segment of its path, list positions skipped. */
function fieldOf(path: readonly PathSegment[]): string {
  return path.filter((segment): segment is string => typeof segment === "string").at(-1) ?? "";
}

/** Every string of a file that is not structural and not in its source list: its copy and its values. */
function stringsOf(data: unknown): Found[] {
  return [...walk(data)].flatMap(({ path, value }) =>
    typeof value === "string" && path[0] !== "sources" && !STRUCTURAL.has(fieldOf(path)) ? [{ path: formatPath(path), value }] : [],
  );
}

/** "[PLACEHOLDER] " followed by at least two words: the slot and its limit, e.g. "Collection introduction, two …". */
function namesItsSlot(value: string): boolean {
  return value.startsWith(MARK) && value.slice(MARK.length).trim().split(/\s+/).length >= 2;
}

/** "hours[1].days.el" -> "hours[].days.el": the field, whatever the list position. */
function fieldPattern(path: string): string {
  return path.replace(/\[\d+\]/g, "[]");
}

/** Every value in a placeholder record that a source would have to state: numbers, files, row values and codes. */
function heldFacts(data: unknown): string[] {
  return [...walk(data)].flatMap(({ path, value }): PathSegment[][] => {
    // Thicknesses, sizes in bytes, coordinates, pixel sizes and every numeric list hold numbers.
    if (typeof value === "number") return [[...path]];
    if (isImageRef(value)) return value.src === null ? [] : [[...path, "src"]];
    if (isMaterialImage(value)) return (["src", "swatch"] as const).filter((key) => value[key] !== null).map((key) => [...path, key]);
    if (isOption(value)) return value.swatch === null ? [] : [[...path, "swatch"]];
    if (isFormatRow(value)) return Object.keys(value.codes).filter((key) => value.codes[key] !== null).map((key) => [...path, "codes", key]);
    if (isTechRow(value)) {
      const values = value.values.flatMap((item, i) => (item === null ? [] : [[...path, "values", i]]));
      return value.norm === null ? values : [[...path, "norm"], ...values];
    }
    if (isSpecRow(value)) return value.value === null ? [] : [[...path, "value"]];
    if (isDownload(value)) return value.file === null ? [] : [[...path, "file"]];
    return [];
  }).map(formatPath);
}

function expectReviewWithSource(file: string, data: { readonly status: string; readonly sources: readonly Source[] }): void {
  expect(data.status, file).toBe("review");
  expect(data.sources[0], file).toMatchObject({ file: DEMO_FILE, retrieved: RECORDED });
  expect(data.sources[0]?.label, file).toMatch(/design system.*afoideli\.gr/i);
  for (const source of data.sources) {
    expect(source.file !== null && existsSync(join(ROOT, source.file)), `${file}: ${source.label}`).toBe(true);
  }
}

let seed: Seed;
beforeAll(async () => {
  seed = await readSeed();
});

function placeholderRecords(): [string, unknown][] {
  return Object.entries(seed.files).filter(([file]) => PLACEHOLDER_RECORDS.test(file));
}

describe("the seed of SITE_PLAN.md 2.10", () => {
  it("passes npm run content:check: every file passes its schema and the integrity pass finds no problem", () => {
    expect(seed.problems).toEqual([]);
  });

  it("keeps the 3 brands, 6 collections, 18 products, 4 stories and 8 pages placeholders without a source", () => {
    const records = placeholderRecords();
    expect(records).toHaveLength(3 + 6 + 18 + 4 + 8);
    for (const [file, data] of records) expect(data, file).toMatchObject({ status: "placeholder", sources: [] });
  });
});

describe("the brand, collection, product, story and page records", () => {
  it("begin every copy string with [PLACEHOLDER] and name its slot, in both languages", () => {
    const offending = placeholderRecords().flatMap(([file, data]) => {
      const strings = stringsOf(data);
      expect(strings.length, file).toBeGreaterThan(0);
      return strings.filter(({ value }) => !namesItsSlot(value)).map(({ path, value }) => `${file}: ${path} = ${value}`);
    });
    expect(offending).toEqual([]);
  });

  it("hold no measured value: no number, image file, row value, code, swatch or download file", () => {
    const offending = placeholderRecords().flatMap(([file, data]) => heldFacts(data).map((path) => `${file}: ${path}`));
    expect(offending).toEqual([]);
  });
});

describe("strings without [PLACEHOLDER]", () => {
  it("are only category labels, navigation labels, and showroom and company values", () => {
    const found = Object.entries(seed.files).flatMap(([file, data]) =>
      stringsOf(data)
        .filter(({ value }) => !value.startsWith(MARK))
        .map(({ path }) => `${file}: ${fieldPattern(path)}`),
    );
    const allowed = Object.keys(seed.files).flatMap((file) =>
      (PLAIN_FIELDS.find((entry) => entry.files.test(file))?.fields ?? []).map((field) => `${file}: ${field}`),
    );
    expect([...new Set(found)].sort()).toEqual([...new Set(allowed)].sort());
  });

  it("in taxonomy/categories.json are the design system's eleven categories with its own labels (but the English the owner gave one), then the owner's", () => {
    expect(SYSTEM_CATEGORIES).toHaveLength(11);
    expect(seed.files["taxonomy/categories.json"]).toEqual([...SYSTEM_CATEGORIES, ...OWNER_CATEGORIES]);
  });

  it("in site/navigation.json are the labels of SITE_PLAN.md 1.2, each item with its own id", () => {
    const { header, footer } = seed.content.navigation.data;
    const items = [...header, ...footer.flatMap((group) => group.items)];
    expect({
      header: header.map(({ label, target }) => ({ label, target })),
      footer: footer.map(({ title, items: groupItems }) => ({ title, items: groupItems.map(({ label, target }) => ({ label, target })) })),
    }).toEqual(NAVIGATION);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  });

  it("in site/settings.json are the company values recorded from afoideli.gr, in a review record naming that source", () => {
    const { file, data } = seed.content.settings;
    expectReviewWithSource(file, data);
    expect(data.company).toEqual({
      name: { el: demoData.company.el, en: demoData.company.en },
      since: null,
      email: demoData.company.email,
      web: demoData.company.web,
      vat: null,
      gemi: null,
    });
    expect(data.footer.social).toEqual([]);
  });

  it("in the showroom records are the values recorded from afoideli.gr, in review records naming that source", () => {
    const rooms = seed.content.entities.showroom;
    expect(rooms.map(({ data }) => data.id).sort()).toEqual(["kolonaki", "peristeri"]);
    for (const { file, data } of rooms) {
      expectReviewWithSource(file, data);
      expect(data, file).toMatchObject({ ...recordedShowroom(data.id), geo: null });
    }
    expect(rooms.find(({ data }) => data.id === "kolonaki")?.data.name).toEqual({ el: "Κολωνάκι", en: "Kolonaki" });
  });
});
