// SITE_PLAN.md 2.8, Placeholders: a string that is not a confirmed fact begins with the literal "[PLACEHOLDER] " and
// names its slot; a record that holds one has status placeholder or review. Checked in every stage, so a published
// record can never carry a placeholder.
import { PLACEHOLDER } from "../constants.ts";
import { formatPath, problem } from "../problems.ts";
import type { Problem } from "../problems.ts";
import type { RecordEntry } from "./records.ts";
import { walk } from "./walk.ts";

const SHOWN_PATHS = 5;
const EXAMPLE = `"${PLACEHOLDER} Collection introduction, two sentences at most"`;

function isWellFormed(text: string): boolean {
  return text.startsWith(`${PLACEHOLDER} `) && text.slice(PLACEHOLDER.length + 1).trim() !== "";
}

function placeholderStrings(entry: RecordEntry): { path: readonly (string | number)[]; text: string }[] {
  return [...walk(entry.data)].flatMap(({ path, value }) =>
    typeof value === "string" && value.includes(PLACEHOLDER) ? [{ path, text: value }] : [],
  );
}

export function checkPlaceholders(entries: readonly RecordEntry[]): Problem[] {
  return entries.flatMap((entry) => {
    const found = placeholderStrings(entry);
    const form = found
      .filter(({ text }) => !isWellFormed(text))
      .map(({ path }) => problem(entry.file, path, "placeholder", `a placeholder begins with "${PLACEHOLDER} " and names its slot, e.g. ${EXAMPLE}`));
    if (entry.status !== "published" || found.length === 0) return form;
    const paths = found.slice(0, SHOWN_PATHS).map(({ path }) => formatPath(path));
    const more = found.length > SHOWN_PATHS ? ` and ${found.length - SHOWN_PATHS} more` : "";
    const where = entry.kind === "navigation" ? "the site is published" : "published";
    return [
      ...form,
      problem(
        entry.file,
        entry.kind === "navigation" ? [] : ["status"],
        "placeholder",
        `${where}, but the record holds ${PLACEHOLDER} at ${paths.join(", ")}${more}: a record with placeholders is placeholder or review`,
      ),
    ];
  });
}
