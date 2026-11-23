// A content record as the agent API takes it and hands it back: the JSON of one file under content/, checked with the
// site's own schema for its place (validateFile, lib/content/schemas/index.ts, the kind classifyFile gave the path), and
// written as content/'s files are written: two-space indentation, LF line ends, a final newline. The record is kept as
// the caller sent it, key order included; the schema only decides whether it may be kept. A record whose status is
// "placeholder" is refused besides: content/ holds none since round 17 (R-14), the placeholder seed being a test fixture
// (tests/fixtures/seed; CN-09). The rule is the site's own, which npm run content:check also reports and the seed test
// reads (lib/content/integrity/placeholder-records.ts, round 17, wave 9).
import { placeholderStatusProblem } from "../content/integrity/placeholder-records.ts";
import { problem } from "../content/problems.ts";
import type { Problem } from "../content/problems.ts";
import { validateFile } from "../content/schemas/index.ts";
import type { ContentPath } from "./paths.ts";
import { structureProblem } from "./structure.ts";

export type RecordCheck = { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly problems: readonly Problem[] };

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
