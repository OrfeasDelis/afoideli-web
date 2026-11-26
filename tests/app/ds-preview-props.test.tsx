// What the preview route's pages give the components of the component library, in both languages. A component's props
// reach the browser even where nothing shows them: a client component's props travel with the page, and a save toggle's
// item goes into the visitor's saved list, which keeps across pages every item that names a path of the site
// (components/ui/behaviour/saved-list.ts). So no page gives a component the asset store's /_blob/<id> address, which the
// image optimizer refuses, only the address a vendored file is served at; every address a page gives leads somewhere
// (preview-links.ts); and every item a preview saves, by a save toggle or by its load-time script, is in the route's
// form: it links to "#" and names its image by its served address, so the saved list keeps it for the page's lifetime
// only, as the overlays and Shortlist pages' items.
//
// The props are read as React creates each element: the JSX runtime the tests' transform calls is wrapped to record
// each element's type and props. An element counts when its type is a component of the library (an export of a
// components/ui folder), one of the route's client scripts (PreviewScripts.tsx), next/image or next/link, or an element
// of the markup itself. The route's own helpers take the demo's records as the original templates take them, /_blob/
// addresses and all, and their props never leave the server, so they do not count. No colour or font literal appears here: npm run
// verify scans this file too.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import Image from "next/image";
import Link from "next/link";
import { isValidElement } from "react";
import { describe, expect, it, vi } from "vitest";
import * as z from "zod";
import { SaveToggle } from "@/components/ui/SaveButton";
import { PreviewClick, PreviewSaved } from "@/components/ds-preview/PreviewScripts";
import { findPreview, PREVIEWS, type PreviewName } from "../../components/ds-preview/index.ts";
import { routing, type Locale } from "../../i18n/routing.ts";
import { renderReact } from "../parity/render-react.tsx";
import { leadsSomewhere } from "./preview-links.ts";

interface CreatedElement {
  readonly type: unknown;
  readonly props: unknown;
}

/** The elements created since the last page was rendered, in order. */
const created = vi.hoisted((): { readonly elements: CreatedElement[] } => ({ elements: [] }));

// The automatic JSX runtime in development form, which the tests' transform (@vitejs/plugin-react) calls for every
// element of a .tsx module, recording what it creates.
vi.mock("react/jsx-dev-runtime", async (importOriginal) => {
  const runtime = await importOriginal<typeof import("react/jsx-dev-runtime")>();
  return {
    ...runtime,
    jsxDEV: (...args: Parameters<typeof runtime.jsxDEV>) => {
      created.elements.push({ type: args[0], props: args[1] });
      return runtime.jsxDEV(...args);
    },
  };
});

const DS_DIR = join(import.meta.dirname, "..", "..", "components", "ui");

/** The folders of the component library (components/ui), each exporting its components from index.ts. */
const PORT_FOLDERS = readdirSync(DS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(DS_DIR, entry.name, "index.ts")))
  .map((entry) => entry.name);

const PORT_MODULES: readonly Readonly<Record<string, unknown>>[] = await Promise.all(
  PORT_FOLDERS.map((folder) => import(`../../components/ui/${folder}/index.ts`)),
);

/** The component types whose props count: the library's exports, the route's client scripts, next/image and next/link. */
const COUNTED: ReadonlySet<unknown> = new Set([
  ...PORT_MODULES.flatMap((module) => Object.values(module)),
  PreviewSaved,
  PreviewClick,
  Image,
  Link,
]);

const PAGE_NAMES: readonly PreviewName[] = PREVIEWS.map(({ name }) => name);

/** The asset store's addresses in the demo data, /_blob/<id>. */
const ASSET_STORE = "/_blob/";
/** Where a static import serves a vendored image (Vitest's plugin and a Next.js build alike). */
const SERVED_IMAGE = /^\/_next\/static\/media\//;

interface RenderedPage {
  /** The elements created while the page rendered whose props count. */
  readonly elements: readonly CreatedElement[];
  /** The page's markup, which holds the fragments its links may name. */
  readonly page: DocumentFragment;
}

/** Renders a page of the route as the server renders it, recording the elements it creates. */
function renderPage(name: PreviewName, locale: Locale): RenderedPage {
  const preview = findPreview(name);
  if (preview === undefined) throw new Error(`No preview page ${name}`);
  const { Page } = preview;
  created.elements.splice(0);
  const html = renderReact(<Page locale={locale} />, { locale });
  const elements = created.elements.splice(0).filter(({ type }) => typeof type === "string" || COUNTED.has(type));
  return { elements, page: JSDOM.fragment(html) };
}

interface PropString {
  /** Where the string sits: the element's type, then the path through its props. */
  readonly where: string;
  /** The name of the property that holds it. */
  readonly key: string;
  readonly value: string;
}

function typeName(type: unknown): string {
  if (typeof type === "string") return type;
  if (typeof type === "function") return type.name;
  const name: unknown = typeof type === "object" && type !== null ? Reflect.get(type, "displayName") : undefined;
  return typeof name === "string" ? name : "component";
}

/** Every string in a value, at any depth; a React element in it is left out, since it counts as an element of its own. */
function stringsIn(value: unknown, where: string, key: string, seen: Set<object>): PropString[] {
  if (typeof value === "string") return [{ where, key, value }];
  if (typeof value !== "object" || value === null || isValidElement(value) || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([name, inner]) => stringsIn(inner, `${where}.${name}`, name, seen));
}

/** Every string the elements' props hold. */
function propStrings(elements: readonly CreatedElement[]): PropString[] {
  const seen = new Set<object>();
  return elements.flatMap(({ type, props }) => stringsIn(props, typeName(type), "", seen));
}

/** The part of a saved item that says where it leads and what it shows. */
const SavedItemShape = z.object({ id: z.string(), href: z.string(), image: z.string().optional() });
type SavedItemShape = z.infer<typeof SavedItemShape>;

/** What the elements save: each save toggle's item, and the items a preview's load-time script saves. */
function savedItemsOf(elements: readonly CreatedElement[]): SavedItemShape[] {
  return elements.flatMap(({ type, props }) => {
    if (type === SaveToggle) return [SavedItemShape.parse(z.object({ item: z.unknown() }).parse(props).item)];
    if (type === PreviewSaved) return z.object({ items: z.array(SavedItemShape) }).parse(props).items;
    return [];
  });
}

describe.each(routing.locales)("what the preview pages give the ported components in %s", (locale) => {
  it.each(PAGE_NAMES)("%s: no address of the asset store, and addresses that lead somewhere", (name) => {
    const { elements, page } = renderPage(name, locale);
    const strings = propStrings(elements);
    expect(strings.filter(({ value }) => value.includes(ASSET_STORE))).toEqual([]);
    const addresses = strings.filter(({ key }) => /href$/i.test(key));
    expect(addresses.filter(({ value }) => !leadsSomewhere(value, page, locale))).toEqual([]);
  });
});

describe("what the previews save", () => {
  // It renders every preview page in both languages: room for a machine busy with the whole suite.
  it("links to # and names its image by its served address, on every page and in both languages", { timeout: 20_000 }, () => {
    const saved = routing.locales.flatMap((locale) =>
      PAGE_NAMES.map((name) => ({ name, locale, items: savedItemsOf(renderPage(name, locale).elements) })),
    );
    const items = saved.flatMap((page) => page.items);
    expect(items.filter(({ href }) => href !== "#")).toEqual([]);
    expect(items.filter(({ image }) => image !== undefined && !SERVED_IMAGE.test(image))).toEqual([]);
    // The record sees every kind of save: the panel's and the explorer's toggles, the cards', and the load-time saves.
    const idsOn = (page: PreviewName): readonly string[] =>
      saved.filter(({ name }) => name === page).flatMap((entry) => entry.items.map(({ id }) => id));
    expect(idsOn("info-panel")).toContain("highline");
    expect(idsOn("range-explorer")).toContain("pierre-vive-loire-noble");
    expect(idsOn("overlays")).toEqual(expect.arrayContaining(["kore", "sensiterre", "highline"]));
    expect(idsOn("shortlist")).toEqual(expect.arrayContaining(["pierre-vive-loire-noble", "highline"]));
  });
});
