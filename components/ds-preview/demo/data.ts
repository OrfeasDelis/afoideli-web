// The original design package's demo dataset (design-system/vendor/data/catalogue-demo.json) as the preview route and
// the parity tests read it: typed from the JSON and frozen, with the package bundle's own L() rules for a Localized
// value and the helpers its templates use for brand names, category labels and showrooms. The demo is review material
// only: besides the preview route and the tests, only the review stage's demo products read it
// (components/pages/demo-catalogue.ts), and the production stage shows none of it.
import demoData from "@/design-system/vendor/data/catalogue-demo.json";
import type { Locale } from "@/i18n/routing";

/** The two languages a template renders in, the site's two languages. */
export type Lang = Locale;

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.values(value).forEach((item: unknown) => deepFreeze(item));
    Object.freeze(value);
  }
  return value;
}

/**
 * The demo dataset, typed from the JSON and frozen. It is the same data as the bundle's AfoiDeli.demo, which its
 * templates read for brand names, categories, showrooms and logos (tests/parity/demo-props.test.ts checks the two equal).
 */
export const demo = deepFreeze(demoData);
export type DemoData = typeof demo;

/** A value of the demo dataset that a view needs; throws, naming it, when the dataset lacks it. */
export function required<T>(value: T | null | undefined, what: string): T {
  if (value == null) throw new Error(`The demo dataset has no ${what}`);
  return value;
}

/** The record of a demo list with this id; throws when the list has none. */
export function byId<T extends { readonly id: string }>(list: readonly T[], id: string, what: string): T {
  return required(
    list.find((item) => item.id === id),
    `${what} ${id}`,
  );
}

/** The package's Localized (design-system/vendor/components/index.d.ts): one string for both, or Greek and English. */
export type DemoLocalized = string | { readonly el?: string; readonly en?: string };

/** A list in each language, as the package pairs card facts, showroom addresses and a programme's appliances. */
export interface DemoPairedList<T> {
  readonly el: readonly T[];
  readonly en?: readonly T[];
}

/** The package's Showroom (design-system/vendor/components/index.d.ts). */
export interface DemoShowroom {
  readonly id: string;
  readonly name: DemoLocalized;
  readonly address: DemoPairedList<string>;
  readonly phones: readonly string[];
  readonly email: string;
  readonly hours: readonly { readonly el: string; readonly en: string; readonly t: string; readonly tEn?: string }[];
  readonly maps: string;
}

/** A showroom in one language, in the site's own shape: hours are { days, time }, not { el, en, t, tEn }. */
export interface ShowroomProps {
  readonly id: string;
  readonly name: string;
  readonly address: readonly string[];
  readonly phones: readonly string[];
  readonly email: string;
  readonly hours: readonly { readonly days: string; readonly time: string }[];
  readonly maps: string;
}

/** True when T is an object whose only keys are el and en: the shape L() resolves. */
type IsLocalized<T> = [Exclude<keyof T, "el" | "en">] extends [never]
  ? [keyof T] extends [never]
    ? false
    : true
  : false;

/** A demo value with every Localized resolved: an object whose only keys are el and en becomes its value in one language. */
export type Resolved<T> = T extends string | number | boolean | null | undefined
  ? T
  : T extends readonly (infer Item)[]
    ? Resolved<Item>[]
    : IsLocalized<T> extends true
      ? Resolved<T[keyof T]>
      : { [K in keyof T]: Resolved<T[K]> };

/** The bundle's L(value, lang): the language's text, else the Greek, else the English; no value gives "". */
export function localize(value: DemoLocalized | null | undefined, lang: Lang): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[lang] ?? value.el ?? value.en ?? "";
}

/** A paired list in one language, as the package's templates pick it: the language's list, else the Greek one. */
export function localizeList<T>(pair: DemoPairedList<T> | null | undefined, lang: Lang): readonly T[] {
  return (pair && (pair[lang] || pair.el)) || [];
}

function isLocalizedObject(value: object): value is { readonly el?: unknown; readonly en?: unknown } {
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((key) => key === "el" || key === "en");
}

function resolveValue(value: unknown, lang: Lang): unknown {
  if (Array.isArray(value)) return value.map((item: unknown) => resolveValue(item, lang));
  if (typeof value !== "object" || value === null) return value;
  if (isLocalizedObject(value)) return resolveValue(value[lang] ?? value.el ?? value.en, lang);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveValue(item, lang)]));
}

/**
 * A demo record with every Localized value resolved to one language as L() resolves it, at any depth. Objects that hold
 * more than el and en (a category, opening hours, the company) are kept as they are. Returns new objects.
 */
export function resolveLocalized<T>(value: T, lang: Lang): Resolved<T> {
  return resolveValue(value, lang) as Resolved<T>;
}

/** The bundle's brandName(id): the demo brand's name, or the id itself. */
export function brandName(id: string): string {
  const brands: Readonly<Record<string, { readonly name: string } | undefined>> = demo.brands;
  return brands[id]?.name ?? id;
}

/** The bundle's catLabel(id, lang): a category's label in the language, else in Greek, or the id itself. */
export function categoryLabel(id: string, lang: Lang): string {
  const category = demo.categories.find((candidate) => candidate.id === id);
  return category ? category[lang] || category.el : id;
}

/** A demo showroom in one language, read as the package's showroom card reads it. */
export function resolveShowroom(showroom: DemoShowroom, lang: Lang): ShowroomProps {
  return {
    id: showroom.id,
    name: localize(showroom.name, lang),
    address: localizeList(showroom.address, lang),
    phones: showroom.phones,
    email: showroom.email,
    hours: showroom.hours.map((hours) => ({
      days: hours[lang] || hours.el,
      time: lang === "en" && hours.tEn ? hours.tEn : hours.t,
    })),
    maps: showroom.maps,
  };
}
