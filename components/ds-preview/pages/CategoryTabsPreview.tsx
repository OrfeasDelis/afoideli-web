// The CategoryTabs preview (design-system/vendor/components/CategoryTabs/preview.html): the tile sub-categories with
// «Όλα» current, the washbasin types the preview lists itself, and the tiles again in a 390px page, scrolling on one
// line. The demo's sub-categories are named in the page's language; the preview's own labels stay in its Greek.
import type { ReactElement } from "react";
import { CategoryTabs } from "@/components/ds/CategoryTabs";
import { byId, demo, type Lang } from "../demo/data";
import { categoryTabsProps } from "../demo/props/category-tabs";
import { DemoTitle, NarrowPage, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

/** The preview's washbasin types, its own list from the live catalogue (Greek only). */
const BASINS = [
  { id: "all", label: "Όλοι οι νιπτήρες" },
  { id: "a", label: "Επιτραπέζιοι" },
  { id: "b", label: "Κρεμαστοί" },
  { id: "c", label: "Ημιένθετοι" },
  { id: "d", label: "Υποκαθήμενοι" },
  { id: "e", label: "Δαπέδου" },
  { id: "f", label: "Διάφοροι" },
] as const;

/** «Όλα», then the tile sub-categories in the demo's order. */
function tileItems(lang: Lang): readonly { readonly id: string; readonly label: string }[] {
  const tiles = byId(demo.categories, "tiles", "category");
  return [{ id: "all", label: "Όλα" }, ...tiles.subs.map((sub) => ({ id: sub.id, label: sub[lang] || sub.el }))];
}

const TILE_LABEL = { label: "Υποκατηγορίες πλακιδίων" } as const;

export function CategoryTabsPreview({ locale }: PreviewPageProps): ReactElement {
  const tiles = tileItems(locale);
  return (
    <PreviewMain name="category-tabs" locale={locale}>
      <DemoTitle>Πλακάκια · desktop: wraps to two lines, current item carries the 2px rule</DemoTitle>
      <CategoryTabs {...categoryTabsProps([tiles, "all", TILE_LABEL])} />
      <DemoTitle above={40}>Νιπτήρες · installation types from the live catalogue (Cielo-style type-first browsing)</DemoTitle>
      <CategoryTabs {...categoryTabsProps([BASINS, "b", { label: "Τύποι νιπτήρα" }])} />
      <DemoTitle above={40}>390px container: one line, horizontal scroll, edge fade signals more</DemoTitle>
      <NarrowPage width={390} bordered padding="0 var(--space-4)">
        <CategoryTabs {...categoryTabsProps([tiles, "stone", TILE_LABEL])} />
      </NarrowPage>
    </PreviewMain>
  );
}
