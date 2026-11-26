// How a component of the component library (components/ui) is compared with the original design package
// (design-system/vendor), and the one module that the component tests and the props adapters import the harness from.
// Parity means: the React component's markup for some data is the markup the original's own template (bundle.js,
// AfoiDeli.tpl) renders for the same data, element for element, class for class, with the same ARIA, text and every
// attribute the original's stylesheet selects on. It is kept because the stylesheets and the behaviour hooks rely on
// that markup: a class, an attribute or an element that drifts breaks a style or a behaviour that no other test would
// catch. In these names "system" is the original and "port" the React component. The markup is read with these
// allowances, each explained where it lives:
// - generated ids compare by what they link (markup.ts, GENERATED_IDS);
// - behaviour hooks, the data-* attributes the original's stylesheet never selects on, do not count (attributes.ts);
// - an <img> compares by the file it shows, without what next/image adds (images.ts);
// - an original string that messages word differently reads as the site words it (wording.ts): a template's in its
//   own language, a preview's, which is Greek only, through the register (messages/register.json); the Greek label of
//   an image that tpl.editorial and tpl.composition leave unlabelled reads in the page's language
//   (unlabelledMediaWording).
// Where the site differs from the original's markup on purpose, the test first changes the original's markup in
// exactly that way, with a named helper of site-markup.ts. Behaviour is compared after the same action on both sides:
// the original's markup is mounted with its own behaviour in a page of its own (system-page.ts; system-save.ts for the
// save toggle and its toast).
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
 * Throws, with a line diff, unless the React markup is the original's: a template's output or a preview's cell, read
 * in the site's wording when one is given.
 */
export function expectComponentParity(systemHtml: string, reactHtml: string, wording?: Wording): void {
  expectParity(wording ? reword(systemHtml, wording) : systemHtml, reactHtml, COMPONENT_PARITY);
}

/** Renders an original template and a React element in lang, and compares them, the register's replacements read. */
export function expectTemplateParity(template: TemplateName, args: readonly unknown[], element: ReactElement, lang: Lang): void {
  expectComponentParity(renderTemplate(template, ...args), renderReact(element, { locale: lang }), templateWording(lang));
}

export { CSS_SELECTED_ATTRIBUTES, isBehaviourHook } from "./attributes.ts";
export {
  brandName,
  byId,
  categoryLabel,
  localize,
  localizeList,
  required,
  resolveShowroom,
  type DemoLocalized,
  type DemoShowroom,
} from "@/components/ds-preview/demo/data";
export { registeredText } from "@/components/ds-preview/demo/words";
export { fixtureArgs, TEMPLATE_FIXTURES, type TemplateCall } from "./fixtures.ts";
export {
  afoiDeli,
  demo,
  LANGS,
  loadAfoiDeli,
  MESSAGES,
  renderReact,
  renderReactPage,
  renderTemplate,
  TestIntlProvider,
  type AfoiDeliApi,
  type Lang,
  type ReactPage,
  type TemplateName,
} from "./harness.ts";
export { canonicalImage } from "./images.ts";
export { editMarkup } from "./markup.ts";
export { previewCell, previewCells, renderPreview, type PreviewCell } from "./previews.ts";
export { systemWord } from "./register.ts";
export {
  declarations,
  PAGE_NAV_SPACING,
  SECTION_HEAD_SPACING,
  SITE_LOGO_STYLE,
  siteSearchMarkup,
  SYSTEM_LOGO_STYLE,
  withCountFocusTarget,
  withEnquiryLinks,
  withLogoAtMinimumWidth,
  withoutHint,
  withoutPageSpacing,
  withoutPlaceholder,
  withoutProductsAccordion,
  withoutUnconfirmedEmptyBody,
  withPlainProductsLink,
  withRestAsContents,
  withSingularCount,
  withSizedThumbnails,
  withTabStopOnFirstAvailable,
  withTickedBoxes,
  withToastRegion,
  withUnreadCount,
  withWaitMarkedAria,
  type Declaration,
  type PageSpacing,
} from "./site-markup.ts";
export {
  mountSystemPage,
  systemAfter,
  type BundleWindow,
  type SystemMarkup,
  type SystemPage,
  type SystemPrepare,
  type SystemRender,
} from "./system-page.ts";
export { systemSaveClick, type SystemSaveClick, type SystemSavedItem } from "./system-save.ts";
export { tokenValue } from "./tokens.ts";
export { previewWording, reword, templateWording, unlabelledMediaWording, type Wording } from "./wording.ts";
