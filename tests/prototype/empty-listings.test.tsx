// @vitest-environment jsdom
// Round 17, wave 8 (BR-15; the owner's answer of 22 November: "Fix all three", here the empty states' wording): while the
// production stage serves no collection or no showroom (the staging period behind the password, or a day a record is
// withdrawn), the Collections index and the Showrooms index say so plainly, as an empty category's page does («Χωρίς
// καταχωρισμένα προϊόντα», «… δεν έχουν καταχωριστεί ακόμη στον ιστότοπο»), where they said «0 συλλογές · 0 brands»,
// «Καμία συλλογή δεν ταιριάζει με αυτά τα φίλτρα» with no filter set, and «0 showrooms στην Αθήνα» above «Επιλέξτε
// showroom…». With records, both pages are as they were. Greek and English.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CollectionsView, loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { ShowroomsView } from "@/components/prototype/ShowroomViews";
import { listShowrooms } from "@/lib/content";
import el from "../../messages/el.json";
import en from "../../messages/en.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOCALES = ["el", "en"] as const;
const WORDS = { el, en } as const;
const assist = { title: "[PLACEHOLDER] Βοήθεια", body: "[PLACEHOLDER] Κείμενο" };

/** The page's text as a visitor reads it: what is hidden is left out. */
function shown(container: HTMLElement): string {
  const copy = container.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll("[hidden], .ad-sr")) hidden.remove();
  return copy.textContent ?? "";
}

describe.each(LOCALES)("the Collections index with nothing listed (%s)", (locale) => {
  const words = WORDS[locale];

  it("says that the collections are not listed yet, and offers no filter, sort or count", () => {
    const { container } = renderClient(<CollectionsView entries={[]} assist={assist} />, { locale });
    const text = shown(container);
    expect(text).toContain(words.site.collectionsPage.notListed);
    expect(text).toContain(words.site.listing.nothingListed);
    expect(text).not.toContain(words.ds.emptyTitle);
    expect(text).not.toContain(words.ds.clearAll);
    expect(container.querySelector(".ad-filterbar")).toBeNull();
    expect(text).not.toContain(words.site.collectionsPage.deck);
  });

  it("is as it was with the records: their count, the deck, the filters and the cards", async () => {
    const entries = await loadCollectionEntries(locale);
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />, { locale });
    const text = shown(container);
    expect(text).not.toContain(words.site.collectionsPage.notListed);
    expect(text).toContain(words.site.collectionsPage.deck);
    expect(container.querySelector(".ad-filterbar")).not.toBeNull();
    expect(container.querySelectorAll(".ad-card")).toHaveLength(entries.length);
  });
});

describe.each(LOCALES)("the Showrooms index with no showroom (%s)", (locale) => {
  const words = WORDS[locale];

  it("says that the showrooms are not listed yet, with no count and no call to choose one", () => {
    const { container } = renderClient(<ShowroomsView showrooms={[]} assist={assist} />, { locale });
    const text = shown(container);
    expect(text).toContain(words.site.showroomsPage.notListed);
    expect(text).not.toMatch(/\b0 showrooms/u);
    expect(text).not.toContain(words.site.showroomsPage.deck);
  });

  it("stands its sentence under the title on a phone, in the empty Collections page's arrangement", () => {
    // With no kicker, the hero's three-part grid keeps two columns on a phone (pages.css, .fb-page-hero--no-kicker), which
    // squeezed the sentence into a column a word or two wide at 390px; the split arrangement stacks below 761px.
    const { container } = renderClient(<ShowroomsView showrooms={[]} assist={assist} />, { locale });
    const hero = container.querySelector("section.fb-page-hero--split");
    expect(hero).not.toBeNull();
    expect(hero?.textContent).toContain(words.site.showroomsPage.notListed);
    expect(container.querySelector(".fb-page-hero--no-kicker")).toBeNull();
  });

  it("is as it was with the records: their count and the call to choose one", async () => {
    const showrooms = (await listShowrooms(locale)).items;
    const { container } = renderClient(<ShowroomsView showrooms={showrooms} assist={assist} />, { locale });
    const text = shown(container);
    expect(text).toContain(words.site.showroomsPage.deck);
    expect(text).toMatch(new RegExp(`${showrooms.length} showrooms`, "u"));
    expect(text).not.toContain(words.site.showroomsPage.notListed);
  });
});
