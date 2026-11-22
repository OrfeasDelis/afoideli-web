// SITE_PLAN.md 2.8, Gates and Stages.
//   Every stage: a placeholder record holds no measured value (every number but an image's pixel size and the listing
//   order); a swatch is an image path, never a colour value.
//   Production only: the site record is published; a published record names a source, has no flags, has cleared
//   rights on every image with a file and no null inside a declared row (format rows, technical rows, key facts; a
//   technical row whose source prints no norm holds "", which passes, and null is a norm no one has read);
//   and references no hidden record. Values stored as printed are kept so by the schemas' types (strings as
//   printed, millimetres as numbers) and by lib/format.ts, which never rounds.
import { problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { ContentIndex, RecordEntry } from "./records.ts";
import { describeTarget, referencesOf, targetStatus } from "./references.ts";
import { isFormatRow, isImageRef, isMaterialImage, isObject, isOption, isSpecRow, isTechRow, walk } from "./walk.ts";
import type { Node } from "./walk.ts";

const IMAGE_PATH = /^\/(?!\/)[^\s?#\\]*\.(?:png|jpe?g|webp|gif|avif)$/i;
const COLOUR_LIKE = /^#|^[a-z-]+\(|^[a-z]+$/i;

/** The numbers a placeholder may hold: the listing order, an image's pixel size, and a finish's gallery position (3.6, item 13), none of them a measurement. */
function isPixelSizeOrOrder({ path, parent }: Node): boolean {
  const key = path[path.length - 1];
  if (path.length === 1 && key === "order") return true;
  if (key === "image" && isOption(parent)) return true;
  return (key === "width" || key === "height") && isImageRef(parent);
}

export function placeholderGate(entries: readonly RecordEntry[]): Problem[] {
  return entries
    .filter((entry) => entry.status === "placeholder")
    .flatMap((entry) =>
      [...walk(entry.data)]
        .filter((node) => typeof node.value === "number" && !isPixelSizeOrOrder(node))
        .map(({ path, value }) =>
          problem(entry.file, path, "gate-placeholder", `a placeholder record holds no measured value: ${String(value)} stays null, or the list empty, until a source states it`),
        ),
    );
}

export function swatchGate(entries: readonly RecordEntry[]): Problem[] {
  return entries.flatMap((entry) =>
    [...walk(entry.data)].flatMap(({ path, value }) => {
      if (!(isOption(value) || isMaterialImage(value)) || typeof value.swatch !== "string" || IMAGE_PATH.test(value.swatch)) return [];
      const what = COLOUR_LIKE.test(value.swatch) ? "is a colour value" : "is not an image path";
      return [
        problem(entry.file, [...path, "swatch"], "gate-swatch", `"${value.swatch}" ${what}: a swatch is the manufacturer's material image, a path under public/ ending .png, .jpg, .webp, .gif or .avif`),
      ];
    }),
  );
}

const NULL_IN_ROW = "a published record has no null inside a declared row: state the value as the source prints it, or remove the row";
/** A technical row's norm: null is a norm no one has read; a row whose source prints none holds "" (round 17, wave 6). */
const NULL_NORM = 'a published record has no technical norm no one has read: state it as the source prints it, "" where the source prints none, or remove the row';

interface NullInRow {
  readonly path: readonly (string | number)[];
  readonly message: string;
}

const atPath = (path: readonly (string | number)[], message = NULL_IN_ROW): NullInRow => ({ path, message });

function nullsInRows({ path, value }: Node): NullInRow[] {
  if (isFormatRow(value)) {
    return [
      ...(value.thickness === null ? [atPath([...path, "thickness"])] : []),
      ...Object.entries(value.codes).flatMap(([key, code]) => (code === null ? [atPath([...path, "codes", key])] : [])),
    ];
  }
  if (isTechRow(value)) {
    return [
      ...(value.norm === null ? [atPath([...path, "norm"], NULL_NORM)] : []),
      ...value.values.flatMap((item, i) => (item === null ? [atPath([...path, "values", i])] : [])),
    ];
  }
  return isSpecRow(value) && value.value === null ? [atPath([...path, "value"])] : [];
}

function publishedRecord(entry: RecordEntry, index: ContentIndex): Problem[] {
  const data = isObject(entry.data) ? entry.data : {};
  const sources = Array.isArray(data.sources) ? data.sources : null;
  const flags = Array.isArray(data.flags) ? data.flags : [];
  const nodes = [...walk(entry.data)];
  return [
    ...(sources !== null && sources.length === 0 ? [problem(entry.file, ["sources"], "gate-published", "a published record names at least one source")] : []),
    ...(flags.length ? [problem(entry.file, ["flags"], "gate-published", `a published record has no flags; resolve: ${flags.join("; ")}`)] : []),
    ...nodes.flatMap(({ path, value }) =>
      isImageRef(value) && value.src !== null && value.rights !== "cleared"
        ? [problem(entry.file, [...path, "rights"], "gate-published", `"${value.rights}": an image with a file on a published record has cleared rights`)]
        : [],
    ),
    ...nodes.flatMap(nullsInRows).map(({ path, message }) => problem(entry.file, path, "gate-published", message)),
    ...referencesOf(entry).flatMap(({ path, target }) => {
      const status = targetStatus(target, index);
      return status === null || status === "published"
        ? []
        : [problem(entry.file, path, "gate-hidden", `${describeTarget(target)} is ${status}, not published: a published record cannot reference a hidden one`)];
    }),
  ];
}

export function publishGates(entries: readonly RecordEntry[], index: ContentIndex): Problem[] {
  const site = entries.find((entry) => entry.kind === "settings");
  const siteProblem =
    site && site.status !== "published"
      ? [problem(site.file, ["status"], "gate-published", `"${String(site.status)}": the production stage serves the site only when its record is published`)]
      : [];
  return [...siteProblem, ...entries.filter((entry) => entry.status === "published").flatMap((entry) => publishedRecord(entry, index))];
}
