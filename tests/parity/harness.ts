// The parity harness (SITE_PLAN.md 4.4, step 1.6). The design system's templates run from the vendored bundle.js in a
// jsdom window, loaded once per test file; React output renders inside next-intl with the site's own messages
// (render-react.tsx); and the two compare as normalised markup (markup.ts). The site itself never loads bundle.js
// (SITE_PLAN.md 4.1).
import demoData from "../../design-system/vendor/data/catalogue-demo.json";
import { BUNDLE_JS, loadSystemBundle, type Lang } from "../fixtures/system-bundle.ts";

export { expectParity, GENERATED_IDS, normalizeHtml, type AttributeEntry, type NormalizeOptions } from "./markup.ts";
export {
  MESSAGES,
  renderReact,
  renderReactPage,
  TestIntlProvider,
  type ReactPage,
  type TestIntlProviderProps,
} from "./render-react.tsx";
export type { Lang } from "../fixtures/system-bundle.ts";

/** The two languages every template renders in. */
export const LANGS: readonly Lang[] = ["el", "en"];

/** The templates of AfoiDeli.tpl; templates.test.ts checks that the bundle defines exactly these. */
export const TEMPLATE_NAMES = [
  "eyebrow", "saveButton", "media", "swatchStrip", "collectionCard", "modelCard", "swatch", "swatchGroup", "pageNav",
  "tabs", "megaMenu", "header", "mobileNav", "searchPanel", "searchDrawer", "filterBar", "filterSheet", "formatRows",
  "explorer", "formatMatrix", "techTable", "specs", "downloads", "shown", "gallery", "scope", "infoPanel", "editorial",
  "modulesSvg", "composition", "enquiryForm", "showroomCard", "footer", "assist", "backlink", "shortlistDrawer", "toast",
] as const;
export type TemplateName = (typeof TEMPLATE_NAMES)[number];

type TemplateFunction = (...args: readonly unknown[]) => unknown;

/** The part of window.AfoiDeli the parity tests use; components/index.d.ts documents the whole of it. */
export interface AfoiDeliApi {
  readonly tpl: Readonly<Record<string, TemplateFunction>>;
  readonly i18n: Readonly<Record<Lang, Readonly<Record<string, unknown>>>>;
  readonly demo: unknown;
  /** The bundle's L(): a Localized value in one language. */
  L(value: unknown, lang: Lang): unknown;
  esc(text: unknown): string;
  icon(name: string, className?: string): string;
  /** The filter facets of the demo listing, in the shape filterBar takes. */
  facetConfig(lang: Lang): unknown;
  /** One collection's facet values, in the shape collectionCard takes. */
  facetsFor(collection: unknown): unknown;
  /** Puts markup into an element and attaches the system's behaviour to it. */
  mount(element: Element, html: string): unknown;
}

export interface LoadedAfoiDeli {
  readonly api: AfoiDeliApi;
  /** The jsdom document the bundle runs in. */
  readonly document: Document;
  /** Closes the jsdom window and any timer the bundle started in it. */
  close(): void;
}

const REQUIRED_FUNCTIONS = ["L", "esc", "icon", "facetConfig", "facetsFor", "mount"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAfoiDeliApi(value: unknown): value is AfoiDeliApi {
  if (!isRecord(value)) return false;
  const { tpl, i18n, demo } = value;
  return (
    isRecord(tpl) &&
    Object.values(tpl).every((template) => typeof template === "function") &&
    isRecord(i18n) &&
    isRecord(i18n.el) &&
    isRecord(i18n.en) &&
    isRecord(demo) &&
    REQUIRED_FUNCTIONS.every((name) => typeof value[name] === "function")
  );
}

/** Runs bundle.js in a new jsdom window and returns its window.AfoiDeli, checked; throws when it is not all there. */
export function loadAfoiDeli(): LoadedAfoiDeli {
  const bundle = loadSystemBundle();
  const api: unknown = bundle.api;
  if (!isAfoiDeliApi(api)) {
    bundle.close();
    throw new Error(
      `${BUNDLE_JS} did not define window.AfoiDeli with tpl, i18n.el, i18n.en, demo and ${REQUIRED_FUNCTIONS.join(", ")}`,
    );
  }
  return { api, document: bundle.document, close: bundle.close };
}

/**
 * window.AfoiDeli of the vendored bundle.js, loaded once per test file. Its window stays open for the file's tests;
 * template rendering starts no timer, so nothing keeps the test process alive.
 */
export const afoiDeli: AfoiDeliApi = loadAfoiDeli().api;

/** Renders one of the system's templates; throws when the bundle lacks it or it returns anything but markup. */
export function renderTemplate(name: TemplateName, ...args: readonly unknown[]): string {
  const template = afoiDeli.tpl[name];
  if (typeof template !== "function") throw new Error(`AfoiDeli.tpl.${name} is not defined by ${BUNDLE_JS}`);
  const html = template(...args);
  if (typeof html !== "string") throw new Error(`AfoiDeli.tpl.${name} returned ${typeof html}, not markup`);
  return html;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.values(value).forEach((item: unknown) => deepFreeze(item));
    Object.freeze(value);
  }
  return value;
}

/**
 * The demo dataset, typed from design-system/vendor/data/catalogue-demo.json and frozen. It is the same data as
 * AfoiDeli.demo, which the templates read for brand names, categories, showrooms and logos (demo-props.test.ts
 * checks that the two are equal).
 */
export const demo = deepFreeze(demoData);
export type DemoData = typeof demo;
