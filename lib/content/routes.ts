// The addresses of the records and pages, built here and nowhere else; the navigation's own addresses
// (components/pages/nav.ts) are written in their Greek form and put in the page's language by localizeHref. Pure, with
// no Node built-ins and no Zod, so client components and the proxy may import it: Greek unprefixed, English under /en,
// lowercase, no trailing slash. Views carry the final hrefs this module builds; components pass them to next/link.
import { DEFAULT_LOCALE, ENQUIRY_TYPES, LOCALES, SLUG_MAX_LENGTH, SLUG_PATTERN } from "./constants.ts";
import type { EnquiryType, Locale, PageKey, RoutedType } from "./constants.ts";

/** The anchor of a record page's own enquiry form. */
export const ENQUIRY_ANCHOR = "#enquiry";

/** The addresses of one page in each language; x-default is the Greek one. */
export interface Alternates {
  readonly el: string;
  readonly en: string;
  readonly "x-default": string;
}

const SEGMENTS: Readonly<Record<RoutedType, string>> = {
  brand: "brands",
  collection: "collections",
  product: "products",
  showroom: "showrooms",
};

/** The site's own password page (lib/security/password-gate.ts), which no record and no navigation leads to. */
const LOGIN_PATH = "/login";

const PAGE_PATHS: Readonly<Record<PageKey, string>> = {
  home: "/",
  brands: "/brands",
  collections: "/collections",
  products: "/products",
  moodboard: "/moodboard",
  showrooms: "/showrooms",
  about: "/about",
  contact: "/contact",
  privacy: "/privacy",
};

function assertSlug(value: string, what: string): string {
  if (!SLUG_PATTERN.test(value) || value.length > SLUG_MAX_LENGTH) throw new RangeError(`routes: ${what} "${value}" is not a slug`);
  return value;
}

/** The path part only: one leading slash, no repeated or trailing slash, no query or hash. */
function normalize(pathname: string): string {
  const path = (pathname.split(/[?#]/, 1)[0] ?? "").replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  if (path === "") return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

/** The path with any language prefix removed; /el/… is read as the unprefixed Greek path it redirects to. */
function stripLocale(path: string): string {
  for (const locale of LOCALES) {
    if (path === `/${locale}`) return "/";
    if (path.startsWith(`/${locale}/`)) return path.slice(locale.length + 1);
  }
  return path;
}

/** A path without language prefix, served in `locale`. */
export function localizePath(path: string, locale: Locale): string {
  const clean = normalize(path);
  if (locale === DEFAULT_LOCALE) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

export function pagePath(key: PageKey, locale: Locale): string {
  return localizePath(PAGE_PATHS[key], locale);
}

/** The password page in a language: /login, /en/login. */
export function loginPath(locale: Locale): string {
  return localizePath(LOGIN_PATH, locale);
}

/** The language of the page at a path: a prefixed language's under its prefix, the default language elsewhere. */
export function localeOfPath(pathname: string): Locale {
  return LOCALES.find((locale) => locale !== DEFAULT_LOCALE && (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) ?? DEFAULT_LOCALE;
}

export function pathFor(type: RoutedType, slug: string, locale: Locale): string {
  return localizePath(`/${SEGMENTS[type]}/${assertSlug(slug, `${type} slug`)}`, locale);
}

/** A story has no page of its own: it is its block on the Moodboard page. */
export function storyPath(id: string, locale: Locale): string {
  return `${pagePath("moodboard", locale)}#${assertSlug(id, "story id")}`;
}

/**
 * Contact with the request type, showroom and category preset: /contact?type=…&showroom=…&category=…#enquiry. Home's
 * empty categories send the category, since each of them opens an enquiry about it.
 */
export function contactPath(locale: Locale, preset: { readonly type?: EnquiryType; readonly showroom?: string; readonly category?: string } = {}): string {
  if (preset.type !== undefined && !(ENQUIRY_TYPES as readonly string[]).includes(preset.type)) {
    throw new RangeError(`routes: "${preset.type}" is not a request type (${ENQUIRY_TYPES.join(", ")})`);
  }
  const query = [
    ...(preset.type === undefined ? [] : [`type=${preset.type}`]),
    ...(preset.showroom === undefined ? [] : [`showroom=${assertSlug(preset.showroom, "showroom id")}`]),
    ...(preset.category === undefined ? [] : [`category=${assertSlug(preset.category, "category id")}`]),
  ].join("&");
  return `${pagePath("contact", locale)}${query ? `?${query}` : ""}${ENQUIRY_ANCHOR}`;
}

/** The same page in another language: serves the header switch, canonical and hreflang. Query and hash are dropped. */
export function switchLocalePath(pathname: string, locale: Locale): string {
  return localizePath(stripLocale(normalize(pathname)), locale);
}

/**
 * An address of the site in `locale`, its query and hash kept: the site's fixed addresses (/contact#enquiry,
 * /#categories, a configurator's /collections/…?t=…) are written in Greek and put in the page's language here. An
 * address that names a language already is moved to `locale`, so applying this twice changes nothing. Anything that
 * is not a path of the site (a bare fragment, another site, mailto:, tel:, a protocol-relative //host) is returned as it is.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const path = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  return `${switchLocalePath(path, locale)}${rest}`;
}

/** The page a visitor is on, in each language: the language switch's two addresses. Query and hash are dropped. */
export function languageHrefs(pathname: string): Readonly<Record<Locale, string>> {
  return { el: switchLocalePath(pathname, "el"), en: switchLocalePath(pathname, "en") };
}

/** The el, en and x-default addresses of a path without language prefix. */
export function alternatesFor(path: string): Alternates {
  return { el: localizePath(path, "el"), en: localizePath(path, "en"), "x-default": localizePath(path, DEFAULT_LOCALE) };
}
