// @vitest-environment jsdom
// The grouped listing (GroupedGrids, a prototype extension of FilterBar): the cards sit in titled sections, each with its
// own count; the one filter state hides the cards the filters leave out, updates each section's count and hides a section
// with nothing left, heading included; without groups the listing is the system's single grid.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { FilterBar, type FilterFacet, type FilterItem } from "@/components/ds/FilterBar";
import { renderClient } from "./render-client.tsx";

const FACETS: readonly FilterFacet[] = [
  {
    id: "finish",
    label: "Φινίρισμα",
    options: [
      { id: "steel", label: "Ατσάλι" },
      { id: "gold", label: "Χρυσό" },
    ],
  },
];
const COUNT = { one: "προϊόν", other: "προϊόντα" } as const;

function card(name: string): ReactElement {
  return <article aria-label={name}>{name}</article>;
}

function item(id: string, finish: string, group?: { id: string; title: string }): FilterItem {
  return { id, name: id, values: { finish: [finish] }, card: card(id), ...(group === undefined ? {} : { group }) };
}

const BASIN = { id: "group-basin", title: "Νιπτήρας" };
const BIDET = { id: "group-bidet", title: "Μπιντέ" };
const BATH = { id: "group-bath", title: "Μπάνιο" };

function renderListing(items: readonly FilterItem[], groupNav = false): HTMLElement {
  const { container } = renderClient(
    <div className="ad-page">
      <FilterBar facets={FACETS} items={items} grid="models" countUnit={COUNT} emptyTitle="Κανένα προϊόν" groupNav={groupNav} />
    </div>,
  );
  const page = container.querySelector<HTMLElement>(".ad-page");
  if (page === null) throw new Error("The listing rendered no .ad-page");
  return page;
}

async function tickFinish(label: RegExp): Promise<void> {
  const user = userEvent.setup();
  await user.click(screen.getAllByRole("button", { name: /Φινίρισμα/ })[0] as HTMLElement);
  await user.click(screen.getByRole("checkbox", { name: label }));
}

afterEach(cleanup);

describe("a grouped FilterBar", () => {
  const grouped = [item("A1", "steel", BASIN), item("A2", "gold", BASIN), item("B1", "steel", BIDET)];

  it("places the cards in a titled section each, with the section's count", () => {
    const page = renderListing(grouped);
    const basin = within(page).getByRole("region", { name: "Νιπτήρας" });
    const bidet = within(page).getByRole("region", { name: "Μπιντέ" });
    expect(within(basin).getAllByRole("article")).toHaveLength(2);
    expect(within(bidet).getAllByRole("article")).toHaveLength(1);
    expect(basin.querySelector(".ad-resultcount")).toHaveTextContent("2 προϊόντα");
    expect(bidet.querySelector(".ad-resultcount")).toHaveTextContent("1 προϊόν");
  });

  it("hides the cards a filter leaves out and a section with none left, heading included", async () => {
    const page = renderListing(grouped);
    await tickFinish(/Χρυσό/);
    const basin = within(page).getByRole("region", { name: "Νιπτήρας" });
    expect(basin.querySelector(".ad-resultcount")).toHaveTextContent("1 προϊόν");
    expect(within(basin).getByRole("article", { name: "A2" })).toBeVisible();
    expect(page.querySelector("#group-bidet")).toHaveAttribute("hidden");
    expect(page.querySelector('[aria-label="A1"]')).toHaveAttribute("hidden");
  });

  it("links its page index to the groups that have cards showing, and brings a group back when the filters are cleared", async () => {
    const page = renderListing([...grouped, item("C1", "gold", BATH)], true);
    const nav = within(page).getByRole("navigation", { name: /σελίδα/ });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Νιπτήρας", "Μπιντέ", "Μπάνιο"]);
    await tickFinish(/Χρυσό/);
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Νιπτήρας", "Μπάνιο"]);
    await userEvent.setup().click(within(page).getAllByRole("button", { name: /Καθαρισμός φίλτρων/ })[0] as HTMLElement);
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Νιπτήρας", "Μπιντέ", "Μπάνιο"]);
  });

  it("has no page index unless it is asked for", () => {
    const page = renderListing(grouped);
    expect(within(page).queryByRole("navigation", { name: /σελίδα/ })).toBeNull();
  });

  it("keeps the groups in the order they first appear", () => {
    const page = renderListing([item("B1", "steel", BIDET), item("A1", "steel", BASIN)]);
    expect([...page.querySelectorAll(".site-group h3")].map((heading) => heading.textContent)).toEqual(["Μπιντέ", "Νιπτήρας"]);
  });
});

describe("an ungrouped FilterBar", () => {
  it("is the system's single grid, with no sections", () => {
    const page = renderListing([item("A1", "steel"), item("A2", "gold")]);
    expect(page.querySelectorAll(".site-group")).toHaveLength(0);
    expect(page.querySelectorAll(".ad-grid")).toHaveLength(1);
  });
});
