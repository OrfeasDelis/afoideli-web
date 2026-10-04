// @vitest-environment jsdom
// Step 1.9: InfoPanel with its client parts, the finish group and the save toggle. Choosing the other finish leaves
// the panel as the system's click leaves it (systemAfter): the choice moves, with its tab stop, and the legend repeats
// it; nothing else changes. Saving saves the item the system's button carries in data-ad-save, plus the model's page,
// and turns the button's words to «Στη λίστα επιλογών». No colour or font literal appears here: npm run verify scans
// tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { savedList, toastStore } from "@/components/ds/behaviour";
import { InfoPanel } from "@/components/ds/InfoPanel";
import {
  byId,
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
import { infoPanelProps, modelPage } from "../parity/props/info-panel.ts";
import { savedItemOf } from "../parity/props/save-button.ts";
import { renderClient } from "./render-client.tsx";
import { watchAttributes } from "./state-changes.ts";

const highline = byId(demo.models, "highline", "model");
const [documented, other] = required(highline.finishes, "highline finishes");

const args = (lang: Lang): readonly unknown[] => fixtureArgs("infoPanel", lang, "Dave Cabinet Highline");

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

  it("chooses the other finish as the system's panel does, and its legend repeats it", async () => {
    const { container } = renderClient(<InfoPanel {...infoPanelProps(args(lang))} />, { locale: lang });
    const watch = watchAttributes(container);
    const name = localize(other.name, lang);
    await userEvent.click(screen.getByRole("radio", { name: new RegExp(`^${name}`) }));
    const system = systemAfter(renderTemplate("infoPanel", ...args(lang)), lang, ({ find }) => find(`[data-value="${other.id}"]`).click());
    expectComponentParity(system, container.innerHTML, templateWording(lang));
    expect(container.querySelector("legend > output")).toHaveTextContent(name);
    expect(watch.changed()).toEqual(["aria-checked", "tabindex"]);
  });

  it("saves the model the system's button carries, with its page, and says it is saved", async () => {
    renderClient(<InfoPanel {...infoPanelProps(args(lang))} />, { locale: lang });
    await userEvent.click(screen.getByRole("button", { name: ds.save }));
    const system = savedItemOf(renderTemplate("infoPanel", ...args(lang)));
    expect(savedList.getSnapshot()).toEqual([{ ...system, href: modelPage(highline.id) }]);
    expect(system.sel).toBe(localize(documented.name, lang));
    expect(screen.getByRole("button", { name: ds.saved })).toHaveAttribute("aria-pressed", "true");
  });
});
