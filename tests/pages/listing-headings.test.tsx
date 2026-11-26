// @vitest-environment jsdom
// On the listing pages no heading follows the one before it more than one level down, so a card's name never follows
// the page's h1 two levels down (axe-core's heading-order rule): a screen-reader user moves by heading level, and a
// missing level reads as a missing section. A listing of cards directly under the h1 is named by a visually hidden h2
// the site writes for the same cards elsewhere: «Συλλογές» / "Collections" over collection cards, as the taps,
// sanitary-ware, brand and space pages title theirs; «Στοιχεία επικοινωνίας» / "Contact details" over the showrooms'
// cards, as Contact titles them. Nothing a visitor sees changes (.ad-sr). Every category of the taxonomy is rendered,
// so a new one joins the test; the browser checks the served pages (tests/e2e/heading-order.spec.ts).
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CategoryView } from "@/components/pages/CategoryViews";
import { CollectionsView, loadCollectionEntries } from "@/components/pages/CollectionsView";
import { navCategoryIds } from "@/components/pages/nav";
import { ShowroomPageView, ShowroomsView } from "@/components/pages/ShowroomViews";
import { listShowrooms } from "@/lib/content";
import el from "../../messages/el.json";
import en from "../../messages/en.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const LOCALES = ["el", "en"] as const;
const WORDS = { el, en } as const;
const assist = { title: "[PLACEHOLDER] Βοήθεια", body: "[PLACEHOLDER] Κείμενο" };

/** The headings of the rendered main, in order, as level and text. */
function outline(container: HTMLElement): readonly (readonly [number, string])[] {
  return [...container.querySelectorAll(":is(h1, h2, h3, h4, h5, h6)")]
    .filter((heading) => heading.closest("[hidden]") === null)
    .map((heading) => [Number(heading.tagName.slice(1)), (heading.textContent ?? "").trim()] as const);
}

/** Each heading that follows the one before it more than one level down. */
function jumps(container: HTMLElement): readonly string[] {
  const levels = outline(container);
  return levels.flatMap(([level, text], index) => (index > 0 && level > (levels[index - 1]?.[0] ?? 0) + 1 ? [`h${levels[index - 1]?.[0]} → h${level} «${text}»`] : []));
}

/** A category page: its frame is an async server component, resolved here by calling it, as the server would. */
async function framed(page: Promise<ReactElement>): Promise<ReactElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement> | ReactElement;
  return frame(element.props);
}

/** The visually hidden h2 that names a listing, and the cards' headings under it. */
function hiddenHeadings(container: HTMLElement): readonly string[] {
  return [...container.querySelectorAll("h2.ad-sr")].map((heading) => heading.textContent ?? "");
}

describe.each(LOCALES)("the listing pages in %s", (locale) => {
  it("the Collections index names its cards with a hidden h2 «Συλλογές» / “Collections”, then the cards' h3", async () => {
    const entries = await loadCollectionEntries(locale);
    const { container } = renderClient(<CollectionsView entries={entries} assist={assist} />, { locale });
    expect(jumps(container)).toEqual([]);
    expect(hiddenHeadings(container)).toContain(WORDS[locale].site.common.collections);
  });

  it("every category page keeps its headings in order", async () => {
    let cards = 0;
    for (const id of navCategoryIds()) {
      const { container } = renderClient(await framed(CategoryView({ id, locale })), { locale });
      expect(container.querySelector("h1"), id).not.toBeNull();
      cards += container.querySelectorAll(".ad-card__name").length;
      expect(jumps(container), id).toEqual([]);
      cleanup();
    }
    expect(cards).toBeGreaterThan(0);
  });

  it("the Showrooms index and each showroom's page name the showrooms' cards with a hidden h2 «Στοιχεία επικοινωνίας»", async () => {
    const showrooms = (await listShowrooms(locale)).items;
    expect(showrooms.length).toBeGreaterThan(0);
    const details = WORDS[locale].site.contactPage.details;
    const index = renderClient(<ShowroomsView showrooms={showrooms} assist={assist} />, { locale });
    expect(jumps(index.container)).toEqual([]);
    expect(hiddenHeadings(index.container)).toContain(details);
    cleanup();
    for (const room of showrooms) {
      const other = showrooms.find((candidate) => candidate.id !== room.id) ?? null;
      const { container } = renderClient(<ShowroomPageView room={room} other={other} showrooms={showrooms} />, { locale });
      expect(jumps(container), room.id).toEqual([]);
      expect(hiddenHeadings(container), room.id).toContain(details);
      cleanup();
    }
  });
});
