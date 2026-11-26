// SectionHead (components/ui/SectionHead) against the section heads the original's bundle.js renders, in both
// languages. The original has no template for it, so every head its page recipes render is compared (the proof
// collection, model and kitchen pages: their sections' heads and their enquiry bands'), then heads written with the
// recipes' own helper: a long Greek eyebrow and heading, characters the helper escapes, and a sentence under the
// heading. The recipes space a section's head with an inline style that the site carries on .site-sechead, so the
// comparison takes that style off (site-markup.ts). No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { SectionHead } from "@/components/ui/SectionHead";
import {
  afoiDeli,
  declarations,
  expectComponentParity,
  LANGS,
  renderReact,
  SECTION_HEAD_SPACING,
  templateWording,
  tokenValue,
  withoutPageSpacing,
} from "../component-parity.ts";
import {
  RECIPES,
  renderRecipe,
  sectionHeadProps,
  sectionHeads,
  systemSectionHead,
  type Paragraph,
  type SystemSectionHead,
} from "../props/section-head.ts";

/** How many heads each recipe renders: its sections' heads and its enquiry band's. */
const HEAD_COUNTS = { collection: 5, model: 4, kitchen: 1 } as const;

interface StressCase {
  readonly label: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly after?: Paragraph;
}

const STRESS: readonly StressCase[] = [
  {
    label: "a long Greek eyebrow and heading that wrap",
    eyebrow: "Πλακάκια, είδη υγιεινής και έπιπλα μπάνιου για κατοικίες και ξενοδοχεία",
    title: "Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά, στην ίδια επιφάνεια με τους τοίχους και το δάπεδο",
  },
  { label: "characters the helper escapes", eyebrow: "Kore & More", title: "«Η τέχνη της κατασκευής» <2026> \"σειρά\" 'Β'" },
  {
    label: "a sentence under the heading",
    eyebrow: "Διακοσμητικά",
    title: "Διακοσμητικά και ψηφιδωτά",
    after: { className: "ad-body ad-muted ad-measure", text: "Κάθε διακοσμητικό διατίθεται στα χρώματα της σειράς." },
  },
];

/** A head's markup as the site places it: without the inline spacing that the site carries on .site-sechead. */
function asPlaced(head: SystemSectionHead): string {
  return head.spaced ? withoutPageSpacing(head.html, SECTION_HEAD_SPACING) : head.html;
}

function paragraphHtml(after: Paragraph | undefined): string {
  return after ? `<p class="${after.className}">${afoiDeli.esc(after.text)}</p>` : "";
}

describe.each(LANGS)("SectionHead in %s", (lang) => {
  const heads = RECIPES.flatMap((recipe) =>
    sectionHeads(renderRecipe(recipe, lang)).map((head) => ({ label: `${recipe}: ${head.title}`, head })),
  );

  it("finds every head the recipes render: each section's, then the enquiry band's", () => {
    for (const recipe of RECIPES) expect(sectionHeads(renderRecipe(recipe, lang)), recipe).toHaveLength(HEAD_COUNTS[recipe]);
  });

  it.each(heads)("has the markup of the head of $label", ({ head }) => {
    const element = <SectionHead {...sectionHeadProps(head.eyebrow, head.title, head.after)} />;
    expectComponentParity(asPlaced(head), renderReact(element, { locale: lang }), templateWording(lang));
  });

  it.each(STRESS)("has the recipes' markup for $label", ({ eyebrow, title, after }) => {
    const system = withoutPageSpacing(systemSectionHead(eyebrow, title, paragraphHtml(after)), SECTION_HEAD_SPACING);
    const element = <SectionHead {...sectionHeadProps(eyebrow, title, after ? [after] : [])} />;
    expectComponentParity(system, renderReact(element, { locale: lang }), templateWording(lang));
  });
});

describe("the section head's spacing", () => {
  it("is the recipes' helper as written out here: it gives every spaced head the recipes render", () => {
    const spaced = LANGS.flatMap((lang) => RECIPES.flatMap((recipe) => sectionHeads(renderRecipe(recipe, lang)))).filter(
      (head) => head.spaced,
    );
    expect(spaced).toHaveLength(14);
    for (const head of spaced) expectComponentParity(head.html, systemSectionHead(head.eyebrow, head.title, head.afterHtml));
  });

  it("is space-3 and space-8, the tokens .site-sechead carries in place of the recipes' inline style (M-11)", () => {
    const declared = declarations(SECTION_HEAD_SPACING.style);
    expect(declared.map(({ property }) => property)).toEqual(Object.keys(SECTION_HEAD_SPACING.tokens));
    for (const { property, value } of declared) expect(tokenValue(SECTION_HEAD_SPACING.tokens[property]), property).toBe(value);
  });

  it("goes on the stack as the page's class: the stack writes no inline style of its own", () => {
    const html = renderReact(<SectionHead eyebrow="Γκάμα" title="Χρώματα και επιφάνειες" className="site-sechead" />, { locale: "el" });
    const stack = JSDOM.fragment(html).firstElementChild;
    expect(stack?.className).toBe("ad-stack site-sechead");
    expect(stack?.hasAttribute("style")).toBe(false);
  });
});
