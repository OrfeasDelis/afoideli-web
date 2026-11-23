// content/ holds no placeholder record (round 17: R-14 made the placeholder seed test fixtures, tests/fixtures/seed;
// CN-09 had the agent API refuse one; wave 9, the owner's «Yes» to «Should npm run content:check itself refuse placeholder
// records?»). One rule, read by npm run content:check (scripts/content-check.ts), by the agent API at a put and at a
// validation (lib/agent-api/records.ts and overlay.ts), and by the test that content/ holds none
// (tests/content/seed-fixtures.test.ts). It is a rule of the folder the site serves, not of every content set: the
// loader and the integrity pass still take a placeholder record, which the tests' fixtures are, and keep their own
// placeholder rules (placeholders.ts, gates.ts).
import { problem, sortProblems } from "../problems.ts";
import type { Problem } from "../problems.ts";

export const NO_PLACEHOLDER_RECORD =
  'content/ holds no placeholder record: write it with status "review", the sources it was made from, copy not yet ' +
  'written beginning with "[PLACEHOLDER] ", and null for each value no source gives, with a sentence in unknown';

const statusOf = (value: unknown): unknown =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Readonly<Record<string, unknown>>).status : undefined;

/** The problem of a record whose status is "placeholder", which content/ never holds; null for any other value. */
export function placeholderStatusProblem(file: string, value: unknown): Problem | null {
  return statusOf(value) === "placeholder" ? problem(file, ["status"], "gate-placeholder", NO_PLACEHOLDER_RECORD) : null;
}

/** Every record of a content folder (content-relative path to its parsed JSON) whose status is "placeholder", in report order. */
export function placeholderRecordProblems(files: Readonly<Record<string, unknown>>): Problem[] {
  return sortProblems(Object.entries(files).flatMap(([file, value]) => placeholderStatusProblem(file, value) ?? []));
}
