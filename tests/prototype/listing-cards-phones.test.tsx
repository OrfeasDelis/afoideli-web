// @vitest-environment jsdom
// Round 17, wave 8 (BR-22; the owner, 22 November: "Two across on phones, like the similar collections"): below 761px a
// listing of collection cards stands two across. Each listing card's picture is fetched for its slot, half a phone's column
// below 600px, as wide as before from 600px; the stylesheet's part is read from its file, as the similar collections' test
// reads theirs, and the browser proves the columns (tests/e2e/listings-phones.spec.ts). Every collection record's card is
// checked, in both languages, so a new record joins the test.
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { SIZES_CARD_LISTING, SIZES_CARD_THREE } from "@/components/ui/Media";
import { allCollections } from "@/components/prototype/catalogue-records";
import { listCollections } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOCALES = ["el", "en"] as const;

/** A phone's listing column: the page's column (its margins 18px each) less the gap of 18px, halved. */
const PHONE_SLOT = "calc(50vw - 27px)";

/** The clauses of a `sizes` value, each "(condition) slot" or the last, bare slot. */
const clauses = (sizes: string): readonly string[] => sizes.split(/,\s*(?![^()]*\))/).map((clause) => clause.trim());

describe("a listing card's picture", () => {
  it("is fetched for half a phone's column below 600px, and for the slots it had from 600px", () => {
    const listing = clauses(SIZES_CARD_LISTING);
    expect(listing.at(-1)).toBe(PHONE_SLOT);
    expect(listing.slice(0, -1)).toEqual(clauses(SIZES_CARD_THREE).slice(0, -1));
  });

  it.each(LOCALES)("takes that slot on every collection record's listing card (%s)", async (locale) => {
    const records = new Set((await listCollections(locale)).items.map((card) => card.id));
    const entries = (await allCollections(locale)).filter(({ view }) => records.has(view.id));
    expect(entries.length).toBeGreaterThan(0);
    let pictures = 0;
    for (const { view, card } of entries) {
      const { container } = renderClient(card(true), { locale });
      const image = container.querySelector(".ad-card__media img");
      if (image !== null) {
        pictures += 1;
        expect(image.getAttribute("sizes"), view.id).toBe(SIZES_CARD_LISTING);
      }
      cleanup();
    }
    expect(pictures).toBeGreaterThan(0);
  });
});

describe("the listings' phone rules (styles/floor-bath/restyle.css)", () => {
  const css = readFileSync(join(process.cwd(), "styles/floor-bath/restyle.css"), "utf8");
  const phone = (() => {
    const start = css.indexOf("@media (max-width: 760px) {\n  .site-frame .ad-grid--collections:has(> .ad-card)");
    return start < 0 ? "" : css.slice(start, css.indexOf("\n}\n", start));
  })();

  it("stand a grid of collection cards two across below 761px, and leave any other grid alone", () => {
    expect(phone).toMatch(/\.site-frame \.ad-grid--collections:has\(> \.ad-card\) \{\s*--ad-cols: 2;/);
  });

  it("leave a card's line to the collection's page, and set a card alone in its last row beside its photograph", () => {
    expect(phone).toMatch(/\.ad-grid--collections > \.ad-card \.ad-card__desc \{\s*display: none;/);
    expect(phone).toMatch(/\.ad-grid--collections > \.ad-card:last-child:nth-child\(odd\) \{[^}]*grid-column: 1 \/ -1;[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);[^}]*column-gap: var\(--gap\);/);
  });
});
