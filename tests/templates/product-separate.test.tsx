// @vitest-environment jsdom
// The product sheet and a product's articles sold separately (ProductView.separateOptions: a handle or a rosette the
// product takes, which its maker sells as an article of its own), by the owner's decision of 2026-12-05 («Own list, own
// choice»): each group is drawn as a swatch group of its own after the finish groups and their status line, with the
// finishes' component and classes (picture A: the material's picture, the name and the article code; small chips and
// four shown when the block holds several groups), and holds its own choice. Nothing is chosen in it at first, the
// product coming with its own part; the legend repeats a choice once one is made; choosing an article never changes the
// chosen finish, the stage's photograph or the status line, and choosing a finish never changes the article; two groups
// each hold their own. It is a radio group with a roving tab stop, as the finishes' are. The saved list and the enquiry
// carry no article, as they carry no finish. Every value is a test value.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductSheet } from "@/components/templates/product";
import { SAVED_LIST_KEY } from "@/components/ui/behaviour/saved-list";
import type { OptionView, ProductView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { option, product, RICH } from "./product-fixtures";

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const HANDLES = "Λαβή δοκιμής, παραγγέλνεται χωριστά";
const ROSETTES = "Ροζέτα δοκιμής, παραγγέλνεται χωριστά";

/**
 * Eight handles, four shown and four in the rest: the third asked for and the fourth unavailable, each without a code,
 * so that they read their state's words (a code, where the record gives one, stands in their place, as for a finish).
 */
const handles: readonly OptionView[] = ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8"].map((id, position) =>
  option(id, {
    name: `Λαβή ${id}`,
    group: HANDLES,
    ...(id === "h3" ? { status: "unknown" as const } : id === "h4" ? { status: "unavailable" as const } : { note: `H-${position + 1}` }),
  }),
);
const rosettes: readonly OptionView[] = ["r1", "r2"].map((id) => option(id, { name: `Ροζέτα ${id}`, group: ROSETTES }));

/** RICH (finishes chrome, black with photographs 1 and 2, gold asked for, copper unavailable; three photographs) with handles. */
const WITH_HANDLES = product({ ...RICH, slug: "handles-test", separateOptions: handles });
const WITH_TWO = product({ ...RICH, slug: "two-groups-test", separateOptions: [...handles.slice(0, 2), ...rosettes] });

const render = (view: ProductView) => renderClient(<ProductSheet product={view} />);
const block = (container: HTMLElement): HTMLElement => container.querySelector("[data-block=options] .fb-product-options") as HTMLElement;
const fieldsetOf = (container: HTMLElement, legend: string): HTMLElement =>
  [...block(container).querySelectorAll("fieldset")].find((fieldset) => fieldset.querySelector("legend")?.firstChild?.textContent?.trim() === legend) as HTMLElement;
const choiceIn = (fieldset: HTMLElement): string => fieldset.querySelector("legend output")?.textContent ?? "";
const radio = (name: string): HTMLElement => screen.getByRole("radio", { name: new RegExp(`^${name}`) });
const stageAlt = (container: HTMLElement): string | null | undefined => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt");
const status = (container: HTMLElement): string => container.querySelector("[data-block=options] p[role=status]")?.textContent ?? "";

describe("the articles sold separately, drawn", () => {
  it("as a swatch group of their own after the finishes' group and its status line, with the finishes' component and classes", () => {
    const { container } = render(WITH_HANDLES);
    const children = [...block(container).children];
    expect(children.map((child) => `${child.tagName.toLowerCase()}.${child.className}`)).toEqual([
      "fieldset.ad-optiongroup",
      "p.ad-caption fb-product-status",
      "fieldset.ad-optiongroup",
    ]);
    const group = within(fieldsetOf(container, HANDLES)).getByRole("radiogroup");
    expect(group).toHaveClass("ad-swatches");
    // Two groups in the block: both take the small chip, and a group past five shows four before «Εμφάνιση όλων (n)».
    expect(group.querySelectorAll(".ad-swatch.ad-swatch--sm")).toHaveLength(8);
    expect(fieldsetOf(container, "Φινίρισμα").querySelectorAll(".ad-swatch.ad-swatch--sm")).toHaveLength(4);
    expect(group.querySelectorAll(":scope > .ad-swatch")).toHaveLength(4);
    expect(group.querySelector(".ad-swatches__rest")).toHaveAttribute("hidden");
    expect(group.querySelector(".ad-swatches__more")).toHaveTextContent("Εμφάνιση όλων (8)");
  });

  it("each article with its material's picture, its name and its code, and the three states with a cue that is not colour", () => {
    render(WITH_HANDLES);
    expect(radio("Λαβή h2")).toHaveTextContent("Λαβή h2H-2");
    expect(radio("Λαβή h2").querySelector(".ad-swatch__chip img")).not.toBeNull();
    expect(radio("Λαβή h3")).toHaveClass("ad-swatch--unknown");
    expect(radio("Λαβή h3")).toHaveTextContent("Κατόπιν ερωτήματος");
    expect(radio("Λαβή h4")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Λαβή h4")).toHaveTextContent("Μη διαθέσιμο");
  });

  it("with nothing chosen at first, the product coming with its own part, and a legend that names no choice", () => {
    const { container } = render(WITH_HANDLES);
    const fieldset = fieldsetOf(container, HANDLES);
    expect(within(fieldset).getAllByRole("radio", { hidden: true }).map((item) => item.getAttribute("aria-checked"))).toEqual(Array(8).fill("false"));
    expect(choiceIn(fieldset)).toBe("");
    expect(radio("Φινίρισμα chrome")).toHaveAttribute("aria-checked", "true");
  });

  it("for a product whose only options are articles sold separately: the group alone, with no status line", () => {
    const { container } = render(product({ slug: "articles-only-test", separateOptions: handles.slice(0, 2) }));
    expect([...block(container).children].map((child) => child.tagName.toLowerCase())).toEqual(["fieldset"]);
    expect(radio("Λαβή h1")).toHaveAttribute("aria-checked", "false");
  });

  it("after the parts of a combined finish too, holding a choice of their own", async () => {
    // Three glasses by two metals: the sheet offers one choice per part (finish-axes.ts).
    const finishes = ["A", "B", "C"].flatMap((glass) => ["X", "Y"].map((metal) => option(`${glass}-${metal}`.toLowerCase(), { name: `${glass} / ${metal}`, swatch: null })));
    const { container } = render(product({ slug: "axes-test", finishes, separateOptions: handles.slice(0, 2) }));
    const panel = container.querySelector("[data-block=options]") as HTMLElement;
    expect([...panel.children].map((child) => child.className)).toEqual(["fb-product-subhead", "fb-product-axes", "fb-product-options"]);
    await userEvent.click(radio("Λαβή h2"));
    expect(radio("Λαβή h2")).toHaveAttribute("aria-checked", "true");
    expect(within(panel.querySelector(".fb-product-axes") as HTMLElement).getAllByRole("radio", { checked: true }).map((item) => item.textContent)).toEqual(["A", "X"]);
  });
});

describe("the articles' own choice", () => {
  it("leaves the chosen finish, the stage's photograph and the status line as they are, and the legend repeats it", async () => {
    const { container } = render(WITH_HANDLES);
    await userEvent.click(radio("Φινίρισμα black"));
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής r2");
    const said = status(container);
    expect(said).not.toBe("");
    await userEvent.click(radio("Λαβή h2"));
    expect(radio("Λαβή h2")).toHaveAttribute("aria-checked", "true");
    expect(choiceIn(fieldsetOf(container, HANDLES))).toBe("Λαβή h2");
    expect(radio("Φινίρισμα black")).toHaveAttribute("aria-checked", "true");
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής r2");
    expect(status(container)).toBe(said);
  });

  it("stays when a finish is chosen, and the chosen article, chosen again, never brings the finish's photograph back", async () => {
    const { container } = render(WITH_HANDLES);
    await userEvent.click(radio("Λαβή h1"));
    await userEvent.click(radio("Φινίρισμα black"));
    expect(radio("Λαβή h1")).toHaveAttribute("aria-checked", "true");
    // The third photograph, which no finish shows: the finish stays, the status line empties.
    fireEvent.click(container.querySelectorAll(".ad-gallery__thumb")[2] as HTMLElement);
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής r3");
    await userEvent.click(radio("Λαβή h1"));
    radio("Λαβή h1").focus();
    await userEvent.keyboard(" ");
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής r3");
    expect(status(container)).toBe("");
    // The chosen finish, chosen again, still brings its photograph back.
    await userEvent.click(radio("Φινίρισμα black"));
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής r2");
  });

  it("is each group's own: a handle chosen leaves the rosette chosen, and the other way round", async () => {
    const { container } = render(WITH_TWO);
    await userEvent.click(radio("Λαβή h1"));
    await userEvent.click(radio("Ροζέτα r1"));
    await userEvent.click(radio("Λαβή h2"));
    expect(radio("Λαβή h1")).toHaveAttribute("aria-checked", "false");
    expect(radio("Λαβή h2")).toHaveAttribute("aria-checked", "true");
    expect(radio("Ροζέτα r1")).toHaveAttribute("aria-checked", "true");
    expect(choiceIn(fieldsetOf(container, HANDLES))).toBe("Λαβή h2");
    expect(choiceIn(fieldsetOf(container, ROSETTES))).toBe("Ροζέτα r1");
    expect(radio("Φινίρισμα chrome")).toHaveAttribute("aria-checked", "true");
  });

  it("cannot be an unavailable article", async () => {
    render(WITH_HANDLES);
    await userEvent.click(radio("Λαβή h4"));
    expect(radio("Λαβή h4")).toHaveAttribute("aria-checked", "false");
  });
});

describe("the articles' keyboard", () => {
  it("gives the tab stop to the first article while none is chosen, then to the chosen one; the arrow keys move and choose, skipping what cannot be chosen", async () => {
    render(WITH_HANDLES);
    const stops = (): (string | null)[] => ["h1", "h2", "h3", "h4"].map((id) => radio(`Λαβή ${id}`).getAttribute("tabindex"));
    expect(stops()).toEqual(["0", "-1", "-1", "-1"]);
    radio("Λαβή h1").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Λαβή h2")).toHaveAttribute("aria-checked", "true");
    expect(radio("Λαβή h2")).toHaveFocus();
    expect(stops()).toEqual(["-1", "0", "-1", "-1"]);
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Λαβή h3")).toHaveAttribute("aria-checked", "true");
    // h4 cannot be chosen and h5 to h8 wait behind «Εμφάνιση όλων (8)»: the key wraps to h1.
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Λαβή h1")).toHaveAttribute("aria-checked", "true");
    expect(radio("Φινίρισμα chrome")).toHaveAttribute("aria-checked", "true");
  });

  it("gives the tab stop to the first article that can be chosen when the first cannot", () => {
    render(product({ slug: "first-unavailable-test", separateOptions: [handles[3], ...handles.slice(0, 2)] }));
    expect(radio("Λαβή h4")).toHaveAttribute("tabindex", "-1");
    expect(radio("Λαβή h1")).toHaveAttribute("tabindex", "0");
  });
});

describe("what carries no article", () => {
  it("the saved list, the enquiry band and the page's data: as they carry no finish", async () => {
    const { container } = render(WITH_HANDLES);
    await userEvent.click(radio("Λαβή h2"));
    await userEvent.click(within(container.querySelector("[data-block=action]") as HTMLElement).getByRole("button", { pressed: false }));
    const saved = window.localStorage.getItem(SAVED_LIST_KEY) ?? "";
    expect(saved).toContain(WITH_HANDLES.id);
    expect(saved).not.toContain("Λαβή");
    expect(saved).not.toContain("H-2");
    expect(container.querySelector("#enquiry")).not.toHaveTextContent("Λαβή h2");
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
