// Finishes the maker names as pairs or triples (round 17): Decor Walther's KR TAB lists 36 finishes, each a glass colour
// and a handle («Crystal clear / Chrome»), its STONE HTE 16, each a colour, a metal and a width («Matte White / Chrome /
// 30 cm»). The sheet then offers one choice per part instead of the list of every pair: these are its rules, pure, and
// free of anything the browser should not load (the client component that draws the choice imports them). A pair the
// maker does not list is not offered as a fact: it is asked for («Κατόπιν ερωτήματος»), the system's unknown state.

/** The maker's separator between a finish's parts. */
export const PART_SEPARATOR = " / ";

/** What the choice needs of a finish: the view's own fields, and its name's parts. */
export interface AxisFinish {
  readonly id: string;
  readonly name: string;
  readonly parts: readonly string[];
  /** The finish's note as the record gives it: Decor Walther's article number. */
  readonly note?: string;
  readonly status: "documented" | "unavailable" | "unknown";
}

/** The parts' values, each axis in the order the maker first lists them, and the finishes with their parts. */
export interface FinishAxes {
  readonly axes: readonly (readonly string[])[];
  readonly finishes: readonly AxisFinish[];
}

interface NamedFinish {
  readonly id: string;
  readonly name: string;
  readonly note?: string;
  readonly status: AxisFinish["status"];
}

const unique = (values: readonly string[]): readonly string[] => [...new Set(values)];

/**
 * The finishes as axes, or null when the list should stay a list: unless every name is two parts or more of one shape,
 * each pair is listed once, every part has two values or more, the parts cross (there are more finishes than any one
 * part has values: «A / matt», «B / glossy» is a name and its surface, not two choices), and the choice is shorter than
 * the list (fewer values in all than finishes).
 */
export function finishAxes(finishes: readonly NamedFinish[]): FinishAxes | null {
  if (finishes.length < 2) return null;
  const split = finishes.map((finish) => ({ ...finish, parts: finish.name.split(PART_SEPARATOR).map((part) => part.trim()) }));
  const [first] = split;
  const count = first?.parts.length ?? 0;
  if (count < 2 || split.some((finish) => finish.parts.length !== count || finish.parts.some((part) => part === ""))) return null;
  if (new Set(split.map((finish) => finish.parts.join("\u0000"))).size !== split.length) return null;
  const axes = Array.from({ length: count }, (_, axis) => unique(split.map((finish) => finish.parts[axis] ?? "")));
  const sizes = axes.map((values) => values.length);
  const crosses = split.length > Math.max(...sizes);
  const shorter = sizes.reduce((sum, size) => sum + size, 0) < split.length;
  if (sizes.some((size) => size < 2) || !crosses || !shorter) return null;
  return {
    axes,
    finishes: split.map(({ id, name, parts, note, status }) => ({ id, name, parts, status, ...(note === undefined ? {} : { note }) })),
  };
}

const sameParts = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((part, index) => part === b[index]);

/** What a choice of every part names: the finish the maker lists, with its note; or the pair it does not list, by name. */
export type AxisPick = { readonly finish: string; readonly name: string; readonly note?: string } | { readonly finish: null; readonly name: string };

export function axisChoice(model: FinishAxes, choice: readonly string[]): AxisPick {
  const found = model.finishes.find((finish) => sameParts(finish.parts, choice));
  if (found === undefined) return { finish: null, name: choice.join(PART_SEPARATOR) };
  return { finish: found.id, name: found.name, ...(found.note === undefined ? {} : { note: found.note }) };
}

/** An axis's value and whether the maker lists it with the other parts as chosen. */
export interface AxisValue {
  readonly value: string;
  readonly status: "documented" | "unknown";
}

/**
 * Each axis's values with their state for a choice of every part: documented when the maker lists the value with the
 * other parts as chosen, unknown when it does not (asked for, never refused: the source is silent).
 */
export function axisStates(model: FinishAxes, choice: readonly string[]): readonly (readonly AxisValue[])[] {
  return model.axes.map((values, axis) =>
    values.map((value) => {
      const wanted = choice.map((part, index) => (index === axis ? value : part));
      return { value, status: model.finishes.some((finish) => sameParts(finish.parts, wanted)) ? "documented" : "unknown" };
    }),
  );
}
