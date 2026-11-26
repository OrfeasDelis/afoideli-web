// @vitest-environment jsdom
// The Shortlist preview's three save toggles work as the original design package's do (its Shortlist/preview.html
// writes them with tpl.saveButton, which bundle.js wires through its delegated [data-ad-save] click, lines 758 to 766).
// Once the page has loaded and saved its three items, «Saved» is pressed, since Highline is one of them; «Not saved» and
// «Focus» put Pierre Vive and Kore into the open drawer beside them, each confirmed by the page's toast; «Saved» lets go
// once Highline is removed, by the toggle itself or from the drawer; and «Focus» keeps its focus ring while it works.
// What the toggles save is in the route's form: it leads to "#", so the saved list, which keeps only paths of the site,
// keeps it for the page's lifetime only. No colour or font literal appears here: npm run verify scans this file too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { savedList, toastStore } from "@/components/ui/behaviour";
import { ShortlistPreview } from "@/components/ds-preview/pages/ShortlistPreview";
import { renderClient } from "../behaviour/render-client.tsx";
import { LANGS, MESSAGES, type Lang } from "../parity/component-parity.ts";

/** The names of the three items the preview saves as it loads, in its order. */
const PREVIEW_ITEMS = ["Pierre Vive Loire Noble", "Dave Cabinet Highline", "Kover Kitchen Outdoor"] as const;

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

function renderPage(lang: Lang): void {
  renderClient(<ShortlistPreview locale={lang} />, { locale: lang });
}

/** The toggle in the state cell of that label. */
function toggleIn(label: string): HTMLElement {
  const cell = screen.getByText(label, { selector: ".ad-state__label" }).closest(".ad-state");
  if (!(cell instanceof HTMLElement)) throw new Error(`No state cell "${label}"`);
  return within(cell).getByRole("button");
}

/** The saved list's drawer, open beside the toggles in its preview form. */
function drawer(lang: Lang): HTMLElement {
  return screen.getByRole("dialog", { name: MESSAGES[lang].ds.shortlist });
}

/** The names the drawer lists, in order. */
function listed(lang: Lang): readonly string[] {
  return [...drawer(lang).querySelectorAll(".ad-shortlist__item .ad-label")].map((name) => name.textContent ?? "");
}

const toast = (): string | undefined => toastStore.getSnapshot().message?.text;

describe.each(LANGS)("the Shortlist preview's save toggles in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("press «Saved» once the preview's three items are saved, and leave «Not saved» and «Focus» unpressed", () => {
    renderPage(lang);
    expect(listed(lang)).toEqual(PREVIEW_ITEMS);
    expect(toggleIn("Saved")).toHaveAttribute("aria-pressed", "true");
    expect(toggleIn("Saved")).toHaveAccessibleName(`${ds.removeFrom}: Dave Cabinet Highline`);
    expect(toggleIn("Not saved")).toHaveAttribute("aria-pressed", "false");
    expect(toggleIn("Not saved")).toHaveAccessibleName(`${ds.save}: Pierre Vive`);
    expect(toggleIn("Focus")).toHaveAttribute("aria-pressed", "false");
    expect(toggleIn("Focus")).toHaveClass("ad-savebtn", "is-focus");
  });

  it("put Pierre Vive and Kore into the drawer with the toast, as the original design package's «Not saved» and «Focus» do", async () => {
    renderPage(lang);
    await userEvent.click(toggleIn("Not saved"));
    expect(toast()).toBe(`${ds.addedToast}: Pierre Vive`);
    await userEvent.click(toggleIn("Focus"));
    expect(toast()).toBe(`${ds.addedToast}: Kore`);
    expect(listed(lang)).toEqual([...PREVIEW_ITEMS, "Pierre Vive", "Kore"]);
    expect(toggleIn("Not saved")).toHaveAttribute("aria-pressed", "true");
    expect(toggleIn("Focus")).toHaveAttribute("aria-pressed", "true");
    expect(toggleIn("Focus")).toHaveClass("is-focus");
    expect(savedList.getSnapshot().map(({ href }) => href)).toEqual(["#", "#", "#", "#", "#"]);
  });

  it("let «Saved» go once Highline is removed, by the toggle itself or from the drawer", async () => {
    renderPage(lang);
    await userEvent.click(toggleIn("Saved"));
    expect(toast()).toBe(`${ds.removedToast}: Dave Cabinet Highline`);
    expect(listed(lang)).toEqual([PREVIEW_ITEMS[0], PREVIEW_ITEMS[2]]);
    expect(toggleIn("Saved")).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(toggleIn("Saved"));
    expect(toggleIn("Saved")).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(within(drawer(lang)).getByRole("button", { name: `${ds.removeFrom}: Dave Cabinet Highline` }));
    expect(listed(lang)).toEqual([PREVIEW_ITEMS[0], PREVIEW_ITEMS[2]]);
    expect(toggleIn("Saved")).toHaveAttribute("aria-pressed", "false");
  });
});
