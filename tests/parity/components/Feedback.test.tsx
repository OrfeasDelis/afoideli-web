// The static part of Feedback (components/ui/Feedback) against the markup the original's Feedback preview writes: the
// error summary, a confirmation, the demo status, the unknown-availability notice and an inline field error. The
// preview's sixth state, the toast, comes with its behaviour (components/ui/Toast) and is compared in Toast.test.tsx.
// The preview is written in Greek; in English it reads through the register (wording.ts), and the strings a page
// passes come from messages, as on the site. No colour or font literal appears here: npm run verify scans this file
// too.
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { AvailabilityNotice, ErrorSummary, FieldError, Notice } from "@/components/ui/Feedback";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  previewWording,
  renderReact,
  renderTemplate,
  systemWord,
  templateWording,
  type Lang,
} from "../component-parity.ts";

/** The preview's own sentences for a confirmation and a demo status: no dictionary string, so the same in English. */
const PREVIEW_COPY = {
  received: "Το αίτημά σας καταχωρίστηκε.",
  reply: "Θα σας απαντήσουμε στο email που δηλώσατε.",
  demo: "Σε κανονική λειτουργία θα λαμβάνατε επιβεβαίωση στο email σας.",
} as const;

/** The toast: a live region with its behaviour (components/ui/Toast); Toast.test.tsx compares this cell. */
const TOAST_CELL = ["Toast · added to list (polite live region, 2.6s)"];

interface Case {
  readonly label: string;
  readonly element: ReactElement;
}

function cases(lang: Lang): readonly Case[] {
  const form = MESSAGES[lang].tpl.enquiryForm;
  return [
    {
      label: "Error summary · red border, icon and words (never colour alone)",
      element: <ErrorSummary errors={[{ href: "#", message: form.errorEmail }, { href: "#", message: form.errorConsent }]} />,
    },
    {
      label: "Confirmation · blue-teal, check icon",
      element: <Notice tone="success" title={PREVIEW_COPY.received}><p>{PREVIEW_COPY.reply}</p></Notice>,
    },
    {
      label: "Demo status · used in this draft wherever an action would send data",
      element: <Notice title={form.demoResult}><p>{PREVIEW_COPY.demo}</p></Notice>,
    },
    { label: "Unknown availability · neutral, not an error", element: <AvailabilityNotice /> },
    {
      label: "Inline field error",
      element: (
        <div className="ad-field">
          <label className="ad-field__label" htmlFor="fx">{form.email}</label>
          <input className="ad-input" id="fx" type="email" defaultValue="orfeas@" aria-invalid="true" aria-describedby="fx-e" />
          <FieldError id="fx-e" message={form.errorEmail} />
        </div>
      ),
    },
  ];
}

describe("the Feedback preview", () => {
  it("is covered state by state, the toast in Toast.test.tsx", () => {
    expect(previewCells("Feedback").map((cell) => cell.label)).toEqual([...cases("el").map((item) => item.label), ...TOAST_CELL]);
  });
});

describe.each(LANGS)("Feedback in %s", (lang) => {
  it.each(cases(lang))("$label has the preview's markup", ({ label, element }) => {
    expectComponentParity(previewCell(previewCells("Feedback"), label).html, renderReact(element, { locale: lang }), previewWording(lang));
  });

  it("states availability in the brand book's words, without the original design package's lead-time promise", () => {
    const notice = renderReact(<AvailabilityNotice />, { locale: lang });
    expect(notice).toContain(MESSAGES[lang].ds.availability);
    expect(notice).not.toContain(systemWord(lang, "availability"));
  });
});

/** The parts of tpl.enquiryForm's first markup that the selector finds. */
function formParts(lang: Lang, selector: string): readonly Element[] {
  const form = renderTemplate("enquiryForm", ...fixtureArgs("enquiryForm", lang, "information, nothing attached, the default title"));
  return [...JSDOM.fragment(form).querySelectorAll(selector)];
}

describe.each(LANGS)("Feedback in the enquiry form's first state, in %s", (lang) => {
  const form = MESSAGES[lang].tpl.enquiryForm;

  it("is the error summary, hidden and focusable from script, before a failed submit lists its problems", () => {
    const [summary] = formParts(lang, ".ad-notice--error");
    const react = renderReact(<ErrorSummary errors={[]} hidden tabIndex={-1} />, { locale: lang });
    expectComponentParity(summary?.outerHTML ?? "", react, templateWording(lang));
  });

  it("is the demo result, a hidden status region, before a valid submit has waited", () => {
    const [result] = formParts(lang, ".ad-notice--success");
    const react = renderReact(
      <Notice tone="success" title={form.demoResult} role="status" hidden>
        <p />
      </Notice>,
      { locale: lang },
    );
    expectComponentParity(result?.outerHTML ?? "", react, templateWording(lang));
  });

  it("is each field's error line, hidden and empty until the field is checked", () => {
    // Name, email, phone, project area, message and the consent box: tpl.enquiryForm writes a line under each.
    const errors = formParts(lang, ".ad-field__error");
    expect(errors.length).toBe(6);
    for (const error of errors) {
      const react = renderReact(<FieldError id={error.id} message="" hidden />, { locale: lang });
      expectComponentParity(error.outerHTML, react, templateWording(lang));
    }
  });
});
