// @vitest-environment jsdom
// The search combobox (components/ui/Search), as the original design package's Search README and its accessibility
// document's keyboard table describe it: ↑ ↓ move through results, Enter opens, Escape clears, the result count is
// announced politely. Typing, the arrow keys and Escape are compared with the original's own search after the same
// input (bundle.js bindSearch, on the same data: the original's index on the groups the site has,
// tests/components/search/system-search.ts), with the site's differences made by named helpers
// (tests/parity/site-markup.ts). Two defects of bindSearch are fixed and tested as such: ↑ with no active option goes
// to the last option (the original's arithmetic lands on the one before it), and typing again clears
// aria-activedescendant (the original leaves it naming an option of the old results). In the drawer the first Escape
// clears the query and the second closes the drawer, focus going back to its opener; a result followed closes the
// drawer, which the layout keeps across client-side navigation. No colour or font literal appears here: npm run
// verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SearchDrawer, SearchPanel, type SearchEntry } from "@/components/ui/Search";
import { useDrawerOpener } from "@/components/ui/Drawer";
import {
  markupWithFieldValues,
  mountSystemSearch,
  siteSearchIndex,
  type SystemSearchPage,
} from "../components/search/system-search.ts";
import { expectComponentParity, LANGS, MESSAGES, siteSearchMarkup, templateWording, type Lang } from "../parity/component-parity.ts";
import { ADVISER_HREF } from "@/components/ds-preview/demo/props/search";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** Queries in each language: accents left out, a brand that finds twelve, two words, a type, and nothing to find. */
const QUERIES: Readonly<Record<Lang, readonly string[]>> = {
  el: ["πετρα", "kronos", "florim", "pierre vive", "νιπτηρας", "Calacatta"],
  en: ["stone", "kronos", "washbasin", "Calacatta"],
};

/** The announced count of one result and of twelve, as a reader says them: the singular, then the plural. */
const SEARCH_COUNTS: Readonly<Record<Lang, { readonly one: string; readonly twelve: string }>> = {
  el: { one: "1 αποτέλεσμα", twelve: "12 αποτελέσματα" },
  en: { one: "1 result", twelve: "12 results" },
};

/** Two test entries whose pages are fragments of this page, so that following one changes only the address's hash. */
const TEST_INDEX: readonly SearchEntry[] = [
  { kind: "collection", name: "[Test copy] Alpha", meta: "[Test copy] line", href: "#alpha", image: null, extra: "" },
  { kind: "product", name: "[Test copy] Beta", meta: "[Test copy] line", href: "#beta", image: null, extra: "" },
];

const openPages: SystemSearchPage[] = [];

/** The original's search panel in lang, closed after the test. */
function systemPanel(lang: Lang): SystemSearchPage {
  const page = mountSystemSearch(lang, (render) => render("searchPanel", { lang }));
  openPages.push(page);
  return page;
}

afterEach(() => {
  cleanup();
  openPages.splice(0).forEach((page) => page.close());
  window.history.replaceState(null, "", window.location.pathname);
});

function field(): HTMLInputElement {
  const element = screen.getByRole("combobox");
  if (!(element instanceof HTMLInputElement)) throw new Error("the combobox is not the search field");
  return element;
}

/** The React panel as markup, the field's value written as the original's side writes it. */
function portPanel(): string {
  const panel = document.querySelector(".ad-search");
  if (panel === null) throw new Error("no search panel on the page");
  return markupWithFieldValues(panel);
}

function renderPanel(lang: Lang, index: readonly SearchEntry[] = siteSearchIndex(lang)): void {
  renderClient(<SearchPanel index={index} adviserHref={ADVISER_HREF} />, { locale: lang });
}

/** A control that opens the search drawer with this id, as the header's search button does. */
function SearchOpener({ id }: { readonly id: string }): ReactElement {
  const opener = useDrawerOpener(id);
  return (
    <button type="button" onClick={opener.onClick}>
      [Test copy] open search
    </button>
  );
}

function renderDrawer(lang: Lang, index: readonly SearchEntry[] = siteSearchIndex(lang)): void {
  renderClient(
    <>
      <SearchOpener id="search" />
      <SearchDrawer id="search" index={index} adviserHref={ADVISER_HREF} />
    </>,
    { locale: lang },
  );
}

function openerButton(): HTMLElement {
  return screen.getByRole("button", { name: "[Test copy] open search" });
}

function drawer(): HTMLElement {
  return screen.getByRole("dialog", { hidden: true });
}

describe.each(LANGS)("typing in the search field in %s", (lang) => {
  it.each(QUERIES[lang])("shows what the original design package's search shows for «%s»", async (query) => {
    renderPanel(lang);
    await userEvent.type(field(), query);
    const system = systemPanel(lang);
    system.type(query);
    expectComponentParity(siteSearchMarkup(system.panel(), lang, { hint: false }), portPanel(), templateWording(lang));
  });

  it("announces the count politely in a region that is there before the first result", async () => {
    const { tpl } = MESSAGES[lang];
    const t = createTranslator({ locale: lang, messages: MESSAGES[lang], namespace: "tpl.searchPanel" });
    renderPanel(lang);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toBeEmptyDOMElement();
    await userEvent.type(field(), "kronos");
    expect(status.textContent).toBe(t("statusCount", { count: 12 }));
    expect(status.textContent).toBe(SEARCH_COUNTS[lang].twelve);
    await userEvent.clear(field());
    await userEvent.type(field(), "Calacatta");
    expect(status).toHaveTextContent(tpl.searchPanel.statusNone);
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("announces one result in the singular, where the original design package writes the plural for every number", async () => {
    renderPanel(lang, TEST_INDEX);
    await userEvent.type(field(), "alpha");
    expect(screen.getByRole("status").textContent).toBe(SEARCH_COUNTS[lang].one);
  });

  it("underlines the matched part of a name, found without its accents and in capitals", async () => {
    renderPanel(lang);
    await userEvent.type(field(), "FLORIM");
    const marks = [...document.querySelectorAll(".ad-search__name mark")].map((mark) => mark.textContent);
    expect(marks).toEqual(["Florim"]);
  });
});

describe.each(LANGS)("moving through the results in %s", (lang) => {
  const KEYS = ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp"] as const;

  it("moves the active option with ↓ and ↑ as the original design package's keys do, changing only aria-activedescendant and aria-selected", async () => {
    const user = userEvent.setup();
    renderPanel(lang);
    await user.type(field(), "kronos");
    const system = systemPanel(lang);
    system.type("kronos");
    const watch = watchAttributes(field());
    const options = watchAttributes(screen.getByRole("listbox"));
    for (const key of KEYS) {
      await user.keyboard(`{${key}}`);
      system.key(key);
      expectComponentParity(siteSearchMarkup(system.panel(), lang, { hint: false }), portPanel(), templateWording(lang));
    }
    expect(watch.changed()).toEqual(["aria-activedescendant"]);
    expect(options.changed()).toEqual(["aria-selected"]);
    expect([...watch.changed(), ...options.changed()].every(isStateAttribute)).toBe(true);
  });

  it("names the active option in aria-activedescendant, and wraps at both ends", async () => {
    const user = userEvent.setup();
    renderPanel(lang);
    await user.type(field(), "kronos");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(12);
    await user.keyboard("{ArrowDown}");
    expect(field()).toHaveAttribute("aria-activedescendant", options[0]?.id);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveAttribute("aria-activedescendant", options[11]?.id);
    await user.keyboard("{ArrowDown}");
    expect(field()).toHaveAttribute("aria-activedescendant", options[0]?.id);
  });

  it("goes to the last option on ↑ when none is active, where the original design package goes to the one before it", async () => {
    const user = userEvent.setup();
    renderPanel(lang);
    await user.type(field(), "kronos");
    await user.keyboard("{ArrowUp}");
    const options = screen.getAllByRole("option");
    expect(options.at(-1)).toHaveAttribute("aria-selected", "true");
    const system = systemPanel(lang);
    system.type("kronos");
    system.key("ArrowUp");
    const systemSelected = new DOMParser().parseFromString(system.panel(), "text/html").querySelectorAll('[aria-selected="true"]');
    expect(systemSelected[0]?.id.endsWith("-opt-10")).toBe(true);
  });

  it("starts over when the query changes: no option is active and aria-activedescendant goes", async () => {
    const user = userEvent.setup();
    renderPanel(lang);
    await user.type(field(), "kronos");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.type(field(), " pierre");
    expect(field()).not.toHaveAttribute("aria-activedescendant");
    expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
  });
});

describe("Enter", () => {
  it("opens the active option, and does nothing while no option is active", async () => {
    const user = userEvent.setup();
    renderPanel("el", TEST_INDEX);
    await user.type(field(), "test");
    await user.keyboard("{Enter}");
    expect(window.location.hash).toBe("");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(window.location.hash).toBe("#beta");
  });
});

describe.each(LANGS)("Escape and the clear button in %s", (lang) => {
  it("clears the query with the first Escape, as the original design package does, and closes the drawer with the second", async () => {
    const user = userEvent.setup();
    renderDrawer(lang);
    await user.click(openerButton());
    expect(drawer()).not.toHaveAttribute("hidden");
    expect(field()).toHaveFocus();
    await user.type(field(), "kronos");
    await user.keyboard("{Escape}");
    const system = systemPanel(lang);
    system.type("kronos");
    system.key("Escape");
    expectComponentParity(siteSearchMarkup(system.panel(), lang, { hint: true }), portPanel(), templateWording(lang));
    expect(drawer()).not.toHaveAttribute("hidden");
    expect(field()).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(drawer()).toHaveAttribute("hidden");
    expect(openerButton()).toHaveFocus();
  });

  it("clears the query with the clear button and gives the field focus, as the original design package's button does", async () => {
    const user = userEvent.setup();
    renderPanel(lang);
    await user.type(field(), "kronos");
    await user.click(screen.getByRole("button", { name: MESSAGES[lang].tpl.searchPanel.clear }));
    const system = systemPanel(lang);
    system.type("kronos");
    system.clear();
    expectComponentParity(siteSearchMarkup(system.panel(), lang, { hint: true }), portPanel(), templateWording(lang));
    expect(field()).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("the search drawer", () => {
  it("opens with focus in the field and keeps its query when it closes and opens again", async () => {
    const user = userEvent.setup();
    renderDrawer("el");
    await user.click(openerButton());
    await user.type(field(), "kronos");
    fireEvent.click(drawer().querySelector(".ad-drawer__scrim") ?? drawer());
    expect(drawer()).toHaveAttribute("hidden");
    await user.click(openerButton());
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("kronos");
    expect(screen.getAllByRole("option")).toHaveLength(12);
  });

  it("closes when a result is followed, and focus goes back to its opener", async () => {
    const user = userEvent.setup();
    renderDrawer("el", TEST_INDEX);
    await user.click(openerButton());
    await user.type(field(), "test");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(window.location.hash).toBe("#alpha");
    expect(drawer()).toHaveAttribute("hidden");
    expect(openerButton()).toHaveFocus();
  });
});
