// @vitest-environment jsdom
// SITE_PLAN.md 3.6, item 13: a finish group and a gallery that share one selection, as the product sheet's stage and options
// hold it (round 14, task E: the sheet is the product page). Choosing a finish shows its photograph, or says there is none
// and leaves the stage as it is; choosing a thumbnail selects the finish it shows. The status line is a role="status"
// paragraph that is present from the start, so its text is announced when it changes.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { SheetOptions } from "@/components/floor-bath/product/SheetOptions";
import { SheetStage } from "@/components/floor-bath/product/SheetStage";
import { FinishLinkProvider } from "@/components/site/FinishLink";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import type { FinishChoice } from "@/components/site/finish-link";
import type { SwatchOption } from "@/components/ui/Swatch";
import { fixtureArgs, MESSAGES } from "../parity/component-parity.ts";
import { renderClient } from "./render-client.tsx";

const images = galleryProps(fixtureArgs("gallery", "el", "Dave Cabinet Highline, five images")).images;
const NAMES = { steel: "Ατσάλι", gold: "Χρυσό", brass: "Ορείχαλκος", black: "Μαύρο", retired: "Παλιό" } as const;

const FINISHES: readonly FinishChoice[] = [
  { id: "steel", name: NAMES.steel, image: 0 },
  { id: "gold", name: NAMES.gold, image: 1 },
  { id: "brass", name: NAMES.brass, image: 1 },
  { id: "black", name: NAMES.black },
  { id: "retired", name: NAMES.retired, status: "unavailable", image: 2 },
];
const OPTIONS: readonly SwatchOption[] = FINISHES.map(({ id, name, status }) => ({ value: id, name, swatch: null, ...(status ? { status } : {}) }));

const shown = (finish: string): string => MESSAGES.el.site.finishLink.shown.replace("{finish}", finish);
const none = (finish: string): string => MESSAGES.el.site.finishLink.none.replace("{finish}", finish);

function renderLinked(): HTMLElement {
  const { container } = renderClient(
    <FinishLinkProvider finishes={FINISHES}>
      <SheetStage pictures={images} contain={false} />
      <SheetOptions groups={[{ legend: "Φινίρισμα", options: OPTIONS }]} />
    </FinishLinkProvider>,
  );
  return container;
}

const stageAlt = (container: HTMLElement): string | null => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt") ?? null;
const status = (container: HTMLElement): HTMLElement => {
  const line = container.querySelector<HTMLElement>("p[role=status]");
  if (line === null) throw new Error("The finishes have no status line");
  return line;
};
const finish = (name: string): HTMLElement => screen.getByRole("radio", { name: new RegExp(name) });

afterEach(cleanup);

describe("a finish group linked to a gallery", () => {
  it("starts on the first finish and its photograph, with an empty status line already on the page", () => {
    const container = renderLinked();
    expect(finish(NAMES.steel)).toHaveAttribute("aria-checked", "true");
    expect(stageAlt(container)).toBe(images[0].image.alt);
    expect(status(container)).toHaveTextContent("");
  });

  it("shows a finish's photograph when the finish is chosen, and says which finish it shows", async () => {
    const container = renderLinked();
    await userEvent.click(finish(NAMES.gold));
    expect(stageAlt(container)).toBe(images[1].image.alt);
    expect(finish(NAMES.gold)).toHaveAttribute("aria-checked", "true");
    expect(status(container)).toHaveTextContent(shown(NAMES.gold));
  });

  it("leaves the stage as it is, and says so, when the finish has no photograph", async () => {
    const container = renderLinked();
    await userEvent.click(finish(NAMES.gold));
    await userEvent.click(finish(NAMES.black));
    expect(stageAlt(container)).toBe(images[1].image.alt);
    expect(finish(NAMES.black)).toHaveAttribute("aria-checked", "true");
    expect(status(container)).toHaveTextContent(none(NAMES.black));
  });

  it("selects the finish that shows a photograph when its thumbnail is chosen", async () => {
    const container = renderLinked();
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`2.*${images[1].image.alt.slice(0, 12)}`) }));
    expect(stageAlt(container)).toBe(images[1].image.alt);
    expect(finish(NAMES.gold)).toHaveAttribute("aria-checked", "true");
    expect(status(container)).toHaveTextContent(shown(NAMES.gold));
  });

  it("keeps the chosen finish when it shows the thumbnail's photograph too", async () => {
    renderLinked();
    await userEvent.click(finish(NAMES.brass));
    await userEvent.click(screen.getByRole("button", { name: MESSAGES.el.ds.next }));
    await userEvent.click(screen.getByRole("button", { name: MESSAGES.el.ds.prev }));
    expect(finish(NAMES.brass)).toHaveAttribute("aria-checked", "true");
  });

  it("keeps the finish, and says nothing, for a photograph that no finish shows", async () => {
    const container = renderLinked();
    await userEvent.click(finish(NAMES.gold));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`4.*${images[3].image.alt.slice(0, 12)}`) }));
    expect(stageAlt(container)).toBe(images[3].image.alt);
    expect(finish(NAMES.gold)).toHaveAttribute("aria-checked", "true");
  });

  it("returns the stage to the chosen finish's photograph when that finish is chosen again", async () => {
    const container = renderLinked();
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`4.*${images[3].image.alt.slice(0, 12)}`) }));
    expect(stageAlt(container)).toBe(images[3].image.alt);
    await userEvent.click(finish(NAMES.steel));
    expect(stageAlt(container)).toBe(images[0].image.alt);
    expect(status(container)).toHaveTextContent(shown(NAMES.steel));
  });

  it("returns the stage with the keyboard too: Space on the chosen finish", async () => {
    const container = renderLinked();
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`4.*${images[3].image.alt.slice(0, 12)}`) }));
    finish(NAMES.steel).focus();
    await userEvent.keyboard(" ");
    expect(stageAlt(container)).toBe(images[0].image.alt);
  });

  it("renders nothing for a product with no finishes, inside the provider", () => {
    const { container } = renderClient(
      <FinishLinkProvider finishes={[]}>
        <SheetOptions groups={[]} />
      </FinishLinkProvider>,
    );
    expect(container.querySelector("p[role=status]")).toBeNull();
  });

  it("moves with the arrow keys of the finish group, which choose as they move", async () => {
    const container = renderLinked();
    finish(NAMES.steel).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(finish(NAMES.gold)).toHaveAttribute("aria-checked", "true");
    expect(stageAlt(container)).toBe(images[1].image.alt);
  });

  it("cannot choose a finish that is unavailable", async () => {
    const container = renderLinked();
    await userEvent.click(finish(NAMES.retired));
    expect(finish(NAMES.steel)).toHaveAttribute("aria-checked", "true");
    expect(stageAlt(container)).toBe(images[0].image.alt);
  });
});
