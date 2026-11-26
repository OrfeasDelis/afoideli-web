// SavedCount (components/ui/SavedCount), the saved list's count, against the counts the original writes, in both
// languages: the badge on the header's saved-list button (tpl.header, nothing saved) and the count in the saved-list
// drawer's title (tpl.shortlistDrawer). The server never knows the list, which is read after the page loads, so the
// first count is 0, and the stylesheet hides the header's badge through data-count="0". The count after saving is
// compared in tests/behaviour/save-toggle.test.tsx. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { SavedCount } from "@/components/ui/SavedCount";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  renderReact,
  renderTemplate,
  type TemplateName,
} from "../component-parity.ts";

/** The one count a template writes ([data-ad-count], the hook bundle.js updates). */
function countOf(template: TemplateName, args: readonly unknown[]): string {
  const counts = [...JSDOM.fragment(renderTemplate(template, ...args)).querySelectorAll("[data-ad-count]")];
  expect(counts).toHaveLength(1);
  return counts[0]?.outerHTML ?? "";
}

describe.each(LANGS)("SavedCount in %s", (lang) => {
  it("renders the header badge's first count, 0, as tpl.header with nothing saved", () => {
    const system = countOf("header", fixtureArgs("header", lang, "company current, nothing saved"));
    expectComponentParity(system, renderReact(<SavedCount className="ad-count" />, { locale: lang }));
  });

  it("renders the saved-list title's first count, 0, as tpl.shortlistDrawer", () => {
    const system = countOf("shortlistDrawer", fixtureArgs("shortlistDrawer", lang, "closed"));
    expectComponentParity(system, renderReact(<SavedCount />, { locale: lang }));
  });
});
