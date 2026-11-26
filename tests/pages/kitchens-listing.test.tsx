// @vitest-environment jsdom
// Κουζίνες: the kitchens category lists its records, one card per programme (Poetica), and nothing of the demo
// dataset's retired Kover Kitchen Outdoor; nothing on the page leads to the retired kitchen page. The page is the one
// every category without a view of its own has (CategoryView, RecordsCategoryView in
// components/pages/CategoryViews.tsx).
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CategoryView } from "@/components/pages/CategoryViews";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** A category page: its frame is an async server component, rendered here by calling it, as record-reach.test.tsx does. */
async function renderPage(page: Promise<ReactElement>, locale: "el" | "en"): Promise<ReturnType<typeof renderClient>> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale });
}

describe("the kitchens category", () => {
  it.each(["el", "en"] as const)("lists Poetica alone, at its page, and nothing of Kover (%s)", async (locale) => {
    const { container } = await renderPage(CategoryView({ id: "kitchens", locale }), locale);
    const prefix = locale === "el" ? "" : "/en";
    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");
    expect(container.querySelectorAll(".ad-grid--collections article")).toHaveLength(1);
    expect(hrefs).toContain(`${prefix}/collections/scavolini-poetica`);
    expect(hrefs.filter((href) => href.includes("kover"))).toEqual([]);
    expect(container).not.toHaveTextContent(/Kover/u);
  });
});
