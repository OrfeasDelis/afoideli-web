// @vitest-environment jsdom
// Round 13, task 1: the search field with its picks (components/floor-bath/SearchPicks). It matches as the whole site matches
// (Greek folding, every token of the query), offers nothing for one character, announces the number of picks politely, and is a
// combobox: arrows move the active option, Enter opens the active or the first, Escape clears and then calls onEscape.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchPicks, findPicks, nextActive } from "@/components/floor-bath/SearchPicks";
import { prepareSearchIndex } from "@/components/ds/Search/search-index";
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

function Field({ onOpen, onEscape, indexHref = HREF }: { readonly onOpen: (name: string) => void; readonly onEscape?: () => void; readonly indexHref?: string }): ReactElement {
  const [value, setValue] = useState("");
  return <SearchPicks id="field" value={value} onChange={setValue} onOpen={(entry) => onOpen(entry.name)} onEscape={onEscape} indexHref={indexHref} label={LABEL} placeholder="Προϊόν" />;
}

const field = (): HTMLElement => screen.getByRole("combobox", { name: LABEL });

describe("matching", () => {
  const prepared = prepareSearchIndex(INDEX);

  it("offers nothing for a query of one character and nothing for none", () => {
    expect(findPicks(prepared, "f")).toEqual([]);
    expect(findPicks(prepared, "  ")).toEqual([]);
  });

  it("finds by name, by line and by extra words, in the index's order, with Greek accents and final sigma folded", () => {
    expect(findPicks(prepared, "fl").map((entry) => entry.name)).toEqual(["Pierre Vive", "Flow"]);
    expect(findPicks(prepared, "ΠΕΤΡΑ").map((entry) => entry.name)).toEqual(["Pierre Vive"]);
    expect(findPicks(prepared, "νιπτηρας").map((entry) => entry.name)).toEqual(["Flow"]);
  });

  it("moves the active option down to the last pick and up to none, and stays at none without picks", () => {
    expect(nextActive(-1, "ArrowDown", 2)).toBe(0);
    expect(nextActive(1, "ArrowDown", 2)).toBe(1);
    expect(nextActive(0, "ArrowUp", 2)).toBe(-1);
    expect(nextActive(-1, "ArrowUp", 2)).toBe(-1);
    expect(nextActive(-1, "ArrowDown", 0)).toBe(-1);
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

  it("offers no picks and announces nothing while the list cannot be loaded", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} indexHref="/search/index/missing" />);
    await user.type(field(), "fl");
    expect(screen.queryByRole("listbox")).toBeNull();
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

  it("says when nothing is found", async () => {
    const user = userEvent.setup();
    renderClient(<Field onOpen={vi.fn()} />);
    await user.type(field(), "zzzz");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Δεν βρέθηκαν αποτελέσματα");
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

  it("opens the active pick on Enter, and the first when none is active", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "fl");
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("Pierre Vive");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onOpen).toHaveBeenLastCalledWith("Flow");
  });

  it("does nothing on Enter when there is no pick", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "zzzz{Enter}");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens a pick by a plain click, leaving the browser's navigation to the caller", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    renderClient(<Field onOpen={onOpen} />);
    await user.type(field(), "fl");
    await user.click(screen.getByRole("option", { name: /Flow/ }));
    expect(onOpen).toHaveBeenCalledWith("Flow");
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
