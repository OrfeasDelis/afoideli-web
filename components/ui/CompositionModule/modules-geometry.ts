// The arithmetic of the schematic front view, exactly as the original template computes it (tpl.modulesSvg in
// design-system/vendor/components/bundle.js), so that the drawing matches it to the last digit: a view 760 wide, the
// units scaled to share 660 of it from x = 64 and drawn to the same scale from y = 104, every coordinate written as the
// template writes it: with one decimal where it rounds, in full where it does not. The operations keep the template's
// order, since floating-point sums depend on it.

/** One unit of a composition, as the manufacturer dimensions it, in the page's language. */
export interface CompositionUnit {
  /** «Γωνιακή μονάδα». */
  readonly label: string;
  /** The width in millimetres, as dimensioned. */
  readonly width: number;
  /** What the unit is fitted with («με ψησταριά»), or null. */
  readonly fit: string | null;
  /**
   * The fitting drawn above the unit: a barbecue's lid or a sink's tap. The original draws them over the units its
   * demo calls "central" and "corner-b"; a view names them, so that any composition can have them.
   */
  readonly mark?: "barbecue" | "sink";
}

/** A rectangle's or a text's position, as attribute values. */
export interface Box {
  readonly x: string;
  readonly y: string;
  readonly width: string;
  readonly height: string;
}

export interface Point {
  readonly x: string;
  readonly y: string;
}

/** The shapes of one unit, in the order the template draws them. */
export interface UnitShapes {
  readonly box: Box;
  /** The dashed centre line. */
  readonly axis: { readonly x1: string; readonly y1: string; readonly x2: string; readonly y2: string };
  /** The barbecue's lid, above the unit. */
  readonly lid?: Box;
  /** The sink's tap, as a path. */
  readonly tap?: string;
  readonly label: Point;
  readonly fit?: Point;
  /** The width's dimension line under the unit, as a path. */
  readonly dimension: string;
  readonly widthText: Point;
}

export interface ModulesGeometry {
  readonly viewBox: string;
  readonly units: readonly UnitShapes[];
  /** The height's dimension line, left of the units, as a path. */
  readonly heightDimension: string;
  readonly heightText: Point;
  readonly heightUnit: Point;
}

/** The view's width, the units' left edge and the width they share. */
const VIEW_WIDTH = 760;
const LEFT = 64;
const SHARED_WIDTH = 660;
/** The units' top edge; the labels and fittings are written above it. */
const TOP = 104;

/** A barbecue's lid: a box 22 high over the middle 68% of a unit that starts at x and is w wide. */
function lidBox(x: number, w: number): Box {
  return { x: (x + w * 0.16).toFixed(1), y: String(TOP - 22), width: (w * 0.68).toFixed(1), height: "22" };
}

/** A sink's tap: up 24 from the unit's top at 62% of its width, then 14 across. */
function tapPath(x: number, w: number): string {
  return `M${(x + w * 0.62).toFixed(1)} ${TOP}v-24h14`;
}

function unitShapes(unit: CompositionUnit, x: number, w: number, h: number): UnitShapes {
  const centre = (x + w / 2).toFixed(1);
  const dy = TOP + h + 22;
  const left = (x + 2).toFixed(1);
  const right = (x + w - 2).toFixed(1);
  return {
    box: { x: x.toFixed(1), y: String(TOP), width: w.toFixed(1), height: h.toFixed(1) },
    axis: { x1: centre, y1: String(TOP + 8), x2: centre, y2: (TOP + h - 8).toFixed(1) },
    lid: unit.mark === "barbecue" ? lidBox(x, w) : undefined,
    tap: unit.mark === "sink" ? tapPath(x, w) : undefined,
    label: { x: centre, y: String(TOP - 62) },
    fit: unit.fit ? { x: centre, y: String(TOP - 44) } : undefined,
    dimension: `M${left} ${dy}H${right}M${left} ${dy - 5}v10M${right} ${dy - 5}v10`,
    widthText: { x: centre, y: String(dy + 18) },
  };
}

/** The front view's shapes for one composition; throws when it has no unit, or no width to scale by. */
export function modulesGeometry(units: readonly CompositionUnit[], height: number): ModulesGeometry {
  const total = units.reduce((sum, unit) => sum + unit.width, 0);
  if (units.length === 0 || !(total > 0)) throw new RangeError("A composition's front view needs at least one unit with a width");
  const scale = SHARED_WIDTH / total;
  const h = height * scale;
  // Each unit starts where the one before it ends, summed in order as the template's `x += w` does.
  const starts = units.reduce<readonly number[]>((xs, unit) => [...xs, xs[xs.length - 1] + unit.width * scale], [LEFT]);
  const bottom = (TOP + h).toFixed(1);
  return {
    viewBox: `0 0 ${VIEW_WIDTH} ${Math.ceil(TOP + h + 52)}`,
    units: units.map((unit, index) => unitShapes(unit, starts[index], unit.width * scale, h)),
    heightDimension: `M${LEFT - 16} ${TOP}V${bottom}M${LEFT - 21} ${TOP}h10M${LEFT - 21} ${bottom}h10`,
    heightText: { x: String(LEFT - 24), y: (TOP + h / 2 + 4).toFixed(1) },
    heightUnit: { x: String(LEFT - 24), y: (TOP + h / 2 + 20).toFixed(1) },
  };
}
