// BackLink (components/ui/BackLink) against the original's tpl.backlink, in both languages: the demo's two calls (to
// the category with its sub-category as a caption, to the category alone), then a long Greek name that wraps, a long
// caption, an empty caption, which the template leaves out, and characters the template escapes. No colour or font
// literal appears here: npm run verify scans this file too.
import { describe, it } from "vitest";
import { BackLink } from "@/components/ui/BackLink";
import { expectTemplateParity, LANGS, TEMPLATE_FIXTURES, type TemplateCall } from "../component-parity.ts";
import { backLinkProps } from "@/components/ds-preview/demo/props/back-link";

const STRESS: readonly TemplateCall[] = [
  { label: "a long Greek name that wraps", args: ["Συλλογή με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης"] },
  {
    label: "a long Greek name with a long caption",
    args: ["Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά", "Όψη φυσικής πέτρας για δάπεδα, τοίχους και εξωτερικούς χώρους"],
  },
  { label: "an empty caption, which the template leaves out", args: ["Πλακάκια", ""] },
  { label: "characters the template escapes", args: ["Kore & More «Β» <2026>", "\"σειρά\" 'Β'"] },
];

describe.each(LANGS)("BackLink in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.backlink(lang), ...STRESS])("has tpl.backlink's markup: $label", ({ args }) => {
    expectTemplateParity("backlink", args, <BackLink {...backLinkProps(args)} />, lang);
  });
});
