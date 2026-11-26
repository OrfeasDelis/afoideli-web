// FormatRows (components/ui/RangeExplorer/FormatRows.tsx) against the original's tpl.formatRows, the range explorer's
// size list, which the range selector and the product's formats list reuse: one row per size of the chosen surface,
// «120×280 cm · 6 mm», its badges and the chosen colour's code, in both languages. The fixtures, then rows built to
// stress it: a decimal thickness, both badges on one row, a row without the colour's code, a size the template
// escapes. The anti-slip badge is named as the record names it, here the original's «Grip» (FormatMatrix's adapter).
// No colour or font literal appears here: npm run verify scans this file too.
import { describe, it } from "vitest";
import { FormatRows } from "@/components/ui/RangeExplorer";
import { expectTemplateParity, LANGS, TEMPLATE_FIXTURES, type Lang, type TemplateCall } from "../component-parity.ts";
import { formatRowsProps } from "@/components/ds-preview/demo/props/range-explorer";

const STRESSED = {
  formats: {
    stress: [
      { format: "[Δοκιμή] Εξάγωνο 22×20 & <R11>", thickness: 8.5, codes: { c: "[Δοκιμή] K-1" }, grip: true, label: "2.0" },
      { format: "60×120", thickness: 20, codes: {}, grip: false, label: "2.0" },
      { format: "Modulo 80 (50×80 + 30×80)", thickness: 9, codes: { c: "[Δοκιμή] K-2" }, grip: true },
    ],
  },
};

const stressCalls = (lang: Lang): readonly TemplateCall[] => [
  { label: "a decimal thickness, both badges, a missing code, escaped sizes", args: [STRESSED, "c", "stress", lang] },
  { label: "a surface with no rows", args: [STRESSED, "c", "none", lang] },
];

describe.each(LANGS)("FormatRows in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.formatRows(lang), ...stressCalls(lang)])("has tpl.formatRows' markup: $label", ({ args }) => {
    expectTemplateParity("formatRows", args, <FormatRows {...formatRowsProps(args)} />, lang);
  });
});
