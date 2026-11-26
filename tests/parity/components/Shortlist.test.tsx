// The saved-list drawer's first markup (components/ui/Shortlist), as the server renders it and hydration finds it,
// against the original's tpl.shortlistDrawer as AfoiDeli.init leaves it with nothing saved, in both languages: open in
// its preview form and closed. The server never knows the saved list, which is read after the page loads, so the
// first list is the empty state and the title's count is 0. The site's difference is named where it is made:
// «Αίτημα για τις επιλογές» is a link to the Contact page's form where the original writes a button for its behaviour
// (withEnquiryLinks). The list once items are saved, removing them and the drawer's keyboard are compared in
// tests/behaviour/shortlist.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SHORTLIST_THUMBNAIL_SIZE, Shortlist } from "@/components/ui/Shortlist";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  renderReact,
  TEMPLATE_FIXTURES,
  templateWording,
  withEnquiryLinks,
} from "../component-parity.ts";
import { ENQUIRY_HREF, shortlistProps } from "@/components/ds-preview/demo/props/shortlist";
import { systemShortlist } from "../props/shortlist.ts";

const SHORTLIST_CSS = join(import.meta.dirname, "..", "..", "..", "styles", "components", "shortlist.css");

/** The original's button that sends the saved list to the enquiry form. */
const SEND_LIST = '[data-ad-enquire="list"]';

/** The declarations the site's stylesheet gives a saved item's image, as one rule's text. */
function thumbnailRule(): string {
  const rule = /^\.ad-shortlist__item img,\s*\.ad-shortlist__thumb \{[^}]*\}/mu.exec(readFileSync(SHORTLIST_CSS, "utf8"))?.[0];
  if (rule === undefined) throw new Error("styles/components/shortlist.css has no rule for a saved item's image");
  return rule;
}

describe.each(LANGS)("Shortlist in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it.each(TEMPLATE_FIXTURES.shortlistDrawer(lang))("has the original design package's drawer first, with nothing saved: $label", ({ args }) => {
    const system = withEnquiryLinks(systemShortlist(args), SEND_LIST, ENQUIRY_HREF);
    const html = renderReact(<Shortlist {...shortlistProps(args)} />, { locale: lang });
    expectComponentParity(system, html, templateWording(lang));
    expect(html).toContain(ds.listEmpty);
  });
});

describe("a saved item's thumbnail", () => {
  it("is requested at the size the site's stylesheet draws it", () => {
    const rule = thumbnailRule();
    expect(rule).toContain(`width: ${SHORTLIST_THUMBNAIL_SIZE}px;`);
    expect(rule).toContain(`height: ${SHORTLIST_THUMBNAIL_SIZE}px;`);
  });
});
