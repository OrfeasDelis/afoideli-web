// A size as the list prints it: the supplier's own words, with «cm» added, after a non-breaking space, only when the size
// names no unit of its own.
// Sizes arrive as printed («60x120», «60x120 cm», «5x30 cm - 2”x12”»); adding the unit to every one printed it twice on
// the sizes that already carry it («60x120 cm cm» on Glam Luxe, DIN and Kore).

/** A unit of length the supplier may print in a size: cm, mm, m, or inches written with ″, ”, " or in. */
const HAS_UNIT = /(\d\s*(cm|mm|m|in)\b)|[″”"]/iu;

export function sizeWithUnit(format: string): string {
  return HAS_UNIT.test(format) ? format : `${format}\u00a0cm`;
}
