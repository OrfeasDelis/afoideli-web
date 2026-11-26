// The toast's first markup (components/ui/Toast) against the original's tpl.toast, in both languages: the original's
// empty, hidden .ad-toast, inside the polite live region that the site keeps on a wrapper, so that the first message
// is announced (withToastRegion). Then the inline toast of the previews: the Feedback preview's toast cell and the
// Shortlist preview's confirmation. The toast once a message arrives is compared with the original's own behaviour in
// tests/behaviour/toast-port.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { InlineToast, Toast } from "@/components/ui/Toast";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
} from "../component-parity.ts";
import { withToastRegion } from "../site-markup.ts";

describe.each(LANGS)("Toast in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.toast(lang))("has tpl.toast's markup inside the site's live region: $label", ({ args }) => {
    expectComponentParity(withToastRegion(renderTemplate("toast", ...args)), renderReact(<Toast />, { locale: lang }));
  });

  it("renders no message and no other element on the server", () => {
    expect(renderReact(<Toast />, { locale: lang })).toBe(
      '<div role="status" aria-live="polite"><div class="ad-toast" hidden=""></div></div>',
    );
  });
});

describe("the inline toast of the previews (Greek, as the previews are written)", () => {
  it("has the Feedback preview's toast cell", () => {
    const cell = previewCell(previewCells("Feedback"), "Toast · added to list (polite live region, 2.6s)");
    const element = <InlineToast text={`${MESSAGES.el.ds.addedToast}: Pierre Vive`} />;
    expectComponentParity(cell.html, renderReact(element, { locale: "el" }));
  });

  it("has the Shortlist preview's confirmation", () => {
    const toasts = [...JSDOM.fragment(renderPreview("Shortlist")).querySelectorAll(".ad-toast--inline")];
    expect(toasts).toHaveLength(1);
    const element = <InlineToast text={`${MESSAGES.el.ds.addedToast}: Dave Cabinet Highline`} />;
    expectComponentParity(toasts[0]?.outerHTML ?? "", renderReact(element, { locale: "el" }));
  });
});

describe("withToastRegion", () => {
  it("moves the original design package's live region from .ad-toast onto a wrapper, and changes nothing else", () => {
    expect(withToastRegion('<div class="ad-toast" role="status" aria-live="polite" hidden data-ad-toast></div>')).toBe(
      '<div role="status" aria-live="polite"><div class="ad-toast" hidden="" data-ad-toast=""></div></div>',
    );
  });

  it("refuses anything but the one toast carrying the original design package's live region", () => {
    expect(() => withToastRegion('<div class="ad-toast" hidden></div>')).toThrow(/role="status"/);
    expect(() => withToastRegion('<p class="ad-toast" role="status" aria-live="polite"></p><p></p>')).toThrow(/one \.ad-toast/);
    expect(() => withToastRegion('<div class="ad-notice" role="status" aria-live="polite"></div>')).toThrow(/one \.ad-toast/);
  });
});
