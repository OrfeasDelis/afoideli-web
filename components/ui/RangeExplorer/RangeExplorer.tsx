"use client";
// The system's RangeExplorer (README; tpl.explorer and bindExplorer in bundle.js; bundle.css section 13), on a tile
// collection's page: choose a colour and a surface, and see the material large with the exact sizes, thicknesses and
// codes that exist for that pair. The close-up with its tag; the colour swatches (the Swatch port's group, large, its
// legend repeating the colour); the surfaces as the segmented control, its legend giving the surface's description;
// the size list with badges and codes, and the record's legend; «Ζητήστε δείγματα», a link to the enquiry form when
// the view gives its address (SITE_PLAN.md 3.9); and the save button, which saves the exact colour and surface. Both
// groups are radiogroups with a roving tabindex: Tab enters, arrow keys move and choose (step 1.8). Below 1024px the
// close-up comes first, as bundle.css stacks the grid. The collection page uses the range selector M-6 instead
// (deviation 11), which reuses the swatches, the size list and its badges; this is the system's component as built.
import { useTranslations } from "next-intl";
import { useState, type ReactElement } from "react";
import { useRovingRadioGroup } from "@/components/ui/behaviour";
import { EnquiryAction } from "@/components/ui/Button";
import { SaveToggle } from "@/components/ui/SaveButton";
import { SwatchGroup } from "@/components/ui/Swatch";
import type { ImageView } from "@/components/ui/types";
import { CloseUp, SizeList } from "./ExplorerParts";
import {
  choiceOf,
  initialChoice,
  rowsFor,
  selectionItem,
  type ExplorerColour,
  type ExplorerFormatRow,
  type ExplorerSurface,
  type SelectionRange,
} from "./selection";
import { SurfaceControl } from "./SurfaceControl";

/** A colour and surface's material images: the close-up, and the swatch the colour shows on that surface. */
export interface ExplorerMaterial {
  readonly closeUp: ImageView;
  readonly swatch: ImageView;
}

export interface RangeExplorerProps extends SelectionRange {
  /** The colours, in the record's order: at least one. */
  readonly colours: readonly ExplorerColour[];
  /** The surfaces, in the record's order: at least one. */
  readonly surfaces: readonly ExplorerSurface[];
  /** Each surface's documented size rows by its id; a surface without an entry lists no size. */
  readonly formats: Readonly<Record<string, readonly ExplorerFormatRow[] | undefined>>;
  /** The material images by colour id, then surface id; a missing pair shows the system's placeholder. */
  readonly material: Readonly<Record<string, Readonly<Record<string, ExplorerMaterial | undefined>> | undefined>>;
  /** The record's legend under the size list (formatLegend), as one line in the page's language; none leaves it out. */
  readonly legend?: string;
  /** The enquiry form's address, for «Ζητήστε δείγματα»; without one, the system's button. */
  readonly enquiryHref?: string;
  /** The colour chosen first; the first colour when left out. */
  readonly defaultColour?: string;
  /** The surface chosen first; the first surface when left out. */
  readonly defaultSurface?: string;
}

export function RangeExplorer(props: RangeExplorerProps): ReactElement {
  const { colours, surfaces, formats, material, legend, enquiryHref } = props;
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.explorer");
  const first = initialChoice(colours, surfaces, props.defaultColour, props.defaultSurface);
  const [colourId, setColourId] = useState(first.colour);
  const [surfaceId, setSurfaceId] = useState(first.surface);
  const surfaceGroup = useRovingRadioGroup({
    options: surfaces.map((surface) => ({ value: surface.id })),
    value: surfaceId,
    onValueChange: setSurfaceId,
  });
  const choice = choiceOf(colours, surfaces, colourId, surfaceId);
  const { colour, surface } = choice;
  const images = material[colour.id]?.[surface.id];
  const tag = `${colour.name} · ${surface.name}`;
  const swatches = colours.map((option) => ({
    value: option.id,
    name: option.name,
    swatch: material[option.id]?.[surface.id]?.swatch ?? null,
  }));
  return (
    <div className="ad-explorer">
      <CloseUp image={images?.closeUp ?? null} alt={t("closeUpAlt", { name: `${props.name} ${colour.name} ${surface.name}` })} tag={tag} />
      <div className="ad-explorer__panel">
        <SwatchGroup legend={ds("colour")} size="lg" options={swatches} value={colour.id} onValueChange={setColourId} />
        <SurfaceControl legend={ds("surface")} description={surface.description} surfaces={surfaces} group={surfaceGroup} />
        <SizeList heading={t("availableSizes")} tag={tag} rows={rowsFor(formats[surface.id], colour.id)} legend={legend} />
        <div className="ad-actions">
          <EnquiryAction variant="primary" size="lg" block enquiryHref={enquiryHref}>
            {ds("requestSamples")}
          </EnquiryAction>
          <SaveToggle variant="secondary" block item={selectionItem(props, choice, images?.swatch ?? null, formats[surface.id])} />
        </div>
      </div>
    </div>
  );
}
