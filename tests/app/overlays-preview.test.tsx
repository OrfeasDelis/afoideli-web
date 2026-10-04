// Step 1.9: the overlays page of the preview route (components/ds-preview/OverlaysPreview.tsx) as the server renders it,
// in both languages: a page as the layout will compose it (SITE_PLAN.md 3.3), with the header, the page's main and the
// drawers the header opens, so that the end-to-end tests open each ported overlay from its real button and prove it
// stays fixed to the window on a scrolled page (tests/e2e/overlays.spec.ts). The main holds a filtered listing of two
// collection cards, whose phone sheet is the fourth drawer, and a model card, each card with its save toggle, which
// raises the layout's toast. Every drawer is closed and modal, as on a page. No colour or font literal appears here:
// npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { OverlaysPreview } from "../../components/ds-preview/OverlaysPreview.tsx";
import { OVERLAY_IDS } from "../../components/ds-preview/overlays-data.ts";
import { routing } from "../../i18n/routing.ts";
import { MESSAGES, renderReact } from "../parity/render-react.tsx";

describe.each(routing.locales)("the overlays page in %s", (locale) => {
  const { ds } = MESSAGES[locale];
  const page = (): DocumentFragment => JSDOM.fragment(renderReact(<OverlaysPreview locale={locale} />, { locale }));

  it("is the header, the page's main, then the mobile navigation, the search drawer and the saved list", () => {
    const parts = [...page().children].map((element) => (element.id ? `${element.localName}#${element.id}` : element.localName));
    expect(parts).toEqual(["header", "main#main", `div#${OVERLAY_IDS.drawerId}`, `div#${OVERLAY_IDS.searchId}`, `div#${OVERLAY_IDS.listId}`]);
  });

  it("renders every ported drawer closed and modal, the filter sheet rising from the bottom inside the listing", () => {
    const fragment = page();
    const drawers = [...fragment.querySelectorAll(".ad-drawer")];
    expect(drawers).toHaveLength(4);
    for (const drawer of drawers) {
      expect(drawer.getAttribute("role")).toBe("dialog");
      expect(drawer.getAttribute("aria-modal")).toBe("true");
      expect(drawer.hasAttribute("hidden")).toBe(true);
      expect(drawer.classList.contains("ad-drawer--inline")).toBe(false);
    }
    expect(fragment.querySelector("main .ad-drawer.ad-drawer--bottom")?.getAttribute("aria-label")).toBe(ds.filters);
  });

  it("gives the header the buttons that open the drawers: the search button enabled, the menu closed, the count at 0", () => {
    const header = page().querySelector("header.ad-header");
    const button = (name: string): Element | null | undefined => header?.querySelector(`button[aria-label="${name}"]`);
    expect(button(ds.search)?.hasAttribute("disabled")).toBe(false);
    expect(button(ds.menu)?.getAttribute("aria-expanded")).toBe("false");
    expect(button(ds.shortlist)?.querySelector(".ad-count")?.getAttribute("data-count")).toBe("0");
  });

  it("lists two collection cards to filter and a model card, each with its save toggle, unsaved", () => {
    const main = page().querySelector("main#main");
    const toggles = [...(main?.querySelectorAll(".ad-card .ad-savebtn") ?? [])];
    expect(main?.querySelectorAll(".ad-grid--collections > .ad-card--collection")).toHaveLength(2);
    expect(main?.querySelectorAll(".ad-grid--models > .ad-card--model")).toHaveLength(1);
    expect(toggles.map((toggle) => toggle.getAttribute("aria-label"))).toEqual([
      `${ds.save}: Kore`,
      `${ds.save}: SensiTerre`,
      `${ds.save}: Dave Cabinet Highline`,
    ]);
    expect(toggles.map((toggle) => toggle.getAttribute("aria-pressed"))).toEqual(["false", "false", "false"]);
  });
});
