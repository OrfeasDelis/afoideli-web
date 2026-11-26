// Eyebrow (components/ui/Eyebrow) against the original's tpl.eyebrow, in both languages: the editorial eyebrow of the
// demo, then a long Greek line with characters the template escapes. No colour or font literal appears here: npm run
// verify scans this file too.
import { describe, it } from "vitest";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { expectTemplateParity, LANGS, TEMPLATE_FIXTURES, type TemplateCall } from "../component-parity.ts";
import { eyebrowProps } from "../props/eyebrow.ts";

const STRESS: readonly TemplateCall[] = [
  { label: "a long Greek line that wraps", args: ["Πλακάκια, είδη υγιεινής και έπιπλα μπάνιου για κατοικίες, ξενοδοχεία και επαγγελματικούς χώρους"] },
  { label: "characters the template escapes", args: ["Kore & More: «Η τέχνη της κατασκευής» <2026> \"σειρά\" 'Β'"] },
];

describe.each(LANGS)("Eyebrow in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.eyebrow(lang), ...STRESS])("has tpl.eyebrow's markup: $label", ({ args }) => {
    expectTemplateParity("eyebrow", args, <Eyebrow {...eyebrowProps(args)} />, lang);
  });
});
