// @vitest-environment jsdom
// The save toggle (components/ui/SaveButton/SaveToggle.tsx) on the saved list (components/ui/behaviour/saved-list.ts),
// as the keyboard table of the original design package's accessibility document (Cards: the save toggle is a separate
// button with aria-pressed) and its Shortlist README (saving confirms with a polite toast; the count updates
// everywhere; items keep their selections) describe it. A click saves the original's SavedItem plus its page, presses
// the toggle and swaps its label as bundle.js's syncSave does, and updates every count; a second click undoes it.
// After each click the toggle has the original's markup after the same click, and only aria-* and data-count changed.
// The toast it raises is compared in toast-port.test.tsx. No colour or font literal appears here: npm run verify scans
// tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JSDOM } from "jsdom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SAVED_LIST_KEY, savedList, toastStore, type SavedItem } from "@/components/ui/behaviour";
import { SavedCount } from "@/components/ui/SavedCount";
import { SaveToggle } from "@/components/ui/SaveButton";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  renderTemplate,
  systemSaveClick,
  templateWording,
  type Lang,
} from "../parity/component-parity.ts";
import { savedItemOf, systemSaved } from "../parity/props/save-button.ts";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** What the second fixture of tpl.saveButton saves: a model with its image and its selection. */
function highline(lang: Lang): SavedItem {
  return savedItemOf(renderTemplate("saveButton", ...fixtureArgs("saveButton", lang, "a model with its selection")));
}

/** What the first fixture of tpl.saveButton saves: a collection with no image. */
function pierreVive(lang: Lang): SavedItem {
  return savedItemOf(renderTemplate("saveButton", ...fixtureArgs("saveButton", lang, "not saved")));
}

/** The range explorer's text save button, as the original writes it (data-ad-save-text). */
function explorerSaveButton(lang: Lang): string {
  const html = renderTemplate("explorer", ...fixtureArgs("explorer", lang, "Loire on Noble"));
  return JSDOM.fragment(html).querySelector("[data-ad-save-text]")?.outerHTML ?? "";
}

/** The header's count with two items saved, as tpl.header writes it. */
function headerCountOfTwo(lang: Lang): string {
  const html = renderTemplate("header", ...fixtureArgs("header", lang, "products current, two saved"));
  return JSDOM.fragment(html).querySelector("[data-ad-count]")?.outerHTML ?? "";
}

function stored(): unknown {
  const text = window.localStorage.getItem(SAVED_LIST_KEY);
  return text === null ? null : JSON.parse(text);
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
});

describe.each(LANGS)("the card's save toggle in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("saves the item with its page, presses the toggle and offers to remove it, as the original design package's click does", async () => {
    const item = highline(lang);
    renderClient(<SaveToggle item={item} />, { locale: lang });
    const toggle = screen.getByRole("button", { name: `${ds.save}: ${item.name}` });
    const watch = watchAttributes(toggle);

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAccessibleName(`${ds.removeFrom}: ${item.name}`);
    expectComponentParity(systemSaveClick(item, lang).button, toggle.outerHTML, templateWording(lang));
    expect(savedList.getSnapshot()).toEqual([item]);
    expect(stored()).toEqual([item]);
    expect(watch.changed()).toEqual(["aria-label", "aria-pressed"]);
  });

  it("removes the item on a second click and returns to the original design package's unsaved markup", async () => {
    const item = highline(lang);
    renderClient(<SaveToggle item={item} />, { locale: lang });
    const toggle = screen.getByRole("button", { name: `${ds.save}: ${item.name}` });

    await userEvent.click(toggle);
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAccessibleName(`${ds.save}: ${item.name}`);
    expectComponentParity(systemSaveClick(item, lang, 2).button, toggle.outerHTML, templateWording(lang));
    expect(savedList.getSnapshot()).toEqual([]);
    expect(stored()).toEqual([]);
  });
});

describe.each(LANGS)("the text save button in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("presses and changes its words to the saved ones, as syncSave does, with the selection it carries", async () => {
    const system = explorerSaveButton(lang);
    const item = savedItemOf(system);
    expect(item).toMatchObject({ kind: "selection", sel: expect.any(String) });
    renderClient(<SaveToggle item={item} variant="secondary" block />, { locale: lang });
    const toggle = screen.getByRole("button", { name: ds.save });
    const watch = watchAttributes(toggle);

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAccessibleName(ds.saved);
    expectComponentParity(systemSaved(system), toggle.outerHTML, templateWording(lang));
    expect(savedList.getSnapshot()).toEqual([item]);
    expect(watch.changed()).toEqual(["aria-pressed"]);
  });
});

describe.each(LANGS)("the saved list's count in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("follows every save and removal everywhere, through data-count", async () => {
    const [first, second] = [pierreVive(lang), highline(lang)];
    renderClient(
      <>
        <SavedCount className="ad-count" />
        <SaveToggle item={first} />
        <SaveToggle item={second} />
        <SavedCount />
      </>,
      { locale: lang },
    );
    const [badge, title] = [...document.querySelectorAll<HTMLElement>("[data-count]")];
    const watch = watchAttributes(document.body);

    await userEvent.click(screen.getByRole("button", { name: `${ds.save}: ${first.name}` }));
    await userEvent.click(screen.getByRole("button", { name: `${ds.save}: ${second.name}` }));
    expectComponentParity(headerCountOfTwo(lang), badge?.outerHTML ?? "");
    expect(title).toHaveAttribute("data-count", "2");
    expect(title).toHaveTextContent("2");

    await userEvent.click(screen.getByRole("button", { name: `${ds.removeFrom}: ${first.name}` }));
    expect(badge).toHaveAttribute("data-count", "1");
    expect(title).toHaveTextContent("1");
    expect(watch.changed().filter((name) => !isStateAttribute(name))).toEqual([]);
  });
});

describe("the save toggle", () => {
  it("is a button of its own that Tab reaches and Enter and Space toggle", async () => {
    const user = userEvent.setup();
    const item = highline("el");
    renderClient(
      <>
        <a href="#before">[test] before</a>
        <SaveToggle item={item} />
      </>,
    );
    await user.tab();
    await user.tab();
    const toggle = screen.getByRole("button");
    expect(toggle).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps a preview's state class on the card's toggle while it saves, as the Shortlist preview's «Focus» cell shows it", async () => {
    const { ds } = MESSAGES.el;
    const item = pierreVive("el");
    renderClient(<SaveToggle item={item} state="is-focus" />);
    const toggle = screen.getByRole("button", { name: `${ds.save}: ${item.name}` });
    expect(toggle).toHaveClass("ad-savebtn", "is-focus");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveClass("ad-savebtn", "is-focus");
    expect(savedList.getSnapshot()).toEqual([item]);
  });

  it("keeps two toggles of one item in step, as a card and a title row would be", async () => {
    const { ds } = MESSAGES.el;
    const item = highline("el");
    renderClient(
      <>
        <SaveToggle item={item} />
        <SaveToggle item={item} variant="secondary" />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: `${ds.save}: ${item.name}` }));
    expect(screen.getByRole("button", { name: ds.saved })).toHaveAttribute("aria-pressed", "true");
    expect(savedList.getSnapshot()).toEqual([item]);
  });
});
