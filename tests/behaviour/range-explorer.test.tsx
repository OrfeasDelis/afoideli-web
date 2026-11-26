// @vitest-environment jsdom
// RangeExplorer's behaviour (components/ui/RangeExplorer) against the original design package's explorer after the
// same action (its bindRadios and bindExplorer in a window of their own: tests/parity/props/range-explorer.ts), in
// both languages, and the keyboard table of the original's accessibility document (Swatch groups, surface selector: a
// radiogroup with a roving tabindex; Tab enters, arrow keys move and select). A colour or a surface, chosen by click or
// arrow key, changes the close-up and its tag, the swatches' images for the surface, the surface's description, the
// size list with the colour's codes, and what the save button saves: the exact selection (RangeExplorer README), which
// the saved list keeps with the collection's page. State is aria-checked, the roving tabindex and aria-pressed; what
// else changes is content, the images shown (src, srcset, alt), as bindExplorer changes them. No colour or font
// literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { savedList, toastStore } from "@/components/ui/behaviour";
import { RangeExplorer, type RangeExplorerProps } from "@/components/ui/RangeExplorer";
import { expectComponentParity, fixtureArgs, LANGS, MESSAGES, templateWording, type Lang } from "../parity/component-parity.ts";
import { explorerProps } from "@/components/ds-preview/demo/props/range-explorer";
import { choose, mountedExplorer, save, type ExplorerAction } from "../parity/props/range-explorer.ts";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** The fixture the behaviour starts from: Pierre Vive, Loire on Noble. */
const loireNoble = (lang: Lang): readonly unknown[] => fixtureArgs("explorer", lang, "Loire on Noble");

/** Renders the explorer in lang as the browser does, and returns its root. */
function renderExplorer(lang: Lang, props: RangeExplorerProps = explorerProps(loireNoble(lang))): HTMLElement {
  const { container } = renderClient(<RangeExplorer {...props} />, { locale: lang });
  const explorer = container.querySelector<HTMLElement>(".ad-explorer");
  if (explorer === null) throw new Error("RangeExplorer rendered no .ad-explorer");
  return explorer;
}

/** Expects the explorer to have the original's markup after the same actions. */
function expectSystem(explorer: Element, lang: Lang, actions: readonly ExplorerAction[]): void {
  expectComponentParity(mountedExplorer(loireNoble(lang), actions), explorer.outerHTML, templateWording(lang));
}

const colourGroup = (lang: Lang): HTMLElement => screen.getByRole("radiogroup", { name: new RegExp(`^${MESSAGES[lang].ds.colour}`) });
const surfaceGroup = (lang: Lang): HTMLElement => screen.getByRole("radiogroup", { name: MESSAGES[lang].ds.surface });
const radio = (group: HTMLElement, name: string): HTMLElement => within(group).getByRole("radio", { name });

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

describe.each(LANGS)("RangeExplorer in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("shows a colour chosen with a click as the original design package does: close-up, tag, codes and the save button's selection", async () => {
    const user = userEvent.setup();
    const explorer = renderExplorer(lang);
    await user.click(radio(colourGroup(lang), "Orval"));
    expect(radio(colourGroup(lang), "Orval")).toHaveAttribute("aria-checked", "true");
    expectSystem(explorer, lang, [choose("colour", "orval")]);
  });

  it("shows a surface chosen with a click as the original design package does: its description, its sizes and the swatches' images", async () => {
    const user = userEvent.setup();
    const explorer = renderExplorer(lang);
    await user.click(radio(surfaceGroup(lang), "Ancienne Vintage"));
    expectSystem(explorer, lang, [choose("surface", "ancienne-vintage")]);
    await user.click(radio(colourGroup(lang), "Brionne"));
    expectSystem(explorer, lang, [choose("surface", "ancienne-vintage"), choose("colour", "brionne")]);
  });

  // bindRadios finds the radios an arrow key can reach by their layout (offsetWidth, getClientRects), which jsdom does
  // not compute, so in jsdom its keys reach none. A key chooses the radio it reaches as a click on it does (select()),
  // so the original's markup after that click is the reference.
  it("enters each group with Tab at its choice; arrow keys move and select, wrapping", async () => {
    const user = userEvent.setup();
    const explorer = renderExplorer(lang);
    await user.tab();
    expect(radio(colourGroup(lang), "Loire")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(radio(colourGroup(lang), "Orval")).toHaveFocus();
    expect(radio(colourGroup(lang), "Orval")).toHaveAttribute("aria-checked", "true");
    expectSystem(explorer, lang, [choose("colour", "orval")]);

    await user.tab();
    expect(radio(surfaceGroup(lang), "Noble")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(radio(surfaceGroup(lang), "Trace")).toHaveFocus();
    expectSystem(explorer, lang, [choose("colour", "orval"), choose("surface", "trace")]);
    await user.keyboard("{End}");
    expect(radio(surfaceGroup(lang), "Trace")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(radio(surfaceGroup(lang), "Noble")).toHaveAttribute("aria-checked", "true");
  });

  it("saves the exact selection with the collection's page, and offers to save each new selection anew", async () => {
    const user = userEvent.setup();
    const props = explorerProps(loireNoble(lang));
    const explorer = renderExplorer(lang, props);
    await user.click(screen.getByRole("button", { name: ds.save }));
    expect(savedList.getSnapshot()).toEqual([
      {
        id: "pierre-vive-loire-noble",
        kind: "selection",
        name: "Pierre Vive Loire Noble",
        brand: "Kronos",
        href: props.href,
        image: props.material.loire?.noble?.swatch?.src,
        sel: "Loire · Noble",
      },
    ]);
    expect(toastStore.getSnapshot().message?.text).toBe(`${ds.addedToast}: Pierre Vive Loire Noble`);
    expectSystem(explorer, lang, [save]);

    await user.click(radio(colourGroup(lang), "Orval"));
    expect(screen.getByRole("button", { name: ds.save })).toHaveAttribute("aria-pressed", "false");
    expectSystem(explorer, lang, [save, choose("colour", "orval")]);
    await user.click(radio(colourGroup(lang), "Loire"));
    expect(screen.getByRole("button", { name: ds.saved })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("RangeExplorer's changes", () => {
  it("are state (aria-checked, the roving tabindex, aria-pressed) and the images shown", async () => {
    const user = userEvent.setup();
    const explorer = renderExplorer("el");
    const watch = watchAttributes(explorer);
    await user.click(radio(colourGroup("el"), "Morvan"));
    await user.click(radio(surfaceGroup("el"), "Trace"));
    await user.click(screen.getByRole("button", { name: MESSAGES.el.ds.save }));
    const changed = watch.changed();
    expect(changed.filter(isStateAttribute)).toEqual(["aria-checked", "aria-pressed", "tabindex"]);
    // The images shown: their file and alt text, and their intrinsic size, which next/image writes and differs by file.
    const content = changed.filter((name) => !isStateAttribute(name));
    expect(content).toEqual(expect.arrayContaining(["alt", "src", "srcset"]));
    expect(content.filter((name) => !["alt", "src", "srcset", "width", "height"].includes(name))).toEqual([]);
  });

  it("saves a selection without an image when its material has none", async () => {
    const user = userEvent.setup();
    const props = explorerProps(loireNoble("en"));
    const missing: RangeExplorerProps = {
      ...props,
      material: { ...props.material, loire: { ...props.material.loire, noble: { closeUp: null, swatch: null } } },
    };
    renderExplorer("en", missing);
    await user.click(screen.getByRole("button", { name: MESSAGES.en.ds.save }));
    expect(savedList.getSnapshot()).toEqual([
      {
        id: "pierre-vive-loire-noble",
        kind: "selection",
        name: "Pierre Vive Loire Noble",
        brand: "Kronos",
        href: props.href,
        sel: "Loire · Noble",
      },
    ]);
  });
});
