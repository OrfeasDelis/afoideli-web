// The difference npm run agent:review shows the owner, every value in full (docs/agent-api.md): one entry per value
// added, removed or changed, named by its field path in the site's own notation (lib/content/problems.ts:
// "media.hero.src", "facts[2]"). A record added is a difference against nothing, every leaf on its own; a record deleted
// likewise. Lists are compared position by position, so an item inserted at the front shows as every item after it
// changed. Values are shown as JSON, so that no line break or quote of a value can end its line, and a long one is
// wrapped over lines, never cut.
import { formatPath } from "../../../lib/content/problems.ts";
import type { PathSegment } from "../../../lib/content/problems.ts";
import { terminalValue } from "./terminal.ts";

export type ChangeKind = "added" | "removed" | "changed";

export interface JsonChange {
  readonly path: string;
  readonly kind: ChangeKind;
  readonly before?: unknown;
  readonly after?: unknown;
}

/** The characters of a value on one line; a longer value goes on over the next lines. */
const WRAP = 100;
const CONTINUED = "      ";

function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function named(at: readonly PathSegment[]): string {
  return at.length === 0 ? "(the whole record)" : formatPath(at);
}

/** Every leaf of a value with its path: an empty object or list counts as a leaf. */
function leaves(value: unknown, at: readonly PathSegment[]): [string, unknown][] {
  if (isPlain(value) && Object.keys(value).length > 0) return Object.entries(value).flatMap(([key, item]) => leaves(item, [...at, key]));
  if (Array.isArray(value) && value.length > 0) return value.flatMap((item, index) => leaves(item, [...at, index]));
  return [[named(at), value]];
}

/** The changes from `before` to `after`; undefined stands for no record (JSON holds no undefined). */
export function diffJson(before: unknown, after: unknown, at: readonly PathSegment[] = []): JsonChange[] {
  if (before === undefined && after === undefined) return [];
  if (before === undefined) return leaves(after, at).map(([path, value]) => ({ path, kind: "added", after: value }));
  if (after === undefined) return leaves(before, at).map(([path, value]) => ({ path, kind: "removed", before: value }));
  if (isPlain(before) && isPlain(after)) {
    const keys = [...Object.keys(after), ...Object.keys(before).filter((key) => !Object.hasOwn(after, key))];
    return keys.flatMap((key) => diffJson(Object.hasOwn(before, key) ? before[key] : undefined, Object.hasOwn(after, key) ? after[key] : undefined, [...at, key]));
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    return Array.from({ length: Math.max(before.length, after.length) }, (_, index) => index).flatMap((index) => diffJson(before[index], after[index], [...at, index]));
  }
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ path: named(at), kind: "changed", before, after }];
}

/** A value as JSON, whole. */
export function showValue(value: unknown): string {
  return JSON.stringify(value) ?? "undefined";
}

/** `text` after `prefix`, WRAP characters to a line, the rest on indented lines below. */
function wrapped(prefix: string, text: string): string[] {
  const characters = Array.from(text);
  const lines: string[] = [];
  for (let start = 0; start < characters.length || lines.length === 0; start += WRAP) {
    lines.push(`${lines.length === 0 ? prefix : CONTINUED}${characters.slice(start, start + WRAP).join("")}`);
  }
  return lines;
}

/** Each change in full: "+ path: value", "- path: value", or "~ path" with the value it was and the value it will be. */
export function formatChanges(changes: readonly JsonChange[]): string[] {
  return changes.flatMap((change) => {
    const path = terminalValue(change.path);
    if (change.kind === "added") return wrapped(`+ ${path}: `, showValue(change.after));
    if (change.kind === "removed") return wrapped(`- ${path}: `, showValue(change.before));
    return [`~ ${path}`, ...wrapped("    was ", showValue(change.before)), ...wrapped("    now ", showValue(change.after))];
  });
}
