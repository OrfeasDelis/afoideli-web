// A content record as the agent API takes it and hands it back: the JSON of one file under content/, checked with the
// site's own schema for its place (validateFile, lib/content/schemas/index.ts, the kind classifyFile gave the path), and
// written as content/'s files are written: two-space indentation, LF line ends, a final newline. The record is kept as
// the caller sent it, key order included; the schema only decides whether it may be kept. A record whose status is
// "placeholder" is refused besides: content/ holds none since round 17 (R-14), the placeholder seed being a test fixture
// (tests/fixtures/seed), and the repository's own test fails on one (tests/content/seed-fixtures.test.ts; CN-09).
import { problem } from "../content/problems.ts";
import type { Problem } from "../content/problems.ts";
import { validateFile } from "../content/schemas/index.ts";
import type { ContentPath } from "./paths.ts";
import { structureProblem } from "./structure.ts";

export type RecordCheck = { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly problems: readonly Problem[] };

const NO_PLACEHOLDER =
  'content/ holds no placeholder record: write it with status "review", the sources it was made from, copy not yet ' +
  'written beginning with "[PLACEHOLDER] ", and null for each value no source gives, with a sentence in unknown';

/** The problem of a record whose status is "placeholder", which content/ never holds; null for any other value. */
export function placeholderStatusProblem(file: string, value: unknown): Problem | null {
  const status = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>).status : undefined;
  return status === "placeholder" ? problem(file, ["status"], "placeholder-status", NO_PLACEHOLDER) : null;
}

export type JsonParse = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly message: string };

/** The JSON value of a text, or the parser's message; a leading byte-order mark is dropped, as the site's reader drops it. */
export function parseJson(text: string): JsonParse {
  try {
    return { ok: true, value: JSON.parse(text.replace(/^\u{feff}/u, "")) as unknown };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "the text is not JSON" };
  }
}

/** The bytes content/ holds a record as. */
export function serializeRecord(value: unknown): Uint8Array {
  return Buffer.from(`${JSON.stringify(value, null, 2)}\n`, "utf8");
}

/**
 * The record's bytes when it passes its schema, else every problem with its field path. A record over the shape limits
 * (lib/agent-api/structure.ts) is refused with that one problem before the schema sees it.
 */
export function checkRecord(path: ContentPath, value: unknown): RecordCheck {
  const tooLarge = structureProblem(value);
  if (tooLarge !== null) return { ok: false, problems: [problem(path.path, [], "schema", tooLarge)] };
  const validation = validateFile(path.path, path.kind, value);
  const placeholder = placeholderStatusProblem(path.path, value);
  const problems = [...(validation.ok ? [] : validation.problems), ...(placeholder === null ? [] : [placeholder])];
  return problems.length === 0 ? { ok: true, bytes: serializeRecord(value) } : { ok: false, problems };
}

/** A record read back from the bytes content/ or a changeset holds; null when they are not JSON. */
export function readRecord(bytes: Uint8Array): unknown {
  const parsed = parseJson(Buffer.from(bytes).toString("utf8"));
  return parsed.ok ? parsed.value : null;
}
