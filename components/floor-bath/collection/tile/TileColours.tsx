"use client";
// The range band's colours (round 15) when material images tie the colours to the surfaces, as the range explorer does:
// the colours as large slabs, which are the explorer's colour choice (the system's swatch group: a radio group with a
// roving tabindex; the chosen slab outlined in ink with a check and a bold name, an unavailable one struck through, an
// unknown one dashed with «Κατόπιν ερωτήματος»); under them the explorer's own parts, the surface control, the sizes with
// the chosen pair's codes and the record's legend, the samples request and the save toggle for the exact pair. The slabs
// show the chosen surface's material images, so the page states each colour once and shows every pair's image the
// record holds. The explorer's close-up and its small swatches are not drawn: the slabs are both. A surface with no size
// row draws no size list (round 17, wave 5).
import { useTranslations } from "next-intl";
import { useState, type ReactElement } from "react";
import { useRovingRadioGroup } from "@/components/ds/behaviour";
import { EnquiryAction } from "@/components/ds/Button";
import { prefillEnquiry } from "@/components/ds/EnquiryForm";
import { rowsFor, selectionItem, SizeList, SurfaceControl, type RangeExplorerProps } from "@/components/ds/RangeExplorer";
import { choiceOf, selectionEnquiry } from "@/components/ds/RangeExplorer/selection";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SwatchGroup, type SwatchOption } from "@/components/ds/Swatch";
import { firstChoice } from "@/components/ds/Swatch/options";
import { SLAB_SIZES } from "./model";

export interface TileColoursProps {
  /** The explorer's data (explorerProps): colours, surfaces with descriptions, size rows with codes, material, legend. */
  readonly explorer: RangeExplorerProps;
  /** Each surface's slabs (slabOptions), by the surface's id. */
  readonly slabs: Readonly<Record<string, readonly SwatchOption[]>>;
  /** The slabs' legend: «Χρώμα», or the source's own word for its options. */
  readonly legend: string;
  /** The enquiry form's address, for the samples request. */
  readonly enquiryHref: string;
}

export function TileColours({ explorer, slabs, legend, enquiryHref }: TileColoursProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.explorer");
  const [surfaceId, setSurfaceId] = useState(explorer.surfaces[0]?.id ?? "");
  const options = slabs[surfaceId] ?? [];
  const [colourId, setColourId] = useState(firstChoice(options) ?? explorer.colours[0]?.id ?? "");
  // Round 17, wave 3: a surface that does not offer the chosen colour moves the choice to the first colour it offers, so
  // that the chosen slab is never one marked unavailable.
  const chooseSurface = (next: string): void => {
    setSurfaceId(next);
    const nextOptions = slabs[next] ?? [];
    if (nextOptions.find((option) => option.value === colourId)?.status === "unavailable") setColourId(firstChoice(nextOptions) ?? colourId);
  };
  const surfaces = useRovingRadioGroup({ options: explorer.surfaces.map((surface) => ({ value: surface.id })), value: surfaceId, onValueChange: chooseSurface });
  const choice = choiceOf(explorer.colours, explorer.surfaces, colourId, surfaceId);
  const swatch = explorer.material[colourId]?.[surfaceId]?.swatch ?? null;
  // Round 17, wave 5: «Ζητήστε δείγματα» asks for samples of the chosen pair. Following the link, the form is set to
  // samples with the pair attached as a choice (selectionEnquiry), as the visitor has it at that moment; a pair the band
  // strikes through is never attached. Without scripts the link leads to the form with the collection alone: the server
  // cannot know a choice the visitor made in the page.
  const struck = options.find((option) => option.value === colourId)?.status === "unavailable";
  // Round 17, wave 5 (Faces & Figures): a surface the record states no size row for has no «Διαθέσιμα μεγέθη» to list, so
  // the line is not drawn; the request and the save toggle stay.
  const rows = rowsFor(explorer.formats[surfaceId], colourId);
  const askSamples = (): void => {
    prefillEnquiry({ type: "samples", context: struck ? [] : [selectionEnquiry(explorer, choice, explorer.formats[surfaceId])], focus: true });
  };
  return (
    <div className="fb-tile-colours">
      <div className="fb-tile-slabs fb-tile-slabs--choose">
        <SwatchGroup legend={legend} options={options} size="lg" max={Math.max(options.length, 1)} value={colourId} onValueChange={setColourId} imageSizes={SLAB_SIZES} />
      </div>
      <div className="fb-tile-colours__detail">
        <SurfaceControl legend={ds("surface")} description={choice.surface.description} surfaces={explorer.surfaces} group={surfaces} />
        <div className="fb-tile-colours__sizes">
          {rows.length === 0 ? null : <SizeList heading={t("availableSizes")} tag={`${choice.colour.name} · ${choice.surface.name}`} rows={rows} legend={explorer.legend} />}
          <div className="fb-actions" onClickCapture={(event) => (event.target instanceof Element && event.target.closest("a[href]") !== null ? askSamples() : undefined)}>
            <EnquiryAction variant="secondary" enquiryHref={enquiryHref}>
              {ds("requestSamples")}
            </EnquiryAction>
            <SaveToggle variant="secondary" item={selectionItem(explorer, choice, swatch, explorer.formats[surfaceId])} />
          </div>
        </div>
      </div>
    </div>
  );
}
