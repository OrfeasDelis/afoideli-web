// @vitest-environment jsdom
// Μπαταρίες (round 11, task 2): the collections row holds the collections that have a page (Octo X, Fantini Nostromo); a
// companion series (Helm) has none, so it has no card and no link to the shared page, and the count follows the cards. Its
// products stay in the listing below.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { TapsListing } from "@/components/prototype/TapsListing";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("TapsListing", () => {
  it("has one card in the collections row for each collection that has a page, and the count says so", async () => {
    const { container } = renderClient(await TapsListing());

    const row = container.querySelector('section[aria-labelledby="taps-collections"]');

    expect(row?.querySelectorAll("article")).toHaveLength(2);
    expect(row).toHaveTextContent("2 συλλογές");
    // Round 18: the row is read from the taps records; Octo X still leads it, as the listing asks.
    expect([...(row?.querySelectorAll(".ad-card__name a") ?? [])].map((link) => link.getAttribute("href"))).toEqual(["/collections/zucchetti-octo-x", "/collections/fantini-nostromo"]);
    expect(row).not.toHaveTextContent("Helm");
    expect(row).not.toHaveTextContent("Sablier");
  });

  it("links to no shared page and no \"#\" anywhere in the listing", async () => {
    const { container } = renderClient(await TapsListing());

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});
