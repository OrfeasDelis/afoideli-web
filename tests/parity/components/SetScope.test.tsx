// SetScope (components/ui/SetScope) against the original's tpl.scope, in both languages: the preview's two scopes
// (Dave Cabinet Highline's, from the Kronos journal; a faucet's structure as a labelled template written in Greek
// only), then a scope with every group empty, and one with only a group sold separately, whose long Greek item holds
// characters the template escapes. A group the source does not fill is left out, never written as
// «δεν περιλαμβάνεται»: a fact the source does not state stays off the page. The notice under the preview's faucet is
// the preview's own note, not part of tpl.scope. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { SetScope } from "@/components/ui/SetScope";
import {
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderPreview,
  renderTemplate,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { scopeProps } from "@/components/ds-preview/demo/props/scope";

const stressCalls = (lang: Lang): readonly TemplateCall[] => [
  { label: "every group empty: the frame alone", args: [{ included: [], separate: [], shown: [] }, { lang }] },
  {
    label: "only a group sold separately, a long Greek item the template escapes",
    args: [
      {
        included: [],
        separate: [
          {
            el: "[Εντοιχιζόμενο σώμα με θερμοστατική βαλβίδα & διακόπτη ροής: απαιτείται, με κωδικό <κατά τον κατασκευαστή>]",
            en: "[Concealed body with a thermostatic valve & flow switch: required, with a code <as the manufacturer gives it>]",
          },
        ],
        shown: [],
      },
      { lang },
    ],
  },
];

describe.each(LANGS)("SetScope in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.scope(lang), ...stressCalls(lang)])("has tpl.scope's markup: $label", ({ args }) => {
    expectTemplateParity("scope", args, <SetScope {...scopeProps(args)} />, lang);
  });
});

describe("the SetScope preview", () => {
  it("calls tpl.scope only as the fixtures do, both in Greek", () => {
    const scopes = [...JSDOM.fragment(renderPreview("SetScope")).querySelectorAll(".ad-scope")];
    const calls = TEMPLATE_FIXTURES.scope("el");
    expect(scopes).toHaveLength(calls.length);
    scopes.forEach((scope, index) => expectComponentParity(scope.outerHTML, renderTemplate("scope", ...calls[index].args)));
  });
});
