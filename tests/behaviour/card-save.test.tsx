// @vitest-environment jsdom
// The two cards (components/ui: CollectionCard, ModelCard) with their save toggle. A card is a server component and its
// toggle the client SaveToggle, so a card's first markup is the unsaved one (tests/parity/components: CollectionCard
// and ModelCard). Here each card of the template fixtures (tests/parity/fixtures.ts) is rendered as the browser renders
// it, its toggle is clicked, and the card has the original design package's markup once the item is saved (the
// template's output after syncSave), in both languages; the saved card of the original's CollectionCard preview is
// compared the same way. A card saves its page and its image, which are paths on this site, so the next page load keeps
// the item. The card keeps one link, its name; the toggle is a separate button with aria-pressed
// (design-system/vendor/30-accessibility.md, Cards). No colour or font literal appears here: npm run verify scans
// tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSavedListStore, savedList, toastStore } from "@/components/ui/behaviour";
import { CollectionCard } from "@/components/ui/CollectionCard";
import { ModelCard } from "@/components/ui/ModelCard";
import {
  demo,
  expectComponentParity,
  fixtureArgs,
  LANGS,
  previewCell,
  previewCells,
  previewWording,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
} from "../parity/component-parity.ts";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { systemSaved } from "../parity/props/save-button.ts";
import { renderClient } from "./render-client.tsx";
import { watchAttributes } from "./state-changes.ts";

/** The card's save toggle: the one button in it. */
async function clickSave(): Promise<HTMLElement> {
  const toggle = screen.getByRole("button");
  await userEvent.click(toggle);
  return toggle;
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

describe.each(LANGS)("CollectionCard in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.collectionCard(lang))("has the original design package's markup once the collection is saved: $label", async ({ args }) => {
    const { container } = renderClient(<CollectionCard {...collectionCardProps(args)} />, { locale: lang });
    const watch = watchAttributes(container);
    expect(await clickSave()).toHaveAttribute("aria-pressed", "true");
    expectComponentParity(systemSaved(renderTemplate("collectionCard", ...args)), container.innerHTML, templateWording(lang));
    expect(watch.changed()).toEqual(["aria-label", "aria-pressed"]);
  });
});

describe.each(LANGS)("ModelCard in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.modelCard(lang))("has the original design package's markup once the model is saved: $label", async ({ args }) => {
    const { container } = renderClient(<ModelCard {...modelCardProps(args)} />, { locale: lang });
    const watch = watchAttributes(container);
    expect(await clickSave()).toHaveAttribute("aria-pressed", "true");
    expectComponentParity(systemSaved(renderTemplate("modelCard", ...args)), container.innerHTML, templateWording(lang));
    expect(watch.changed()).toEqual(["aria-label", "aria-pressed"]);
  });
});

describe("the CollectionCard preview", () => {
  it("has its saved card, «Missing image», once the collection is saved", async () => {
    const props = collectionCardProps(fixtureArgs("collectionCard", "el", "missing image"));
    const { container } = renderClient(<CollectionCard {...props} />);
    await clickSave();
    const cell = previewCell(previewCells("CollectionCard"), "Missing image: sketch-block dot grid");
    expectComponentParity(cell.html, container.innerHTML, previewWording("el"));
  });
});

describe("what a card saves", () => {
  it("is the collection with its page and image, which the next page load keeps", async () => {
    const args = fixtureArgs("collectionCard", "en", "in a filtered listing, with its facets, rank and address");
    const props = collectionCardProps(args);
    renderClient(<CollectionCard {...props} />, { locale: "en" });
    await clickSave();
    const next = createSavedListStore();
    next.load();
    expect(next.getSnapshot()).toEqual([
      { id: "pierre-vive", kind: "collection", name: props.name, brand: props.brand, href: props.href, image: props.image?.src },
    ]);
  });

  it("is the model without an image when the card has none, which the next page load keeps", async () => {
    const props = { ...modelCardProps(fixtureArgs("modelCard", "el", "missing image, long Greek name")), href: "/products/x" };
    renderClient(<ModelCard {...props} />);
    await clickSave();
    const next = createSavedListStore();
    next.load();
    expect(next.getSnapshot()).toEqual([{ id: "x", kind: "model", name: props.name, brand: props.brand, href: "/products/x" }]);
  });
});

describe("a card", () => {
  it("has one link, its name, and a save toggle that is a separate button with aria-pressed", () => {
    const highline = demo.models.find((model) => model.id === "highline");
    expect(highline).toBeDefined();
    renderClient(<ModelCard {...modelCardProps(fixtureArgs("modelCard", "el", "bathroom model in context"))} />);
    const card = screen.getByRole("article");
    expect(within(card).getAllByRole("link")).toHaveLength(1);
    expect(within(card).getByRole("link")).toHaveAccessibleName(highline?.name ?? "");
    const toggle = within(card).getByRole("button");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle.closest("a")).toBeNull();
  });
});
