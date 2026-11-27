// @vitest-environment jsdom
// FilterBar's behaviour (components/ui/FilterBar), against the original design package's markup after the same action
// (tests/parity/props/filter-bar.ts: the original FilterBar preview's listing, mounted and initialised in a window of
// its own with the original's bundle.js), in both languages, and the keyboard table of the original's accessibility
// document: a facet's button carries aria-expanded and opens a popover of checkboxes; Escape closes it and returns
// focus; the count and the chips update a role="status" line; the filter sheet is a dialog that focus enters and
// leaves back to its opener. OR inside a facet, AND across facets; options that would leave nothing are disabled and
// stay visible; each chip removes one filter; the popover and the sheet are one filter state (FilterBar README). Where
// a control hides itself (a chip, clear all), focus goes to the result count rather than being lost: the original
// makes the count focusable after a chip only; the site does the same after clear all (withCountFocusTarget). A sheet
// whose «Φίλτρα» can no longer take focus when it closes hands it to the first facet. State is carried by hidden,
// aria-*, the options' disabled (the stylesheet styles .ad-check input:disabled) and the count's tabindex. No colour
// or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { savedList, toastStore } from "@/components/ui/behaviour";
import { FilterBar, type FilterBarProps, type FilterItem } from "@/components/ui/FilterBar";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  TestIntlProvider,
  templateWording,
  withCountFocusTarget,
  withoutUnconfirmedEmptyBody,
  withTickedBoxes,
  type Lang,
} from "../parity/component-parity.ts";
import { demoFacets, listingProps } from "@/components/ds-preview/demo/props/filter-bar";
import { click, mountedListing, sortBy, tick, type ListingOptions, type SystemAction } from "../parity/props/filter-bar.ts";
import { Boundary } from "./error-boundary.tsx";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** A facet's label in lang, and one of its options' labels, as the listing gives them. */
function facetOf(lang: Lang, facetId: string) {
  const facet = demoFacets(lang).find((candidate) => candidate.id === facetId);
  if (facet === undefined) throw new Error(`The demo listing has no facet ${facetId}`);
  return facet;
}

function optionLabel(lang: Lang, facetId: string, optionId: string): string {
  const option = facetOf(lang, facetId).options.find((candidate) => candidate.id === optionId);
  if (option === undefined) throw new Error(`The facet ${facetId} has no option ${optionId}`);
  return option.label;
}

/** Renders the demo listing's FilterBar in lang inside the page's .ad-page, and returns that element. */
function renderListing(lang: Lang, props: Partial<FilterBarProps> = {}): HTMLElement {
  const { container } = renderClient(
    <div className="ad-page">
      <FilterBar {...listingProps(lang, demoFacets(lang))} {...props} />
    </div>,
    { locale: lang },
  );
  const page = container.querySelector<HTMLElement>(".ad-page");
  if (page === null) throw new Error("The listing rendered no .ad-page");
  return page;
}

/** Expects the page to hold the original's listing after the same actions, read with a named edit when one is given. */
function expectSystem(
  page: Element,
  lang: Lang,
  actions: readonly SystemAction[],
  options: ListingOptions = {},
  edit = (html: string): string => html,
): void {
  const system = edit(withoutUnconfirmedEmptyBody(mountedListing(lang, options, actions), lang));
  expectComponentParity(system, page.innerHTML, templateWording(lang));
}

function required<T extends Element>(element: T | null, what: string): T {
  if (element === null) throw new Error(`The listing has no ${what}`);
  return element;
}

/** The facet's button in the bar. */
function facetButton(lang: Lang, facetId: string): HTMLElement {
  const facets = required(document.querySelector<HTMLElement>(".ad-filterbar__facets"), ".ad-filterbar__facets");
  return within(facets).getByRole("button", { name: facetOf(lang, facetId).label });
}

function popoverOf(button: HTMLElement): HTMLElement {
  return required(document.getElementById(button.getAttribute("aria-controls") ?? ""), "popover for its button");
}

/** The checkbox of an option, by its label, in a popover or the sheet. */
function optionBox(scope: Element, label: string): HTMLInputElement {
  const check = [...scope.querySelectorAll(".ad-check")].find((option) => option.querySelector(".ad-check__text")?.textContent === label);
  return required(check?.querySelector("input") ?? null, `option ${label}`);
}

/** «Εμφάνιση (n)» inside a popover or the sheet. */
function showButton(scope: HTMLElement, lang: Lang): HTMLElement {
  return within(scope).getByRole("button", { name: new RegExp(`^${MESSAGES[lang].ds.show} \\(\\d+\\)$`) });
}

/** Ticks options in a facet's popover as a visitor does: opens it, clicks each option, then «Εμφάνιση», which closes it. */
async function tickInPopover(user: UserEvent, lang: Lang, facetId: string, options: readonly string[]): Promise<void> {
  const button = facetButton(lang, facetId);
  await user.click(button);
  const popover = popoverOf(button);
  for (const option of options) await user.click(optionBox(popover, optionLabel(lang, facetId, option)));
  await user.click(showButton(popover, lang));
}

function resultCount(): HTMLElement {
  return required(document.querySelector<HTMLElement>(".ad-listhead .ad-resultcount"), "result count");
}

function sheetOf(): HTMLElement {
  return required(document.querySelector<HTMLElement>(".ad-drawer"), "sheet");
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
    toastStore.hide();
  });
  window.localStorage.clear();
});

describe.each(LANGS)("FilterBar's popovers in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("filter the listing as the original design package does when an option is ticked, and «Εμφάνιση» closes the popover", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "brand", ["kronos"]);
    expect(facetButton(lang, "brand")).toHaveAttribute("aria-expanded", "false");
    expect(facetButton(lang, "brand")).toHaveFocus();
    expectSystem(page, lang, [tick("brand", "kronos")]);
  });

  it("join a facet's options with OR and facets with AND, and disable, without hiding, an option that would leave nothing", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "brand", ["kronos"]);
    await tickInPopover(user, lang, "app", ["outdoor", "pool"]);
    expectSystem(page, lang, [tick("brand", "kronos"), tick("app", "outdoor"), tick("app", "pool")]);
    // 8.5 mm is SensiTerre's alone, a Florim collection.
    const thickness = optionBox(popoverOf(facetButton(lang, "thk")), optionLabel(lang, "thk", "8.5"));
    expect(thickness).toBeDisabled();
    expect(thickness.closest(".ad-check")).toHaveTextContent("0");
  });

  it("clear their own facet with «Επαναφορά» and keep the others", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "app", ["outdoor", "pool"]);
    await tickInPopover(user, lang, "brand", ["kronos"]);
    const button = facetButton(lang, "app");
    await user.click(button);
    await user.click(within(popoverOf(button)).getByRole("button", { name: ds.reset }));
    expect(button).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(button).toHaveFocus();
    expectSystem(page, lang, [tick("app", "outdoor"), tick("app", "pool"), tick("brand", "kronos"), click('[data-ad-clear-facet="app"]')]);
  });
});

describe.each(LANGS)("FilterBar's list head in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("removes one filter with each chip and sends focus to the result count, as the original design package makes it focusable", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "brand", ["kronos"]);
    await tickInPopover(user, lang, "app", ["outdoor"]);
    await user.click(screen.getByRole("button", { name: `${ds.removeFilter}: ${optionLabel(lang, "brand", "kronos")}` }));
    expect(resultCount()).toHaveFocus();
    expect(resultCount()).toHaveAttribute("role", "status");
    expectSystem(page, lang, [tick("brand", "kronos"), tick("app", "outdoor"), click('[data-ad-unset="brand:kronos"]')]);
  });

  it("clears every filter with «Καθαρισμός φίλτρων», which then hides, and sends focus to the result count", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "brand", ["kronos"]);
    await tickInPopover(user, lang, "group", ["slab"]);
    const listHead = required(page.querySelector<HTMLElement>(".ad-listhead"), "list head");
    await user.click(within(listHead).getByRole("button", { name: ds.clearAll }));
    expect(resultCount()).toHaveFocus();
    const actions = [tick("brand", "kronos"), tick("group", "slab"), click(".ad-listhead [data-ad-clear]")];
    expectSystem(page, lang, actions, {}, withCountFocusTarget);
  });

  it("sorts A–Z and back to the recommended order, as the original design package's select does", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    const sort = screen.getByRole("combobox", { name: ds.sort });
    await user.selectOptions(sort, "az");
    expectSystem(page, lang, [sortBy("az")]);
    await user.selectOptions(sort, "rec");
    expectSystem(page, lang, [sortBy("az"), sortBy("rec")]);
  });

  it("sorts the cards the filters hide too, and keeps them hidden", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    await tickInPopover(user, lang, "app", ["outdoor"]);
    await user.selectOptions(screen.getByRole("combobox", { name: ds.sort }), "az");
    expectSystem(page, lang, [tick("app", "outdoor"), sortBy("az")]);
  });
});

describe.each(LANGS)("FilterBar's preset selections in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("start a preview from the applied listing of the original design package's preview: Kronos and outdoors", () => {
    const page = renderListing(lang, { defaultSelection: { app: ["outdoor"], brand: ["kronos"] } });
    const ticks = [["brand", "kronos"], ["app", "outdoor"]] as const;
    expectSystem(page, lang, [tick("brand", "kronos"), tick("app", "outdoor")], {}, (html) => withTickedBoxes(html, ticks));
  });

  // Ticking never leaves nothing (an option that would is disabled), so the original's preview reaches its empty result
  // by ticking from its script: Florim, then 12 mm, which Florim's collections lack. A preview presets the same.
  it("show the empty state with its clear button and the visit link; clearing sends focus to the count", async () => {
    const user = userEvent.setup();
    const ticks = [["brand", "florim"], ["thk", "12"]] as const;
    const actions = [tick("brand", "florim"), tick("thk", "12")];
    const page = renderListing(lang, { defaultSelection: { brand: ["florim"], thk: ["12"] } });
    const empty = required(page.querySelector<HTMLElement>(".ad-empty"), "empty state");
    expect(empty).toBeVisible();
    expect(within(empty).getByRole("link", { name: ds.visit })).toHaveAttribute("href", "#");
    expectSystem(page, lang, actions, {}, (html) => withTickedBoxes(html, ticks));

    await user.click(within(empty).getByRole("button", { name: ds.clearAll }));
    expect(resultCount()).toHaveFocus();
    expect(empty).not.toBeVisible();
    const cleared = [...actions, click(".ad-empty [data-ad-clear]")];
    expectSystem(page, lang, cleared, {}, (html) => withTickedBoxes(withCountFocusTarget(html), ticks));
  });

  it("refuse an option that the listing does not offer", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      renderClient(
        <Boundary>
          <FilterBar {...listingProps(lang, demoFacets(lang))} defaultSelection={{ brand: ["[not a brand]"] }} />
        </Boundary>,
        { locale: lang },
      );
      expect(screen.getByRole("alert")).toHaveTextContent(/brand has no option \[not a brand\]/);
    } finally {
      silence.mockRestore();
    }
  });
});

describe.each(LANGS)("FilterBar's sheet in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("opens from «Φίλτρα» as a dialog, filters as the popovers do, and «Εμφάνιση» closes it and returns focus", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang);
    const opener = screen.getByRole("button", { name: ds.filters });
    await user.click(opener);
    const sheet = screen.getByRole("dialog", { name: ds.filters });
    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(sheet.contains(document.activeElement)).toBe(true);

    await user.click(optionBox(sheet, optionLabel(lang, "app", "floor")));
    expect(optionBox(popoverOf(facetButton(lang, "app")), optionLabel(lang, "app", "floor"))).toBeChecked();
    expect(within(sheet).getByRole("button", { name: new RegExp(`^${facetOf(lang, "app").label}`) })).toHaveTextContent(
      optionLabel(lang, "app", "floor"),
    );
    await user.click(showButton(sheet, lang));
    expect(sheetOf()).not.toBeVisible();
    expect(opener).toHaveFocus();
    expectSystem(page, lang, [tick("app", "floor", { place: "sheet" })]);
  });

  it("clears every filter with its own «Καθαρισμός φίλτρων», which stays in the sheet's foot and keeps focus", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang, { inlineSheet: true, sheetOpen: true });
    const sheet = sheetOf();
    await user.click(optionBox(sheet, optionLabel(lang, "app", "floor")));
    await user.click(optionBox(sheet, optionLabel(lang, "brand", "kronos")));
    const clear = within(required(sheet.querySelector<HTMLElement>(".ad-drawer__foot"), "sheet's foot")).getByRole("button", {
      name: ds.clearAll,
    });
    await user.click(clear);
    expect(clear).toBeVisible();
    expect(clear).toHaveFocus();
    const actions = [tick("app", "floor", { place: "sheet" }), tick("brand", "kronos", { place: "sheet" }), click(".ad-drawer__foot [data-ad-clear]")];
    expectSystem(page, lang, actions, { inlineSheet: true, sheetOpen: true });
  });

  it("closes on Escape and returns focus to «Φίλτρα»", async () => {
    const user = userEvent.setup();
    renderListing(lang);
    const opener = screen.getByRole("button", { name: ds.filters });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(sheetOf()).toHaveAttribute("hidden");
    expect(opener).toHaveFocus();
  });

  it("hands focus to the toolbar's first facet when «Φίλτρα» can no longer take it, as once the page has grown to 1024px", async () => {
    const user = userEvent.setup();
    renderListing(lang);
    const opener = screen.getByRole("button", { name: ds.filters });
    await user.click(opener);
    // jsdom lays nothing out, so a disabled «Φίλτρα», which it refuses focus too, stands in for one the page no
    // longer draws.
    opener.setAttribute("disabled", "");
    await user.keyboard("{Escape}");
    expect(sheetOf()).toHaveAttribute("hidden");
    const firstFacet = required(document.querySelector<HTMLElement>(".ad-filterbar__facets .ad-filterbtn"), "first facet");
    expect(firstFacet).toHaveFocus();
  });

  it("shows inline and open in a preview, as the original design package's phone frame does, with floors ticked there", async () => {
    const user = userEvent.setup();
    const page = renderListing(lang, { inlineSheet: true, sheetOpen: true });
    const sheet = sheetOf();
    expect(sheet).toHaveClass("ad-drawer--inline");
    await user.click(optionBox(sheet, optionLabel(lang, "app", "floor")));
    expectSystem(page, lang, [tick("app", "floor", { place: "sheet" })], { inlineSheet: true, sheetOpen: true });
  });
});

describe("FilterBar from the keyboard", () => {
  it("reaches a facet's button with Tab, opens it with Enter, ticks with Space and closes with Escape", async () => {
    const user = userEvent.setup();
    renderListing("el");
    await user.tab();
    expect(screen.getByRole("button", { name: MESSAGES.el.ds.filters })).toHaveFocus();
    await user.tab();
    const brand = facetButton("el", "brand");
    expect(brand).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(brand).toHaveAttribute("aria-expanded", "true");
    await user.tab();
    const kronos = optionBox(popoverOf(brand), optionLabel("el", "brand", "kronos"));
    expect(kronos).toHaveFocus();
    await user.keyboard(" ");
    expect(kronos).toBeChecked();
    expect(resultCount()).toHaveTextContent(`4 ${MESSAGES.el.ds.collections}`);
    await user.keyboard("{Escape}");
    expect(brand).toHaveAttribute("aria-expanded", "false");
    expect(brand).toHaveFocus();
  });
});

/** The state attributes of a filter: the hooks' (hidden, aria-*, tabindex, inert) and an option's disabled. */
function isFilterState(name: string): boolean {
  return isStateAttribute(name) || name === "disabled";
}

describe("what filtering changes", () => {
  it("is state only: hidden, aria-*, the options' disabled and the count's tabindex", async () => {
    const user = userEvent.setup();
    const page = renderListing("el");
    const watch = watchAttributes(page);
    await tickInPopover(user, "el", "brand", ["florim"]);
    await tickInPopover(user, "el", "thk", ["6"]);
    const chip = `${MESSAGES.el.ds.removeFilter}: ${optionLabel("el", "thk", "6")}`;
    await user.click(screen.getByRole("button", { name: chip }));
    await user.selectOptions(screen.getByRole("combobox", { name: MESSAGES.el.ds.sort }), "az");
    await user.click(screen.getByRole("button", { name: MESSAGES.el.ds.filters }));
    await user.keyboard("{Escape}");

    const changed = watch.changed();
    expect(changed.filter(isFilterState)).toEqual(["aria-expanded", "disabled", "hidden", "inert", "tabindex"]);
    expect(changed.filter((name) => !isFilterState(name))).toEqual([]);
    expect(page.querySelectorAll("input[name]")).toHaveLength(0);
  });
});

describe("FilterBar's cards", () => {
  it("are the items' own elements, hidden by the hidden attribute, so the grid keeps the original design package's markup", async () => {
    const user = userEvent.setup();
    renderListing("en");
    await tickInPopover(user, "en", "brand", ["florim"]);
    const cards = [...document.querySelectorAll(".ad-grid > .ad-card")];
    expect(cards).toHaveLength(5);
    expect(cards.filter((card) => !card.hasAttribute("hidden")).map((card) => card.querySelector(".ad-card__name")?.textContent)).toEqual([
      "SensiTerre",
    ]);
  });

  it("must render one element each: a card of two is refused with an error naming the counts", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const twin: FilterItem = {
        id: "twin",
        name: "[Test] twin",
        values: {},
        card: (
          <>
            <article className="ad-card" />
            <article className="ad-card" />
          </>
        ),
      };
      renderClient(
        <Boundary>
          <FilterBar {...listingProps("el", demoFacets("el"))} items={[twin]} />
        </Boundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent(/holds 2 elements, the listing 1 item/);
    } finally {
      silence.mockRestore();
    }
  });
});

describe("a page load", () => {
  it("hydrates the server's listing without a mismatch, then filters", async () => {
    const user = userEvent.setup();
    const page = (
      <TestIntlProvider locale="el">
        <div className="ad-page">
          <FilterBar {...listingProps("el", demoFacets("el"))} />
        </div>
      </TestIntlProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, page, { onRecoverableError: recoverable });
      });
      expect(recoverable).not.toHaveBeenCalled();
      await tickInPopover(user, "el", "brand", ["florim"]);
      expect(resultCount()).toHaveTextContent(`1 ${MESSAGES.el.ds.collection1}`);
    } finally {
      act(() => root?.unmount());
      container.remove();
    }
  });
});
