// Step 1.9: EnquiryForm's first markup, as the server renders it and hydration finds it, against tpl.enquiryForm, in
// both languages: the template's fixtures and stress cases (the EnquiryForm preview's live form with its long title, a
// first message and labels with characters the template escapes, a long Greek title and product). The form starts with
// its error summary, field errors and demo result hidden and empty, as the template writes them. Then the site's own
// readings, each changing the system's markup in exactly one named way: the consent line as the site writes it while no
// wording and no privacy page exist (SITE_PLAN.md 3.6 items 3 and 4), a showroom the form does not offer, and a product
// attached twice. Every comparison adds the site's one change to the <form> element itself: it posts (SITE_FORM_METHOD,
// tests/parity/props/enquiry-form.ts). Behaviour is compared in tests/behaviour/enquiry-form.test.tsx. No colour or font
// literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import {
  editMarkup,
  expectComponentParity,
  LANGS,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { SITE_FORM_METHOD } from "../props/enquiry-form.ts";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";

function stress(lang: Lang): readonly TemplateCall[] {
  return [
    {
      label: "the preview's live form: samples, two products, Kolonaki, its long title",
      args: [
        {
          lang,
          type: "samples",
          context: ["Pierre Vive Loire Noble 120×280", "Dave Cabinet Highline"],
          showroom: "kolonaki",
          title: lang === "en" ? "[Test copy] Request for samples and information" : "Αίτημα για δείγματα και πληροφορίες",
        },
      ],
    },
    {
      label: "a project with a first message, and characters the template escapes",
      args: [
        {
          lang,
          type: "project",
          context: ["[Test copy] Kore & More \"Groove\" <5×30> 'Β'"],
          message: "[Test copy] <Kover> & \"Outdoor\" 'kitchen'",
        },
      ],
    },
    {
      label: "a long Greek title and product",
      args: [
        {
          lang,
          title: "[Δοκιμή] Αίτημα για ολόκληρο έργο με πολύ μεγάλο τίτλο που αναδιπλώνεται",
          context: ["Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά και συρτάρι"],
        },
      ],
    },
  ];
}

/** The site's consent line while no wording and no privacy page exist: a labelled placeholder (SITE_PLAN.md 2.10). */
const PLACEHOLDER_CONSENT = {
  el: "[PLACEHOLDER] Συγκατάθεση για τη χρήση των στοιχείων",
  en: "[PLACEHOLDER] Consent to the use of these details",
} as const;

/** The system's form with exactly one element changed by `edit`, which must find it. */
function changed(html: string, selector: string, edit: (element: Element) => void): string {
  return editMarkup(html, (fragment) => {
    const found = [...fragment.querySelectorAll(selector)];
    if (found.length !== 1) throw new Error(`${found.length} elements match ${selector} in the system's form, not one`);
    edit(found[0]);
  });
}

/** The system's form as the site writes it: it posts (SITE_FORM_METHOD, the hardening of 2026-11-19). */
function siteForm(html: string): string {
  return changed(html, "form.ad-form", (form) => form.setAttribute("method", SITE_FORM_METHOD));
}

describe.each(LANGS)("EnquiryForm in %s", (lang) => {
  const calls = [...TEMPLATE_FIXTURES.enquiryForm(lang), ...stress(lang)];

  it.each(calls)("has tpl.enquiryForm's markup first, posting: $label", ({ args }) => {
    const html = renderReact(<EnquiryForm {...enquiryFormProps(args)} />, { locale: lang });
    expectComponentParity(siteForm(renderTemplate("enquiryForm", ...args)), html, templateWording(lang));
  });

  it("writes the site's consent line as its words alone while the site has no privacy page", () => {
    const args = [{ lang, type: "info" }];
    // The consent line is content (SITE_PLAN.md 3.6 item 3); the privacy link is left out (3.6 item 4, section 5).
    const system = changed(renderTemplate("enquiryForm", ...args), ".ad-consent > span", (span) => {
      span.textContent = PLACEHOLDER_CONSENT[lang];
    });
    const element = <EnquiryForm {...enquiryFormProps(args)} consent={[PLACEHOLDER_CONSENT[lang]]} />;
    const html = renderReact(element, { locale: lang });
    expectComponentParity(siteForm(system), html, templateWording(lang));
    expect(html).not.toContain('class="ad-link" href="#"');
  });

  it("chooses «Όποιο εξυπηρετεί» for a showroom it does not offer, where the system chooses none", () => {
    const args = [{ lang, type: "showroom", showroom: "[test] no-such-showroom" }];
    // SITE_PLAN.md 3.9: unknown values are ignored. The system marks no option, so a browser shows the first showroom.
    const system = changed(renderTemplate("enquiryForm", ...args), 'select[name="showroom"] option[value="any"]', (option) => {
      option.setAttribute("selected", "");
    });
    expectComponentParity(siteForm(system), renderReact(<EnquiryForm {...enquiryFormProps(args)} />, { locale: lang }), templateWording(lang));
  });

  it("attaches a product once when the page gives it twice", () => {
    const once = [{ lang, type: "samples", context: ["Pierre Vive Loire Noble", "Kore"] }];
    const props = enquiryFormProps(once);
    const twice = [...(props.context ?? []), ...(props.context ?? [])];
    const html = renderReact(<EnquiryForm {...props} context={twice} />, { locale: lang });
    expectComponentParity(siteForm(renderTemplate("enquiryForm", ...once)), html, templateWording(lang));
  });
});
