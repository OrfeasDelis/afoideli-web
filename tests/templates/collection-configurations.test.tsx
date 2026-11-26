// @vitest-environment jsdom
// components/templates/collection/ConfigurationsSection.tsx: a sheet's configurations (Antonio Lupi Street), for a
// collection the maker prints without products: a table at every width, scrolling inside a labelled region with its
// first column the rows' headers, an empty cell empty, the view's note shown while the table is not complete, and the
// request named for the collection, since a row has no address of its own for the enquiry to attach. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigurationsSection } from "@/components/templates/collection/ConfigurationsSection";
import type { ConfigurationTableView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { CONFIGURATIONS, PAGE } from "./record-tables-fixtures";

const render = (table: ConfigurationTableView, locale: Lang = "el") => renderClient(<ConfigurationsSection view={PAGE} table={table} />, { locale });

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the configuration table", () => {
  it("stays a table in a labelled, focusable region, its first column the row's header, every cell as printed and an empty one empty", () => {
    const { container } = render(CONFIGURATIONS);
    const section = container.querySelector("#configurations") as HTMLElement;
    expect(section.querySelector("h2")).toHaveTextContent("Διαμορφώσεις");
    expect(section).toHaveTextContent("2 διαμορφώσεις");
    const region = within(section).getByRole("region", { name: "Διαμορφώσεις" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("ad-tablewrap");
    expect([...region.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Κωδικοί", "Έκδοση", "Υπερχείλιση"]);
    const rows = [...region.querySelectorAll("tbody tr")];
    expect(rows.map((row) => row.querySelector("th[scope='row']")?.textContent)).toEqual(["TEST240 prof. 40 + TEST4045", "TEST241 prof. 47"]);
    expect([...(rows[1]?.querySelectorAll("td") ?? [])].map((td) => td.textContent)).toEqual(["", "SI"]);
    expect(section).toHaveTextContent("Πηγή: Τεχνικό φύλλο δοκιμής");
  });

  it("shows the view's note while the table is not complete, the original design package's words when it gives none, and nothing once complete", () => {
    const first = render(CONFIGURATIONS);
    expect(first.container.querySelector("#configurations .ad-notice")).toHaveTextContent("οι σελίδες 4 έως 6 δεν έχουν διαβαστεί");
    cleanup();
    const silent = render({ ...CONFIGURATIONS, note: null });
    expect(silent.container.querySelector("#configurations .ad-notice")).toHaveTextContent("Ο πίνακας δεν είναι πλήρης.");
    cleanup();
    const complete = render({ ...CONFIGURATIONS, complete: true, note: null });
    expect(complete.container.querySelector("#configurations .ad-notice")).toBeNull();
  });

  it("leads to the page's request for the collection", () => {
    const { container } = render(CONFIGURATIONS);
    const ask = within(container.querySelector("#configurations") as HTMLElement).getByRole("link", { name: /Ρωτήστε για το Σειρά χωρίς προϊόντα/u });
    expect(ask).toHaveAttribute("href", "#enquiry");
  });
});

describe("in English", () => {
  it("names the section and the original design package's note in English", () => {
    const { container } = render({ ...CONFIGURATIONS, note: null }, "en");
    expect(container.querySelector("#configurations h2")).toHaveTextContent("Configurations");
    expect(container.querySelector("#configurations .ad-notice")).toHaveTextContent("The table is not complete.");
  });
});
