// The preview route's pages (components/ds-preview), as the server renders them in both languages. The catalogue
// holds one page for each of the original design package's 24 components (every component folder of
// design-system/vendor/components except Cover and the five proof layouts, which are reference material) and the
// overlays fixture. Each page is one main#main with one h1, its component's name (one h1 per page, as on every page of
// the site; where a component titles a page of its own, as InfoPanel names its model and MobileNav's phones show a
// page, the preview writes that title as a paragraph styled .ad-h1); no id repeats; and every link leads somewhere:
// "#", as the original previews link, a fragment of the page, a telephone, email or outside address, a file the build
// serves (/_next/, or the demo's document where Vite serves it under test), or a page of the route in the page's
// language. No colour or font literal appears here: npm run verify scans this file too.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { PREVIEWS, previewHref, previewInfo, type PreviewName } from "../../components/ds-preview/index.ts";
import { routing, type Locale } from "../../i18n/routing.ts";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";
import { renderReact } from "../parity/render-react.tsx";
import { leadsSomewhere } from "./preview-links.ts";

/** The original design package's components, by their folders: every folder but the cover and the proof layouts. */
const SYSTEM_COMPONENTS = readdirSync(join(VENDOR_DIR, "components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "Cover" && !entry.name.startsWith("Proof"))
  .map((entry) => entry.name)
  .sort();

const COMPONENT_PAGES = PREVIEWS.filter((entry) => entry.group !== "Fixtures");

function render(name: PreviewName, locale: Locale): DocumentFragment {
  const preview = PREVIEWS.find((entry) => entry.name === name);
  if (preview === undefined) throw new Error(`No preview page ${name}`);
  const { Page } = preview;
  return JSDOM.fragment(renderReact(<Page locale={locale} />, { locale }));
}

describe("the preview catalogue", () => {
  it("has a page for each of the original design package's 24 components, titled by its name, and the overlays fixture", () => {
    expect(SYSTEM_COMPONENTS).toHaveLength(24);
    expect(COMPONENT_PAGES.map((entry) => entry.title).sort()).toEqual(SYSTEM_COMPONENTS);
    expect(PREVIEWS.filter((entry) => entry.group === "Fixtures").map((entry) => entry.name)).toEqual(["overlays"]);
  });

  it("names each page once, in an address's form, from its title", () => {
    const names = PREVIEWS.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
    for (const entry of COMPONENT_PAGES) {
      expect(entry.name).toBe(entry.title.replace(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase());
    }
  });

  it("builds each address in its language: Greek unprefixed, English under /en", () => {
    expect(previewHref("el")).toBe("/ds-preview");
    expect(previewHref("en", "button")).toBe("/en/ds-preview/button");
    expect(previewInfo("button").group).toBe("Actions");
  });
});

describe.each(routing.locales)("the preview pages in %s", (locale) => {
  it.each(COMPONENT_PAGES.map((entry) => entry.name))("%s is one main, opened by its one h1", (name) => {
    const fragment = render(name, locale);
    const mains = fragment.querySelectorAll("main");
    expect(mains).toHaveLength(1);
    expect(mains[0]?.id).toBe("main");
    const headings = fragment.querySelectorAll("h1");
    expect([...headings].map((heading) => heading.textContent)).toEqual([previewInfo(name).title]);
  });

  it.each(PREVIEWS.map((entry) => entry.name))("%s repeats no id and links only where it can lead", (name) => {
    const fragment = render(name, locale);
    const ids = [...fragment.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    const links = [...fragment.querySelectorAll("a[href]")].map((link) => link.getAttribute("href") ?? "");
    expect(links.filter((href) => !leadsSomewhere(href, fragment, locale))).toEqual([]);
  });

  // A page has one language and every cell is in it, so a demonstration's title that names the language of its cells
  // names the page's, where the original's Greek previews title some cells "English".
  it.each(COMPONENT_PAGES.map((entry) => entry.name))("%s titles its demonstrations in the page's language only", (name) => {
    const other = locale === "el" ? "English" : "Greek";
    const titles = [...render(name, locale).querySelectorAll(".ad-demo-title")].map((title) => title.textContent ?? "");
    expect(titles.filter((title) => new RegExp(`\\b${other}\\b`).test(title))).toEqual([]);
  });
});
