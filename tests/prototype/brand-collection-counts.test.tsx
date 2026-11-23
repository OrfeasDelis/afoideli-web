// @vitest-environment jsdom
// A brand page's collection cards state the short counts the Collections index states for the same collection (round 17,
// wave 9; the owner's «The same short counts as on the Collections page»): how many products it holds and how many
// options, from one function, listingFacts (record-collection-card.ts), which the listings' cards read too. Before, a
// brand page's card printed its record's key facts (Mutina's DIN: about twenty lines of special pieces). Read from the
// records: every brand page the stage serves, every collection card on it, in both languages; nothing is named.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import type { CollectionCardProps } from "@/components/ds/CollectionCard";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { allCollections, cardWords } from "@/components/prototype/catalogue-records";
import { loadCollectionEntries } from "@/components/prototype/CollectionsView";
import { collectionPageHref } from "@/components/prototype/nav";
import { listingFacts, recordCollectionCard } from "@/components/prototype/record-collection-card";
import { listSlugs } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** Each collection card of a brand page: its page's address and its facts line, in the order the page shows them. */
async function brandCards(slug: string, locale: "el" | "en"): Promise<readonly { readonly href: string; readonly facts: readonly string[] }[]> {
  const page = await BrandRecordView({ id: slug, locale });
  if (page === null) throw new Error(`no page for ${slug}`);
  const { container } = renderClient(page, { locale });
  return [...container.querySelectorAll('section[aria-labelledby="brand-collections"] .ad-card--collection')].map((card) => ({
    href: card.querySelector(".ad-card__name a")?.getAttribute("href") ?? "",
    facts: [...card.querySelectorAll(".ad-facts li")].map((fact) => fact.textContent ?? ""),
  }));
}

describe("a brand page's collection cards (the owner's «The same short counts as on the Collections page»)", () => {
  it("state the counts the Collections index states for each collection, in both languages", async () => {
    let compared = 0;
    for (const locale of ["el", "en"] as const) {
      const index = new Map((await loadCollectionEntries(locale)).map((entry) => {
        const props = (entry.card as ReactElement<CollectionCardProps>).props;
        return [props.href, props.facts] as const;
      }));
      for (const slug of await listSlugs("brand")) {
        for (const card of await brandCards(slug, locale)) {
          expect(index.has(card.href), `${locale} ${card.href} is on the Collections index`).toBe(true);
          expect(card.facts, `${locale} ${slug} ${card.href}`).toEqual(index.get(card.href));
          compared += 1;
        }
        cleanup();
      }
    }
    expect(compared, "the brand pages hold collection cards").toBeGreaterThan(0);
  }, 60_000);

  it("are given their line by the function the listings' cards read", async () => {
    for (const locale of ["el", "en"] as const) {
      const words = cardWords(locale);
      for (const { view } of await allCollections(locale)) {
        const card = recordCollectionCard(view, collectionPageHref(view.slug, locale), words) as ReactElement<CollectionCardProps>;
        expect(card.props.facts, `${locale} ${view.slug}`).toEqual(listingFacts(view, words));
      }
    }
  });
});
