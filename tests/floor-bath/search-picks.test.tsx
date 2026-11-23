// @vitest-environment jsdom
// Round 13, task 1: the search field with its picks (components/floor-bath/SearchPicks). It matches as the whole site matches
// (Greek folding, every token of the query), offers nothing for one character, announces the number of picks politely, and is a
// combobox: arrows move the active option, Enter opens the active option, Escape clears and then calls onEscape. Wave 9 (the
// owner's answer of 2026-11-23, «Open the results page»): Enter with no option chosen opens the results page with the query.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchPicks, enterHref, findPicks, nextActive, pickLine, pickOptions, resultsAddress } from "@/components/floor-bath/SearchPicks";
import { searchDocument } from "@/lib/search/document";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import { prepareSearch } from "@/lib/search/match";
import { renderClient } from "../behaviour/render-client.tsx";
import { INDEX, stubSearchDocument } from "./fixtures.ts";

const HREF = "/search/index/search-picks-test";

let fetched: ReturnType<typeof stubSearchDocument>;
beforeEach(() => {
  fetched = stubSearchDocument(HREF);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const LABEL = "Αναζήτηση προϊόντων, συλλογών και brands";

const RESULTS = "/search";

function Field({ onOpen, onEscape, indexHref = HREF }: { readonly onOpen: (href: string) => void; readonly onEscape?: () => void; readonly indexHref?: string }): ReactElement {
  const [value, setValue] = useState("");
  return <SearchPicks id="field" value={value} onChange={setValue} onOpen={onOpen} onEscape={onEscape} addresses={{ index: indexHref, results: RESULTS }} label={LABEL} placeholder="Προϊόν" />;
}

/** Twelve products that a query of «νιπ» finds, more than the picks show. */
const MANY = Array.from({ length: 12 }, (_, index) => ({ kind: "product" as const, name: `N-${index}`, meta: "Νιπτήρας", href: `/products/n-${index}`, extra: "" }));

/** A brand whose line is its summary, as the records' brands give it, with a collection and a product of it. */
const SUMMARISED = [
  { kind: "brand" as const, name: "Άλφα", meta: "Νιπτήρες, μπαταρίες και αξεσουάρ μπάνιου της Άλφα S.p.A., Ιταλία.", href: "/brands/alfa", extra: "" },
  { kind: "collection" as const, name: "Πρώτη", meta: "Άλφα", href: "/collections/proti", extra: "" },
  { kind: "product" as const, name: "Π-1", meta: "Άλφα · Νιπτήρας", href: "/products/p-1", extra: "" },
];

const field = (): HTMLElement => screen.getByRole("combobox", { name: LABEL });

describe("matching", () => {
  const prepared = prepareSearch(searchDocument(INDEX, []));

  it("builds the results page's address with the query, and the options: the picks, then every match when there are more", () => {
    expect(resultsAddress("/en/search", " Λευκό & μαύρο ")).toBe("/en/search?q=%CE%9B%CE%B5%CF%85%CE%BA%CF%8C%20%26%20%CE%BC%CE%B1%CF%8D%CF%81%CE%BF");
    const entries = MANY.slice(0, 8);
    expect(pickOptions({ status: "ready", answer: { total: 8, entries } }, "νιπ", RESULTS).map((option) => option.kind)).toEqual(Array(8).fill("pick"));
    expect(pickOptions({ status: "ready", answer: { total: 12, entries } }, "νιπ", RESULTS).at(-1)).toEqual({ kind: "all", href: "/search?q=%CE%BD%CE%B9%CF%80", total: 12 });
    expect(pickOptions({ status: "failed", answer: null }, "νιπ", RESULTS)).toEqual([{ kind: "all", href: "/search?q=%CE%BD%CE%B9%CF%80", total: null }]);
    expect(pickOptions({ status: "loading", answer: null }, "νιπ", RESULTS)).toEqual([]);
    expect(pickOptions({ status: "failed", answer: null }, "ν", RESULTS)).toEqual([]);
  });

  it("offers nothing for a query of one character and nothing for none", () => {
    expect(findPicks(prepared, "f")).toEqual({ total: 0, entries: [] });
    expect(findPicks(prepared, "  ")).toEqual({ total: 0, entries: [] });
  });

  it("finds by name, by line and by extra words, in the index's order, with Greek accents and final sigma folded", () => {
    expect(findPicks(prepared, "fl").entries.map((entry) => entry.name)).toEqual(["Pierre Vive", "Flow"]);
    expect(findPicks(prepared, "ΠΕΤΡΑ").entries.map((entry) => entry.name)).toEqual(["Pierre Vive"]);
    expect(findPicks(prepared, "νιπτηρας").entries.map((entry) => entry.name)).toEqual(["Flow"]);
  });

  it("moves the active option down to the last pick and up to none, and stays at none without picks", () => {
    expect(nextActive(-1, "ArrowDown", 2)).toBe(0);
    expect(nextActive(1, "ArrowDown", 2)).toBe(1);
    expect(nextActive(0, "ArrowUp", 2)).toBe(-1);
    expect(nextActive(-1, "ArrowUp", 2)).toBe(-1);
    expect(nextActive(-1, "ArrowDown", 0)).toBe(-1);
  });

  it("leads Enter to the option the arrows chose, else to the results page with the query, and nowhere for a query too short to match (wave 9)", () => {
    const options = pickOptions({ status: "ready", answer: { total: 12, entries: MANY.slice(0, 8) } }, "νιπ", "/en/search");
    expect(enterHref(options, 1, "νιπ", "/en/search")).toBe(MANY[1]?.href);
    expect(enterHref(options, 8, "νιπ", "/en/search")).toBe("/en/search?q=%CE%BD%CE%B9%CF%80");
    expect(enterHref(options, -1, " νιπ ", "/en/search")).toBe("/en/search?q=%CE%BD%CE%B9%CF%80");
    expect(enterHref([], -1, "zzzz", "/search")).toBe("/search?q=zzzz");
    expect(enterHref([], -1, "z", "/search")).toBeNull();
    expect(enterHref([], -1, "   ", "/search")).toBeNull();
    expect(enterHref(options, 9, "νιπ", "/search")).toBe("/search?q=%CE%BD%CE%B9%CF%80");
  });
});

describe("the list's loading (wave 8, RD-02)", () => {
  it("asks for nothing until the field is used", () => {
    renderClient(<Field onOpen={vi.fn()} indexHref="/search/index/unused" />);
    expect(fetched).not.toHaveBeenCalled();
  });

  it("loads the list from its address when the field is first focused, once for the visit", async () => {
    const user = userEvent.setup();
    const href = "/search/index/loaded-once";
    const fetch = stubSearchDocument(href);
    renderClient(<Field onOpen={vi.fn()} indexHref={href} />);
    await user.click(field());
    await user.type(field(), "fl");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    cleanup();
    renderClient(<Field onOpen={vi.fn()} indexHref={href} />);
    await user.type(field(), "fl");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(href, expect.anything());
  });

  it("offers no picks and announces no count while the list cannot be loaded", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} indexHref="/search/index/missing" />);
    await user.type(field(), "fl");
    expect(screen.queryByRole("option", { name: /Flow/ })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});

describe("the field", () => {
  it("is a labelled combobox that lists no picks for a short query and announces nothing", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} />);
    expect(field()).toHaveAttribute("aria-expanded", "false");
    await user.type(field(), "f");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("lists the picks with their kind and line, and announces their number politely", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} />);
    await user.type(field(), "fl");
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["Pierre ViveΣυλλογή · Florim · Πλακάκια", "FlowΠροϊόν · Νιπτήρας"]);
    expect(field()).toHaveAttribute("aria-expanded", "true");
    expect(field()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    expect(screen.getByRole("status")).toHaveTextContent("2 αποτελέσματα");
  });

  it("shows a brand's line as the interface's word for a brand alone, not the brand's summary, in each language (wave 9)", async () => {
    const user = userEvent.setup();
    for (const [locale, messages] of [["el", el], ["en", en]] as const) {
      const href = `/search/index/brand-line-${locale}`;
      stubSearchDocument(href, SUMMARISED);
      renderClient(<Field onOpen={vi.fn()} indexHref={href} />, { locale });
      await user.type(field(), "αλφα");
      const options = await screen.findAllByRole("option");
      expect(options.map((option) => option.querySelector("small")?.textContent)).toEqual([
        messages.site.shell.kindBrand,
        `${messages.site.shell.kindCollection} · Άλφα`,
        `${messages.site.shell.kindProduct} · Άλφα · Νιπτήρας`,
      ]);
      cleanup();
    }
  });

  it("writes each kind's line: a brand's word alone; a collection's and a product's kind before their own line, which a line that only repeats the kind leaves out", () => {
    const [brand, collection, product] = SUMMARISED;
    expect([brand, collection, product].map((entry) => (entry === undefined ? "" : pickLine("Κ", entry)))).toEqual(["Κ", "Κ · Άλφα", "Κ · Άλφα · Νιπτήρας"]);
    expect(pickLine("Κ", { kind: "collection", meta: "" })).toBe("Κ");
    expect(pickLine("Κ", { kind: "product", meta: "Κ" })).toBe("Κ");
  });

  it("says when nothing is found, on screen as well as to assistive technology (BR-02)", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} />);
    await user.type(field(), "zzzz");
    expect(screen.queryByRole("listbox")).toBeNull();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Δεν βρέθηκαν αποτελέσματα");
    expect(status).not.toHaveClass("sr-only");
    expect(status).toHaveClass("header-picks", "fb-search-none");
    await user.clear(field());
    await user.type(field(), "fl");
    expect(screen.getByRole("status")).toHaveClass("sr-only");
  });

  it("shows the first eight picks, announces the true count and offers every match on the results page (BR-02)", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    stubSearchDocument("/search/index/many", MANY);
    renderClient(<Field onOpen={onOpen} indexHref="/search/index/many" />);
    await user.type(field(), "νιπ");
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(9);
    expect(options.slice(0, 8).map((option) => option.getAttribute("href"))).toEqual(MANY.slice(0, 8).map((entry) => entry.href));
    const all = options[8];
    expect(all).toHaveTextContent("Δείτε όλα τα αποτελέσματα");
    expect(all).toHaveTextContent("12");
    expect(all).toHaveAttribute("href", resultsAddress(RESULTS, "νιπ"));
    expect(screen.getByRole("status")).toHaveTextContent("12 αποτελέσματα");
    await user.keyboard("{ArrowUp}");
    for (let i = 0; i < 9; i += 1) await user.keyboard("{ArrowDown}");
    expect(field()).toHaveAttribute("aria-activedescendant", all?.id);
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/search?q=%CE%BD%CE%B9%CF%80");
  });

  it("offers the results page, which searches on the server, when the list cannot be loaded", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} indexHref="/search/index/missing-too" />);
    await user.type(field(), "fl");
    const [only] = await screen.findAllByRole("option");
    expect(only).toHaveTextContent("Δείτε όλα τα αποτελέσματα");
    expect(only).toHaveAttribute("href", "/search?q=fl");
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/search?q=fl");
  });

  it("goes to the results page on Enter while the list is still on its way", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    renderClient(<Field onOpen={onOpen} indexHref="/search/index/slow" />);
    await user.type(field(), "fl{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/search?q=fl");
  });

  it("moves the active option with the arrow keys while focus stays in the field", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} />);
    await user.type(field(), "fl");
    const [first, second] = screen.getAllByRole("option");
    await user.keyboard("{ArrowDown}");
    expect(field()).toHaveAttribute("aria-activedescendant", first.id);
    expect(first).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(field()).toHaveAttribute("aria-activedescendant", second.id);
    expect(first).toHaveAttribute("aria-selected", "false");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(field()).not.toHaveAttribute("aria-activedescendant");
    expect(field()).toHaveFocus();
  });

  it("opens the results page with the query on Enter when no pick is chosen, and the pick the arrows chose (wave 9)", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "fl");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/search?q=fl");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/products/flow");
    await user.keyboard("{ArrowUp}{ArrowUp}{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("/search?q=fl");
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  it("opens the results page on Enter when nothing is found too, where the page says so and how to look again", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "zzzz");
    expect(await screen.findByText("Δεν βρέθηκαν αποτελέσματα")).toBeVisible();
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("/search?q=zzzz");
  });

  it("does nothing on Enter in an empty field or with one character, which the field does not search for", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.click(field());
    await user.keyboard("{Enter}");
    await user.type(field(), "f{Enter}");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens a pick by a plain click, leaving the browser's navigation to the caller", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "fl");
    await user.click(screen.getByRole("option", { name: /Flow/ }));
    expect(onOpen).toHaveBeenCalledWith("/products/flow");
  });

  it("clears the query on the first Escape and calls onEscape on the second", async () => {
    const user = userEvent.setup();
    const onEscape = vi.fn();
    renderClient(<Field onOpen={vi.fn()} onEscape={onEscape} />);
    await user.type(field(), "fl");
    await user.keyboard("{Escape}");
    expect(field()).toHaveValue("");
    expect(onEscape).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onEscape).toHaveBeenCalledTimes(1);
  });
});
