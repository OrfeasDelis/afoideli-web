// Step 1.7: the static part of Feedback against the markup the Feedback preview writes: the error summary, a
// confirmation, the demo status, the unknown-availability notice and an inline field error. The preview's sixth
// state, the toast, is a live region that step 1.9 wires. The preview is written in Greek; in English it reads through
// the register (wording.ts), and the strings a page passes come from messages, as on the site. No colour or font
// literal appears here: npm run verify scans this file too.
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { AvailabilityNotice, ErrorSummary, FieldError, Notice } from "@/components/ds/Feedback";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  previewWording,
  renderReact,
  systemWord,
  type Lang,
} from "../component-parity.ts";

/** The preview's own sentences for a confirmation and a demo status: no string of the system's, so the same in English. */
const PREVIEW_COPY = {
  received: "Το αίτημά σας καταχωρίστηκε.",
  reply: "Θα σας απαντήσουμε στο email που δηλώσατε.",
  demo: "Σε κανονική λειτουργία θα λαμβάνατε επιβεβαίωση στο email σας.",
} as const;

/** The toast: a live region, ported with its behaviour in step 1.9. */
const LATER = ["Toast · added to list (polite live region, 2.6s)"];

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
  it("is covered state by state, the toast of step 1.9 apart", () => {
    expect(previewCells("Feedback").map((cell) => cell.label)).toEqual([...cases("el").map((item) => item.label), ...LATER]);
  });
});

describe.each(LANGS)("Feedback in %s", (lang) => {
  it.each(cases(lang))("$label has the preview's markup", ({ label, element }) => {
    expectComponentParity(previewCell(previewCells("Feedback"), label).html, renderReact(element, { locale: lang }), previewWording(lang));
  });

  it("states availability in the brand book's words, without the system's lead-time promise", () => {
    const notice = renderReact(<AvailabilityNotice />, { locale: lang });
    expect(notice).toContain(MESSAGES[lang].ds.availability);
    expect(notice).not.toContain(systemWord(lang, "availability"));
  });
});
