// The range: what the record offers to choose from. With colours, surfaces and material images, the system's range
// explorer (colour × surface, the close-up and the sizes with codes); with colours alone, the system's swatch group,
// the surfaces listed beside it with their descriptions and thicknesses as recorded; for a made-to-measure family, one
// paragraph naming the door types (no picking, DECISIONS.md 2026-10-08). The three option states stay the system's:
// documented, unavailable (struck through) and unknown («Κατόπιν ερωτήματος»).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { RangeExplorer } from "@/components/ds/RangeExplorer";
import { SwatchGroup } from "@/components/ds/Swatch";
import { materialsText } from "@/components/prototype/poetica-editorial";
import type { CollectionView, SurfaceView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { doorTypes, explorerProps, optionsWord, rangeTitle, showsExplorer, swatchOption, type Family } from "./model";

/** Said where the range is a family's finishes and each product has a page of its own. */
const FINISHES_NOTE = "Τα φινιρίσματα που αναγράφονται για κάθε είδος βρίσκονται στη σελίδα του.";

/** The surfaces with their descriptions and thicknesses as recorded (also the tile layout's surfaces tab, round 15). */
export function Surfaces({ surfaces }: { readonly surfaces: readonly SurfaceView[] }): ReactElement {
  return (
    <div className="fb-collection-surfaces">
      <h3 className="fb-collection-subhead">Επιφάνειες</h3>
      <dl>
        {surfaces.map((surface) => {
          const details = [surface.desc, surface.thickness.join(" / ")].filter((part) => part !== undefined && part !== "");
          return (
            <div key={surface.id}>
              <dt>{surface.name}</dt>
              {details.length === 0 ? null : <dd>{details.join(" · ")}</dd>}
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function RangeSection({ view, family }: { readonly view: CollectionView; readonly family: Family }): ReactElement {
  const ds = useTranslations("ds");
  const title = rangeTitle(view, family);
  if (family.options === "door-types") {
    return (
      <CollectionSection id="range" kicker="Υλικά" title={title}>
        <p className="fb-collection-text">{materialsText(view.name, doorTypes(view))}</p>
      </CollectionSection>
    );
  }
  const note = family.options === "finishes" && view.products.total > 0 ? FINISHES_NOTE : undefined;
  if (showsExplorer(view, family)) {
    return (
      <CollectionSection id="range" kicker="Γκάμα" title={title} note={note}>
        <RangeExplorer {...explorerProps(view)} enquiryHref={view.enquiry.href} />
      </CollectionSection>
    );
  }
  // The source's own word for its options when the record gives one (Giant's «Υφές»), else the family's singular.
  const own = optionsWord(view, family);
  const legend = own !== optionsWord({ colours: [] }, family) ? own : family.options === "colours" ? ds("colour") : "Φινίρισμα";
  return (
    <CollectionSection id="range" kicker="Γκάμα" title={title} note={note}>
      <div className={view.colours.length > 0 && view.surfaces.length > 0 ? "fb-collection-range fb-collection-range--two" : "fb-collection-range"}>
        {view.colours.length > 0 ? <SwatchGroup legend={legend} options={view.colours.map(swatchOption)} size="lg" /> : null}
        {view.surfaces.length > 0 ? <Surfaces surfaces={view.surfaces} /> : null}
      </div>
    </CollectionSection>
  );
}
