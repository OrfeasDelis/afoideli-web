// A size as the list prints it: the supplier's own words, with «cm» added, after a non-breaking space, only when the size
// names no unit of its own.
// Sizes arrive as printed («60x120», «60x120 cm», «5x30 cm - 2”x12”»); adding the unit to every one printed it twice on
// the sizes that already carry it («60x120 cm cm» on Glam Luxe, DIN and Kore).

/** A unit of length the supplier may print in a size: cm, mm, m, or inches written with ″, ”, " or in. */
const HAS_UNIT = /(\d\s*(cm|mm|m|in)\b)|[″”"]/iu;

export function sizeWithUnit(format: string): string {
  return HAS_UNIT.test(format) ? format : `${format} cm`;
}

/** A size printed in millimetres or metres («width 190 mm.», «600x1200 mm», «2,80 m»): a metric unit other than the centimetre. */
const OTHER_METRIC = /\d\s*(mm|m)\b/iu;

/**
 * The unit a size column's heading names (round 17, wave 5): centimetres, as the system's table writes «Μέγεθος (cm)»,
 * unless a row prints its size in millimetres or metres (Impregnati's formats), when the heading names none and each row
 * says its own. A size in centimetres beside its inches («120x280 - 48”x112”») is still in centimetres.
 */
export function headingUnit(formats: readonly string[]): "cm" | null {
  return formats.some((format) => OTHER_METRIC.test(format)) ? null : "cm";
}
