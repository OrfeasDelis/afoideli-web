// @vitest-environment jsdom
// InfoPanel (components/ui/InfoPanel) with its client parts, the finish group and the save toggle. Choosing the other
// finish leaves the panel as the original's click leaves it (systemAfter): the choice moves, with its tab stop, and
// the legend repeats it; nothing else changes. Saving saves the item the original's button carries in data-ad-save, in
// the preview route's form: it links to "#", and its image is the address its vendored file is served at, where the
// original's names the asset store's /_blob/<id>, which the image optimizer refuses; so the two compare by the file
// they show (canonicalImage). The button's words turn to «Στη λίστα επιλογών». No colour or font literal appears here:
// npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { savedList, toastStore, type SavedItem } from "@/components/ui/behaviour";
import { InfoPanel } from "@/components/ui/InfoPanel";
import {
  byId,
  canonicalImage,
  demo,
  expectComponentParity,
  fixtureArgs,
  LANGS,
  localize,
  MESSAGES,
  renderTemplate,
  required,
  systemAfter,
  templateWording,
  type Lang,
} from "../parity/component-parity.ts";
import { infoPanelProps } from "@/components/ds-preview/demo/props/info-panel";
import { savedItemOf } from "../parity/props/save-button.ts";
import { renderClient } from "./render-client.tsx";
import { watchAttributes } from "./state-changes.ts";

const highline = byId(demo.models, "highline", "model");
const [documented, other] = required(highline.finishes, "highline finishes");

const args = (lang: Lang): readonly unknown[] => fixtureArgs("infoPanel", lang, "Dave Cabinet Highline");

/** Where a static import serves a vendored image. */
const SERVED_IMAGE = /^\/_next\/static\/media\//;

/** A saved item with its image read as the file it shows, whichever address names it. */
function byFile(item: SavedItem | undefined): unknown {
  if (item?.image === undefined) return item;
  const [src] = canonicalImage([{ name: "src", value: item.image }]);
  return { ...item, image: src?.value };
}

afterEach(() => {
  cleanup();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
    toastStore.hide();
  });
  window.localStorage.clear();
});

describe.each(LANGS)("InfoPanel in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("chooses the other finish as the original design package's panel does, and its legend repeats it", async () => {
    const { container } = renderClient(<InfoPanel {...infoPanelProps(args(lang))} />, { locale: lang });
    const watch = watchAttributes(container);
    const name = localize(other.name, lang);
    await userEvent.click(screen.getByRole("radio", { name: new RegExp(`^${name}`) }));
    const system = systemAfter(renderTemplate("infoPanel", ...args(lang)), lang, ({ find }) => find(`[data-value="${other.id}"]`).click());
    expectComponentParity(system, container.innerHTML, templateWording(lang));
    expect(container.querySelector("legend > output")).toHaveTextContent(name);
    expect(watch.changed()).toEqual(["aria-checked", "tabindex"]);
  });

  it("saves the model the original design package's button carries, in the preview route's form, and says it is saved", async () => {
    renderClient(<InfoPanel {...infoPanelProps(args(lang))} />, { locale: lang });
    await userEvent.click(screen.getByRole("button", { name: ds.save }));
    const system = savedItemOf(renderTemplate("infoPanel", ...args(lang)));
    const saved = savedList.getSnapshot();
    expect(saved).toHaveLength(1);
    expect(byFile(saved[0])).toEqual(byFile({ ...system, href: "#" }));
    expect(saved[0]?.image).toMatch(SERVED_IMAGE);
    expect(system.sel).toBe(localize(documented.name, lang));
    expect(screen.getByRole("button", { name: ds.saved })).toHaveAttribute("aria-pressed", "true");
  });
});
