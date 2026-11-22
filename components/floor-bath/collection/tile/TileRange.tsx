// The range band (round 15), after the reference's band of tabs: what the record offers to choose from, on the system's
// light ground (the client's decision of 2026-10-03 keeps technical data on a light ground, and no new ink band is added
// without approval). A tab for each kind the record has (rangeTabs): the colours as large slabs, which choose the colour
// whose surfaces, sizes and codes show when material images tie colours to surfaces (TileColours), else each colour's own
// swatch, the system's placeholder for one without an image, or the names alone when none has one; the surfaces with
// their descriptions and thicknesses as recorded; the sizes and thicknesses by surface (the system's format matrix).
// Every size and code the record states stays on the page. The three option states stay the system's.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { Media } from "@/components/ds/Media";
import type { SwatchOption } from "@/components/ds/Swatch";
import { useOptionNote } from "@/components/ds/Swatch/useOptionNote";
import type { CollectionView } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { explorerProps, familyWord, matrixProps, optionsWord, showsExplorer, type Family } from "../model";
import { Surfaces } from "../RangeSection";
import { rangeHeading, SLAB_SIZES, SLAT_SIZES, slabOptions, slatOptions, type RangeTab, type RangeTabId } from "./model";
import { TileColours } from "./TileColours";
import { TileTabs } from "./TileTabs";

/**
 * The colours shown, not chosen: a slab each, or their names when no colour has an image. Round 17, wave 5: a family whose
 * colour pictures are a plank's slats (`slat`, parquet) shows each whole, contained in the system's widest frame, its own
 * colours kept (collection-tile-range.css), as a material's picture is never tinted.
 */
function SlabList({ options, slat = false }: { readonly options: readonly SwatchOption[]; readonly slat?: boolean }): ReactElement {
  const noteOf = useOptionNote();
  const named = options.every((option) => !option.swatch?.src);
  const list = slat ? "fb-tile-slabs fb-tile-slabs--show fb-tile-slats" : "fb-tile-slabs fb-tile-slabs--show";
  return (
    <ul className={named ? "fb-tile-names" : list}>
      {options.map((option) => {
        const note = noteOf(option);
        return (
          <li key={option.value} className={`fb-tile-slab fb-tile-slab--${option.status ?? "documented"}`}>
            {named ? null : slat ? <Media image={option.swatch} ratio="wide" contain sizes={SLAT_SIZES} /> : <Media image={option.swatch} ratio="4x5" sizes={SLAB_SIZES} />}
            <p className="fb-tile-slab__name">
              {option.name}
              {note === undefined ? null : <span className="fb-tile-slab__note">{note}</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Each surface's slabs, by the surface's id; a colour the surface does not offer is named so (`notIn`). */
function slabsBySurface(view: CollectionView, notIn: (surface: string) => string): Readonly<Record<string, readonly SwatchOption[]>> {
  return Object.fromEntries(view.surfaces.map((surface) => [surface.id, slabOptions(view, surface.id, notIn)]));
}

interface PanelProps {
  readonly id: RangeTabId;
  readonly view: CollectionView;
  readonly family: Family;
  readonly legend: string;
}

function RangePanel({ id, view, family, legend }: PanelProps): ReactElement {
  const t = useTranslations("site.collection");
  switch (id) {
    case "colours":
      return showsExplorer(view, family) ? (
        <TileColours explorer={explorerProps(view)} slabs={slabsBySurface(view, (surface) => t("notInSurface", { surface }))} legend={legend} enquiryHref={view.enquiry.href} />
      ) : family.slab === "slat" ? (
        <SlabList options={slatOptions(view)} slat />
      ) : (
        <SlabList options={slabOptions(view, null)} />
      );
    case "surfaces":
      return <Surfaces surfaces={view.surfaces} />;
    case "sizes":
      return <FormatMatrix {...matrixProps(view)} />;
  }
}

export interface TileRangeProps {
  readonly view: CollectionView;
  readonly family: Family;
  /** The band's tabs (rangeTabs): at least one. */
  readonly tabs: readonly RangeTab[];
}

export function TileRange({ view, family, tabs }: TileRangeProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  // The source's own word for its options when the record gives one (Giant's «Υφές»), else the system's «Χρώμα».
  const own = optionsWord(view, family, t);
  const legend = own === familyWord(family, t) ? ds("colour") : own;
  return (
    <CollectionSection id="range" kicker={t("range")} title={rangeHeading(view, family, { t, common })} className={family.slab === "slat" ? "fb-tile-range fb-tile-range--slats" : "fb-tile-range"}>
      <TileTabs labelledBy="range-title" tabs={tabs.map((tab) => ({ id: tab.id, label: tab.label, panel: <RangePanel id={tab.id} view={view} family={family} legend={legend} /> }))} />
    </CollectionSection>
  );
}
