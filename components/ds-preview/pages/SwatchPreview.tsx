// The Swatch preview (design-system/vendor/components/Swatch/preview.html): a swatch in each state (default, hover,
// focus, selected, confirmed unavailable, unknown) and size, then four groups of real colours and textures, and Fantini
// Nostromo's ten finishes by name, since no manufacturer images were supplied. The groups are the site's SwatchGroup,
// live; the names group is its plain segmented control, named by its legend, which repeats the choice, and its caption
// follows the group. The unknown option's note is the site's «Κατόπιν ερωτήματος» in the page's language; the other
// labels, legends and notes are the preview's own, in its Greek. Each swatch of the states row sits alone in a radio
// group of its own, to show one state or size, so it has nothing to choose between, as in the package's preview, whose
// script binds only the groups; the caption under the row says that here they do nothing: the content rules want every
// control to work or to state its limitation next to it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Swatch, SwatchGroup } from "@/components/ui/Swatch";
import { swatchGroupProps, swatchProps } from "../demo/props/swatch";
import { giant, kore, pierreVive, pierreViveMaterial, sensiTerre } from "../demo/records";
import { Column, DemoRow, DemoTitle, gap, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

const loire = { id: "loire", name: "Loire", swatch: pierreViveMaterial("loire", "noble").swatch };

/** Fantini Nostromo's finishes as afoideli.gr lists them; the preview chooses the third. */
const NOSTROMO = [
  "Black matt",
  "Brushed Stainless Steel",
  "Chrome",
  "Deep Black PVD",
  "Matt British Gold PVD",
  "Matt Copper PVD",
  "Matt Gun Metal PVD",
  "Pure Brass PVD",
  "Raw Metal PVD",
  "White Matt",
] as const;

/** A state cell: its label names the preview's radiogroup around the swatches it shows. */
function SwatchState({ label, calls }: { readonly label: string; readonly calls: readonly (readonly unknown[])[] }): ReactElement {
  return (
    <StateCell label={label}>
      <div role="radiogroup" aria-label={label} style={{ display: "flex", gap: gap(16), alignItems: "flex-end" }}>
        {calls.map((args, index) => (
          <Swatch key={index} {...swatchProps(args)} />
        ))}
      </div>
    </StateCell>
  );
}

function States(): ReactElement {
  const ds = useTranslations("ds");
  const trace = { id: "trace", name: "Trace", swatch: pierreViveMaterial("loire", "trace").swatch, status: "unavailable", note: "Όχι σε 120×120" };
  const other = { id: "other", name: "Άλλη επιφάνεια", status: "unknown", note: ds("onRequest") };
  return (
    <>
      <DemoRow>
        <SwatchState label="Default" calls={[[loire, {}]]} />
        <SwatchState label="Hover" calls={[[loire, { state: "is-hover" }]]} />
        <SwatchState label="Focus" calls={[[loire, { state: "is-focus" }]]} />
        <SwatchState label="Selected" calls={[[loire, { checked: true }]]} />
        <SwatchState label="Confirmed unavailable" calls={[[trace, {}]]} />
        <SwatchState label="Unknown: ask, don’t guess" calls={[[other, {}]]} />
        <SwatchState label="Sizes: sm 32 · md 48 · lg 64" calls={[[loire, { size: "sm" }], [loire, {}], [loire, { size: "lg" }]]} />
      </DemoRow>
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        «{loire.name}» and «{other.name}» each show one state or size, alone in a group of their own, so here they do nothing. The
        groups below are live.
      </p>
    </>
  );
}

export function SwatchPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const noble = pierreVive.colours.map((colour) => ({ id: colour.id, name: colour.name, swatch: pierreViveMaterial(colour.id, "noble").swatch }));
  const column = { display: "grid", gap: gap(40) } as const;
  return (
    <PreviewMain name="swatch" locale={lang}>
      <DemoTitle>States</DemoTitle>
      <States />
      <div className="ad-cols" style={{ marginTop: gap(48) }}>
        <Column span={6} style={column}>
          <SwatchGroup {...swatchGroupProps([noble, { lang, legend: "Pierre Vive · χρώμα", size: "lg", checked: "orval" }])} />
          <SwatchGroup {...swatchGroupProps([sensiTerre.colours, { lang, legend: "SensiTerre · χρώμα", checked: "mattone" }])} />
          <SwatchGroup {...swatchGroupProps([kore.colours, { lang, legend: "Kore · χρώμα", checked: "forest" }])} />
        </Column>
        <Column span={6} style={column}>
          <SwatchGroup
            {...swatchGroupProps([giant.colours, { lang, legend: "Giant · υφή (8, οι 6 πρώτες ορατές)", max: 6, checked: "nativa-aurum-vena" }])}
          />
          <div>
            <SwatchGroup
              legend="Fantini Nostromo · φινίρισμα"
              options={NOSTROMO.map((name, index) => ({ value: String(index), name, swatch: null }))}
              max={NOSTROMO.length}
              defaultValue="2"
            />
            <p className="ad-caption" style={{ marginTop: "var(--space-2)" }}>
              Finish names from afoideli.gr. No manufacturer images supplied, so no colour chips are drawn: a tinted square would be an
              invented colour.
            </p>
          </div>
        </Column>
      </div>
    </PreviewMain>
  );
}
