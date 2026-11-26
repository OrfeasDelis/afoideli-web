// @vitest-environment jsdom
// SwatchGroup's behaviour (components/ui/Swatch), from the keyboard table of the original design package's
// accessibility document («Swatch groups: role="radiogroup" with roving tabindex: Tab enters, arrow keys move and
// select») and its Swatch README (the legend repeats the choice; past the maximum, options wait behind
// «Εμφάνιση όλων (n)»). After each click or key the group has the original's markup after the same click or key, with
// bundle.js's own behaviour (systemAfter), and only aria-*, tabindex and hidden changed. The site differs in three
// places: the tab stop never waits on a radio Tab cannot reach, where the original's lets Tab pass the whole group; an
// arrow key on «Εμφάνιση όλων» chooses nothing, where the original's chooses an option; and the rest's display:
// contents is written from the start, so that hidden alone carries its state. No colour or font literal appears here:
// npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JSDOM } from "jsdom";
import { useState, type ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SwatchGroup, type SwatchOption } from "@/components/ui/Swatch";
import {
  byId,
  demo,
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  renderTemplate,
  required,
  TestIntlProvider,
  systemAfter,
  templateWording,
  withRestAsContents,
  type Lang,
  type SystemPage,
} from "../parity/component-parity.ts";
import { swatchGroupProps } from "@/components/ds-preview/demo/props/swatch";
import { renderClient } from "./render-client.tsx";
import { watchAttributes } from "./state-changes.ts";

const pierreVive = byId(demo.collections, "pierre-vive", "collection");
const giant = byId(demo.collections, "giant", "collection");
const [loire, orval, morvan] = pierreVive.colours;
const trace = {
  id: "trace",
  name: "Trace",
  swatch: required(pierreVive.material?.loire.trace.swatch, "pierre-vive material loire trace"),
  status: "unavailable",
};

/** Pierre Vive's colours on Noble, large, Orval chosen: four options. */
const colours = (lang: Lang): readonly unknown[] =>
  fixtureArgs("swatchGroup", lang, "Pierre Vive's colours on Noble, large, Orval selected");
/** Giant's eight textures, six shown, the first chosen: two wait behind «Εμφάνιση όλων (8)». */
const textures = (lang: Lang): readonly unknown[] =>
  fixtureArgs("swatchGroup", lang, "Giant: eight textures, the first six visible");
/** Four colours with Trace, unavailable, second. */
const withUnavailable = (lang: Lang): readonly unknown[] => [[loire, trace, orval, morvan], { lang, checked: loire.id }];

function renderGroup(args: readonly unknown[], lang: Lang): HTMLElement {
  return renderClient(<SwatchGroup {...swatchGroupProps(args)} />, { locale: lang }).container;
}

/** The original's group after the same action, with bundle.js's behaviour. */
function systemGroup(args: readonly unknown[], lang: Lang, action: (page: SystemPage) => void): string {
  return systemAfter(renderTemplate("swatchGroup", ...args), lang, action);
}

function radio(name: string): HTMLElement {
  return screen.getByRole("radio", { name, hidden: true });
}

function chosen(): readonly string[] {
  return screen.getAllByRole("radio", { hidden: true }).filter((item) => item.getAttribute("aria-checked") === "true").map((item) => item.textContent ?? "");
}

function showAll(lang: Lang, count: number): HTMLElement {
  return screen.getByRole("button", { name: MESSAGES[lang].tpl.swatchGroup.showAll.replace("{count}", String(count)) });
}

const ARROWS = ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft"] as const;

afterEach(cleanup);

describe.each(LANGS)("SwatchGroup in %s", (lang) => {
  it("chooses an option on click, as the original design package's click does, and the legend repeats it", async () => {
    const container = renderGroup(colours(lang), lang);
    const watch = watchAttributes(container);
    await userEvent.click(radio(morvan.name));
    expectComponentParity(systemGroup(colours(lang), lang, ({ find }) => find('[data-value="morvan"]').click()), container.innerHTML, templateWording(lang));
    expect(container.querySelector("legend > output")).toHaveTextContent(morvan.name);
    expect(screen.getByRole("radiogroup")).toHaveAccessibleName(`${MESSAGES[lang].ds.colour} ${morvan.name}`);
    expect(watch.changed()).toEqual(["aria-checked", "tabindex"]);
  });

  it("moves and chooses with the arrow keys, wrapping, as the original design package's keys do", async () => {
    const user = userEvent.setup();
    const container = renderGroup(colours(lang), lang);
    const watch = watchAttributes(container);
    radio(orval.name).focus();
    await user.keyboard(ARROWS.map((key) => `{${key}}`).join(""));
    expect(radio(loire.name)).toHaveFocus();
    const system = systemGroup(colours(lang), lang, ({ find, press }) => {
      find('[data-value="orval"]').focus();
      ARROWS.forEach(press);
    });
    expectComponentParity(system, container.innerHTML, templateWording(lang));
    expect(watch.changed()).toEqual(["aria-checked", "tabindex"]);
  });

  it("passes over an unavailable option with the arrow keys and leaves it unchosen on click, as the original design package does", async () => {
    const user = userEvent.setup();
    const container = renderGroup(withUnavailable(lang), lang);
    radio(loire.name).focus();
    await user.keyboard("{ArrowRight}");
    expect(radio(orval.name)).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: new RegExp(`^${trace.name}`), hidden: true }));
    expect(chosen()).toEqual([orval.name]);
    const system = systemGroup(withUnavailable(lang), lang, ({ find, press }) => {
      find('[data-value="loire"]').focus();
      press("ArrowRight");
      find('[data-value="trace"]').click();
    });
    expectComponentParity(system, container.innerHTML, templateWording(lang));
  });

  it("shows and hides the rest with «Εμφάνιση όλων», as the original design package's button does, through hidden and aria-expanded", async () => {
    const container = renderGroup(textures(lang), lang);
    const watch = watchAttributes(container);
    const more = showAll(lang, 8);
    const rest = container.querySelector(".ad-swatches__rest");
    const click = ({ find }: SystemPage): void => find("[data-ad-showrest]").click();

    await userEvent.click(more);
    expect(rest).not.toHaveAttribute("hidden");
    expect(more).toHaveAttribute("aria-expanded", "true");
    expectComponentParity(systemGroup(textures(lang), lang, click), container.innerHTML, templateWording(lang));

    await userEvent.click(more);
    expect(rest).toHaveAttribute("hidden");
    expect(more).toHaveAttribute("aria-expanded", "false");
    const system = systemGroup(textures(lang), lang, (page) => [page, page].forEach(click));
    expectComponentParity(withRestAsContents(system), container.innerHTML, templateWording(lang));
    expect(watch.changed()).toEqual(["aria-expanded", "hidden"]);
  });

  it("chooses nothing on an arrow key at «Εμφάνιση όλων», where the original design package's keys choose the next option", async () => {
    const user = userEvent.setup();
    renderGroup(textures(lang), lang);
    const more = showAll(lang, 8);
    const [first, second] = giant.colours;
    more.focus();
    await user.keyboard("{ArrowRight}{ArrowLeft}{End}");
    expect(more).toHaveFocus();
    expect(chosen()).toEqual([first.name]);
    expect(fireEvent.keyDown(more, { key: "ArrowRight" })).toBe(true);
    const system = systemGroup(textures(lang), lang, ({ find, press }) => {
      find("[data-ad-showrest]").focus();
      press("ArrowRight");
    });
    expect(JSDOM.fragment(system).querySelector('[aria-checked="true"]')?.getAttribute("data-value")).toBe(second.id);
  });
});

describe("SwatchGroup", () => {
  const before = "[Δοκιμή] πριν από την ομάδα";

  it("is entered with Tab at the chosen option; Space and Enter choose the focused option; Home and End reach the ends", async () => {
    const user = userEvent.setup();
    renderClient(
      <>
        <button type="button">{before}</button>
        <SwatchGroup {...swatchGroupProps(colours("el"))} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: before }));
    await user.tab();
    expect(radio(orval.name)).toHaveFocus();
    radio(loire.name).focus();
    await user.keyboard(" ");
    expect(chosen()).toEqual([loire.name]);
    radio(morvan.name).focus();
    await user.keyboard("{Enter}");
    expect(chosen()).toEqual([morvan.name]);
    await user.keyboard("{End}");
    expect(chosen()).toEqual([pierreVive.colours[3].name]);
    await user.keyboard("{Home}");
    expect(chosen()).toEqual([loire.name]);
    await user.tab();
    expect(document.activeElement?.getAttribute("role")).not.toBe("radio");
  });

  it("is entered at the first option shown while the chosen one waits in the rest, and at the chosen one once shown", async () => {
    const user = userEvent.setup();
    const args = [giant.colours, { lang: "el", max: 3, checked: "essence-ambre" }];
    renderClient(
      <>
        <button type="button">{before}</button>
        <SwatchGroup {...swatchGroupProps(args)} />
      </>,
    );
    const [first] = giant.colours;
    const waiting = radio("Essence Ambre");
    expect(waiting).toHaveAttribute("aria-checked", "true");
    expect(radio(first.name)).toHaveAttribute("tabindex", "0");
    await user.click(screen.getByRole("button", { name: before }));
    await user.tab();
    expect(radio(first.name)).toHaveFocus();

    await user.click(showAll("el", 8));
    expect(waiting).toHaveAttribute("tabindex", "0");
    await user.click(screen.getByRole("button", { name: before }));
    await user.tab();
    expect(waiting).toHaveFocus();
  });

  it("lets a client parent hold the choice, as the range selector holds its colour", async () => {
    const user = userEvent.setup();
    const changes = vi.fn();
    function Parent(): ReactElement {
      const [value, setValue] = useState<string | null>(orval.id);
      const choose = (next: string): void => {
        changes(next);
        setValue(next);
      };
      return <SwatchGroup {...swatchGroupProps(colours("el"))} value={value} onValueChange={choose} />;
    }
    renderClient(<Parent />);
    await user.click(radio(morvan.name));
    radio(morvan.name).focus();
    await user.keyboard("{ArrowRight}");
    expect(chosen()).toEqual([pierreVive.colours[3].name]);
    expect(changes.mock.calls).toEqual([[morvan.id], [pierreVive.colours[3].id]]);
  });

  it("loads its chips at once and at their own width, as the original design package does, and lazily at a slot's width when given one", () => {
    const own = renderClient(<SwatchGroup {...swatchGroupProps(colours("el"))} />).container.querySelectorAll(".ad-swatch img");
    expect(own.length).toBeGreaterThan(0);
    for (const image of own) {
      expect(image).toHaveAttribute("loading", "eager");
      expect(image).not.toHaveAttribute("sizes");
    }
    cleanup();
    const slot = "(max-width: 480px) 50vw, 216px";
    const lazy = renderClient(<SwatchGroup {...swatchGroupProps(colours("el"))} imageSizes={slot} />).container.querySelectorAll(".ad-swatch img");
    expect(lazy.length).toBe(own.length);
    for (const image of lazy) {
      expect(image).toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("sizes", slot);
    }
  });

  it("lists options without material images by name, in the original design package's segmented control, with their notes", async () => {
    const user = userEvent.setup();
    const { ds, tpl } = MESSAGES.el;
    const options: readonly SwatchOption[] = [
      { value: "black", name: "Black matt", swatch: null },
      { value: "gold", name: "Matt British Gold PVD", swatch: null, status: "unavailable" },
      { value: "chrome", name: "Chrome", swatch: null },
      { value: "other", name: "[Δοκιμή] Άλλο φινίρισμα", swatch: null, status: "unknown" },
    ];
    const { container } = renderClient(<SwatchGroup legend="[Δοκιμή] Φινίρισμα" options={options} />);
    expect(screen.getByRole("radiogroup")).toHaveClass("ad-segmented");
    expect(container.querySelector("img, .ad-swatch, .ad-swatch__chip")).toBeNull();
    expect(radio(`Matt British Gold PVD · ${tpl.swatch.unavailable}`)).toHaveAttribute("aria-disabled", "true");
    // The unavailable option shows its name only; its reason is stated once under the group, not repeated on each.
    expect(radio(`Matt British Gold PVD · ${tpl.swatch.unavailable}`)).toHaveTextContent(/^Matt British Gold PVD$/);
    expect(container.querySelectorAll(".ad-optiongroup__note")).toHaveLength(1);
    expect(container.querySelector(".ad-optiongroup__note")).toHaveTextContent(tpl.swatch.unavailable);
    expect(chosen()).toEqual(["Black matt"]);
    radio("Black matt").focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(chosen()).toEqual([`[Δοκιμή] Άλλο φινίρισμα · ${ds.onRequest}`]);
    expect(container.querySelector("legend > output")).toHaveTextContent("[Δοκιμή] Άλλο φινίρισμα");
    await user.keyboard("{ArrowRight}");
    expect(chosen()).toEqual(["Black matt"]);
  });

  it("hydrates the server's markup without a mismatch, then moves the tab stop off the chosen option in the rest", async () => {
    const page = (
      <TestIntlProvider locale="el">
        <SwatchGroup {...swatchGroupProps([giant.colours, { lang: "el", max: 3, checked: "essence-ambre" }])} />
      </TestIntlProvider>
    );
    const html = renderToString(page);
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const waiting = container.querySelector('[role="radio"][tabindex="0"]');
    expect(waiting?.closest("[hidden]")).not.toBeNull();
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(recoverable).not.toHaveBeenCalled();
    expect(waiting).toHaveAttribute("tabindex", "-1");
    expect(waiting).toHaveAttribute("aria-checked", "true");
    expect(container.querySelector('[role="radio"]')).toHaveAttribute("tabindex", "0");
    act(() => root?.unmount());
    container.remove();
  });
});
