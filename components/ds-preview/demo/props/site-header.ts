// tpl.header's argument as SiteHeader's props (step 1.9), and tpl.megaMenu's as the products panel's. The template
// takes the language, the current section, whether the products panel is open, the saved count and the ids of the
// drawers its buttons open; it reads its five sections, its labels and the categories of the products panel from
// AfoiDeli.demo and its dictionary, and links everything to "#". SiteHeader takes the sections, the current one, the
// home and language addresses and the drawers' ids as a view gives them (SITE_PLAN.md 1.2): here they are the
// system's own. The saved count and the open panel are not props: the count is the saved list's, read after the page
// loads, and the panel opens on a click (headerState gives the test what the template set them to).
import * as z from "zod";
import type { HeaderSection, ProductsPanelView, SiteHeaderProps } from "@/components/ds/SiteHeader";
import type { LinkView } from "@/components/ds/types";
import { byId, demo } from "../data";
import { interfaceWord } from "../words";
import { Lang } from "../schemas";

const HeaderOptions = z.strictObject({
  lang: Lang,
  active: z.string().optional(),
  expanded: z.boolean().optional(),
  count: z.number().int().nonnegative().optional(),
  drawerId: z.string().optional(),
  searchId: z.string().optional(),
  listId: z.string().optional(),
});
const HeaderArgs = z.tuple([HeaderOptions]);
const MegaMenuArgs = z.tuple([Lang, z.string()]);

/** The system's sections, in its order, as dictionary keys (bundle.js tpl.header): «Προϊόντα» opens the panel. */
const SECTIONS = ["company", "products", "brands", "moodboard", "contact"] as const;

/** The products panel's four columns of categories, as tpl.megaMenu lays out the demo's categories. */
const PANEL_COLUMNS: readonly (readonly string[])[] = [
  ["tiles"],
  ["sanitary", "furniture", "mirrors", "enclosures"],
  ["taps"],
  ["parquet", "kitchens", "wellness", "radiators", "shading"],
];

/** A link of the system's header: each one points to "#". */
const link = (label: string): LinkView => ({ href: "#", label });

/** tpl.megaMenu's clean(): a sub-category's label without the asterisk that marks a demo placeholder. */
const clean = (label: string): string => label.replace(/\*$/, "");

/** The products panel as tpl.megaMenu shows the demo's categories in lang. */
export function productsPanel(lang: Lang): ProductsPanelView {
  return {
    columns: PANEL_COLUMNS.map((ids) =>
      ids.map((id) => {
        const category = byId(demo.categories, id, "category");
        return {
          title: link(category[lang] || category.el),
          links: category.subs.map((sub) => link(clean(sub[lang] || sub.el))),
        };
      }),
    ),
    links: [link(interfaceWord(lang, "allProducts")), link(interfaceWord(lang, "allBrands"))],
  };
}

/** The products panel's id and language for one call of tpl.megaMenu(lang, id). */
export function megaMenuArgs(args: readonly unknown[]): { readonly lang: Lang; readonly id: string } {
  const [lang, id] = MegaMenuArgs.parse(args);
  return { lang, id };
}

/** The system's five sections in lang; «Προϊόντα» with its panel, or as a plain link where `panel` is false. */
export function systemSections(lang: Lang, { panel }: { readonly panel: boolean }): readonly HeaderSection[] {
  return SECTIONS.map((id): HeaderSection => {
    const label = interfaceWord(lang, id);
    return id === "products" && panel ? { id, label, panel: productsPanel(lang) } : { id, label, href: "#" };
  });
}

/** SiteHeader's props for one call of tpl.header(options). */
export function siteHeaderProps(args: readonly unknown[]): SiteHeaderProps {
  const [{ lang, active, drawerId, searchId, listId }] = HeaderArgs.parse(args);
  return {
    homeHref: "#",
    sections: systemSections(lang, { panel: true }),
    current: active,
    languages: { el: "#", en: "#" },
    drawerId,
    searchId,
    listId,
  };
}

/** What tpl.header's options set that SiteHeader does not take as props: the saved count, and the panel open. */
export interface HeaderState {
  readonly lang: Lang;
  readonly count: number;
  readonly expanded: boolean;
}

export function headerState(args: readonly unknown[]): HeaderState {
  const [{ lang, count = 0, expanded = false }] = HeaderArgs.parse(args);
  return { lang, count, expanded };
}
