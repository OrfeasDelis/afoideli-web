"use client";
// Home's two ways in (A-17, the round 8 decision brought back): over the category tiles, the system's segmented control
// «Ανά είδος» / «Ανά χώρο» (bundle.css .ad-segmented, a radiogroup with a roving tab stop) shows either the categories or
// the four spaces, each a tile of the same grid. Without script the categories show, as before, and the spaces stay a
// click away in the menu. The words are messages (site.home), in the page's language.
import { useTranslations } from "next-intl";
import { useId, type ReactElement } from "react";
import { useRovingRadioGroup } from "@/components/ds/behaviour";
import { CategoryTiles, type CategoryTile } from "./CategoriesSection";

const WAYS = ["type", "space"] as const;
type Way = (typeof WAYS)[number];

export interface HomeBrowseProps {
  readonly categories: readonly CategoryTile[];
  readonly spaces: readonly CategoryTile[];
}

export function HomeBrowse({ categories, spaces }: HomeBrowseProps): ReactElement {
  const t = useTranslations("site.home");
  const id = useId();
  const group = useRovingRadioGroup({ options: WAYS.map((value) => ({ value })), defaultValue: "type" });
  const way: Way = group.value === "space" ? "space" : "type";
  return (
    <>
      <div className="fb-home-browse ad-segmented" aria-label={t("browseLabel")} {...group.groupProps}>
        {WAYS.map((value) => (
          <button key={value} type="button" aria-controls={`${id}-${value}`} {...group.radioProps(value)}>
            {t(value === "type" ? "byType" : "bySpace")}
          </button>
        ))}
      </div>
      <div id={`${id}-type`} hidden={way !== "type"}>
        <CategoryTiles categories={categories} />
      </div>
      <div id={`${id}-space`} hidden={way !== "space"}>
        <CategoryTiles categories={spaces} />
      </div>
    </>
  );
}
