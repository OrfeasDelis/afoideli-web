// How a ported component is compared with the design system (SITE_PLAN.md 4.4, step 1.7), and the one module that the
// component tests and the props adapters import the harness from. The markup must be the system's, element for
// element, class for class, with the same ARIA, text and every attribute bundle.css selects on, and with these
// readings, each explained where it lives:
// - generated ids compare by what they link (markup.ts, GENERATED_IDS);
// - behaviour hooks, the data-* attributes bundle.css never selects on, do not count (attributes.ts);
// - an <img> compares by the file it shows, without what next/image adds (images.ts);
// - a system string that messages word differently reads as the site words it (wording.ts): a template's in its own
//   language, a preview's, which is Greek only, through the register; the Greek label of an image that tpl.editorial
//   and tpl.composition leave unlabelled reads in the page's language (unlabelledMediaWording).
// Where SITE_PLAN.md documents a difference from the system's markup, the test changes the system's markup in exactly
// that way first (site-markup.ts): the spacing M-11 moves to site classes, and enquiry actions written as links.
import type { ReactElement } from "react";
import { isBehaviourHook } from "./attributes.ts";
import { renderReact, renderTemplate, type Lang, type TemplateName } from "./harness.ts";
import { canonicalImage } from "./images.ts";
import { expectParity, GENERATED_IDS, type NormalizeOptions } from "./markup.ts";
import { reword, templateWording, type Wording } from "./wording.ts";

/** The normalisation every component comparison uses. */
export const COMPONENT_PARITY: NormalizeOptions = {
  generatedIds: GENERATED_IDS,
  ignoreAttribute: isBehaviourHook,
  image: canonicalImage,
};

/**
 * Throws, with a line diff, unless the React markup is the system's: a template's output or a preview's cell, read in
 * the site's wording when one is given.
 */
export function expectComponentParity(systemHtml: string, reactHtml: string, wording?: Wording): void {
  expectParity(wording ? reword(systemHtml, wording) : systemHtml, reactHtml, COMPONENT_PARITY);
}

/** Renders a system template and a React element in lang, and compares them with the register's replacements read. */
export function expectTemplateParity(template: TemplateName, args: readonly unknown[], element: ReactElement, lang: Lang): void {
  expectComponentParity(renderTemplate(template, ...args), renderReact(element, { locale: lang }), templateWording(lang));
}

export { CSS_SELECTED_ATTRIBUTES, isBehaviourHook } from "./attributes.ts";
export {
  brandName,
  categoryLabel,
  localize,
  localizeList,
  resolveShowroom,
  type DemoLocalized,
  type DemoShowroom,
} from "./demo-props.ts";
export { byId, fixtureArgs, required, TEMPLATE_FIXTURES, type TemplateCall } from "./fixtures.ts";
export {
  afoiDeli,
  demo,
  LANGS,
  MESSAGES,
  renderReact,
  renderReactPage,
  renderTemplate,
  type Lang,
  type ReactPage,
  type TemplateName,
} from "./harness.ts";
export { canonicalImage } from "./images.ts";
export { editMarkup } from "./markup.ts";
export { previewCell, previewCells, renderPreview, type PreviewCell } from "./previews.ts";
export { registeredText, systemWord } from "./register.ts";
export {
  declarations,
  PAGE_NAV_SPACING,
  SECTION_HEAD_SPACING,
  withEnquiryLinks,
  withoutPageSpacing,
  type PageSpacing,
} from "./site-markup.ts";
export { tokenValue } from "./tokens.ts";
export { previewWording, reword, templateWording, unlabelledMediaWording, type Wording } from "./wording.ts";
