// The schematic front view of a composition, after the original template (tpl.modulesSvg in
// design-system/vendor/components/bundle.js): each unit drawn to scale from the manufacturer's widths and height, its
// label and fitting above it, its width dimensioned in millimetres under it, the height beside the first unit, and the
// fitting a unit is drawn with. Only what the source dimensions is drawn. The drawing names itself in words for
// assistive technology: «Σύνθεση: …; ύψος … mm». The coordinates come from modules-geometry.ts.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { modulesGeometry, type CompositionUnit, type UnitShapes } from "./modules-geometry";

/**
 * The part of a programme the drawing reads, under the original package's names
 * (design-system/vendor/components/index.d.ts, Programme).
 */
export interface ModulesDrawingProps {
  /** The units of the photographed composition, left to right; at least one. */
  readonly composition: readonly CompositionUnit[];
  /** The units' height in millimetres. */
  readonly dims: { readonly height: number };
}

/** The tap's stroke, as the template draws it: the strong border colour, heavier than a dimension line. */
const TAP_STYLE = { stroke: "var(--color-border-strong)", strokeWidth: "1.5" } as const;

function Unit({ unit, shapes }: { readonly unit: CompositionUnit; readonly shapes: UnitShapes }): ReactElement {
  const { box, axis, lid, tap, label, fit, widthText } = shapes;
  return (
    <>
      <rect className="m-box" x={box.x} y={box.y} width={box.width} height={box.height} />
      <line className="m-dim" x1={axis.x1} y1={axis.y1} x2={axis.x2} y2={axis.y2} strokeDasharray="2 4" />
      {lid && <rect className="m-fit" x={lid.x} y={lid.y} width={lid.width} height={lid.height} />}
      {tap && <path className="m-dim" d={tap} style={TAP_STYLE} />}
      <text x={label.x} y={label.y} textAnchor="middle">
        {unit.label}
      </text>
      {fit && (
        <text className="m-small" x={fit.x} y={fit.y} textAnchor="middle">
          {unit.fit}
        </text>
      )}
      <path className="m-dim" d={shapes.dimension} />
      <text x={widthText.x} y={widthText.y} textAnchor="middle">
        {`${unit.width} mm`}
      </text>
    </>
  );
}

/** The units as the drawing's name lists them: label, fitting and width. */
function describeUnits(units: readonly CompositionUnit[]): string {
  return units.map((unit) => `${unit.label}${unit.fit ? ` ${unit.fit}` : ""} ${unit.width} mm`).join(", ");
}

export function ModulesDrawing({ composition, dims: { height } }: ModulesDrawingProps): ReactElement {
  const t = useTranslations("tpl.modulesSvg");
  const geometry = modulesGeometry(composition, height);
  // Both values go in as strings, so that ICU does not format the numbers.
  const name = t("label", { modules: describeUnits(composition), height: String(height) });
  return (
    <svg className="ad-modules" viewBox={geometry.viewBox} role="img" aria-label={name}>
      {composition.map((unit, index) => (
        <Unit key={index} unit={unit} shapes={geometry.units[index]} />
      ))}
      <path className="m-dim" d={geometry.heightDimension} />
      <text x={geometry.heightText.x} y={geometry.heightText.y} textAnchor="end">
        {height}
      </text>
      <text className="m-small" x={geometry.heightUnit.x} y={geometry.heightUnit.y} textAnchor="end">
        mm
      </text>
    </svg>
  );
}
