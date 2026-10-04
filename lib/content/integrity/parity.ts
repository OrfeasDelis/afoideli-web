// Integrity rule 5 (SITE_PLAN.md 2.8): every Localized has non-empty Greek and English, and either both carry
// [PLACEHOLDER] or neither does. An empty side is reported alone, not again as a parity break. Lines stored by
// language (a showroom's address, kept in the system's shape) are held to the same rule line for line, since an entry
// never exists in one language only (2.7, item 1): both languages have lines, as many in Greek as in English, and
// each pair of lines carries [PLACEHOLDER] in both or in neither.
import { PLACEHOLDER } from "../constants.ts";
import { problem } from "../problems.ts";
import type { PathSegment, Problem } from "../problems.ts";
import type { RecordEntry } from "./records.ts";
import { isLocalized, isLocalizedLines, walk } from "./walk.ts";

type Side = "el" | "en";

const SIDES: readonly Side[] = ["el", "en"];
const LANGUAGE: Readonly<Record<Side, string>> = { el: "Greek", en: "English" };

/** The one side that carries [PLACEHOLDER] when the other does not, or null when they agree. */
function placeholderOnly(el: string, en: string): Side | null {
  const inGreek = el.includes(PLACEHOLDER);
  if (inGreek === en.includes(PLACEHOLDER)) return null;
  return inGreek ? "el" : "en";
}

function onlyIn(side: Side): string {
  return `${PLACEHOLDER} in ${LANGUAGE[side]} only: both languages carry it or neither does`;
}

function lines(count: number, side: Side): string {
  return `${count} ${LANGUAGE[side]} line${count === 1 ? "" : "s"}`;
}

function checkText(file: string, path: readonly PathSegment[], value: { readonly el: string; readonly en: string }): Problem[] {
  const empty = SIDES.filter((side) => value[side].trim() === "").map((side) =>
    problem(file, [...path, side], "rule-5", `the ${LANGUAGE[side]} text is empty`),
  );
  if (empty.length) return empty;
  const only = placeholderOnly(value.el, value.en);
  return only === null ? [] : [problem(file, path, "rule-5", onlyIn(only))];
}

function checkLines(file: string, path: readonly PathSegment[], value: { readonly el: readonly string[]; readonly en: readonly string[] }): Problem[] {
  const empty = SIDES.filter((side) => value[side].length === 0).map((side) =>
    problem(file, [...path, side], "rule-5", `there are no ${LANGUAGE[side]} lines`),
  );
  if (empty.length) return empty;
  if (value.el.length !== value.en.length) {
    return [problem(file, path, "rule-5", `${lines(value.el.length, "el")} and ${lines(value.en.length, "en")}: each line is written in both languages`)];
  }
  // The lengths are equal here, so every Greek line has its English line.
  return value.el.flatMap((el, index) => {
    const only = placeholderOnly(el, value.en[index]);
    return only === null ? [] : [problem(file, path, "rule-5", `line ${index + 1}: ${onlyIn(only)}`)];
  });
}

export function checkParity(entries: readonly RecordEntry[]): Problem[] {
  return entries.flatMap((entry) =>
    [...walk(entry.data)].flatMap(({ path, value }): Problem[] => {
      if (isLocalized(value)) return checkText(entry.file, path, value);
      if (isLocalizedLines(value)) return checkLines(entry.file, path, value);
      return [];
    }),
  );
}
