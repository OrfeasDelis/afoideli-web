// A readable difference between two JSON records, for npm run agent:review: one line per value added, removed or changed,
// named by its field path in the site's own notation (lib/content/problems.ts: "media.hero.src", "facts[2]"). Lists are
// compared position by position, so an item inserted at the front shows as every item after it changed.
import { formatPath } from "../../../lib/content/problems.ts";
import type { PathSegment } from "../../../lib/content/problems.ts";

export type ChangeKind = "added" | "removed" | "changed";

export interface JsonChange {
  readonly path: string;
  readonly kind: ChangeKind;
  readonly before?: unknown;
  readonly after?: unknown;
}

/** A value shown in a line is cut to this many characters. */
const MAX_SHOWN = 120;

function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function named(at: readonly PathSegment[]): string {
  return at.length === 0 ? "(the whole record)" : formatPath(at);
}

export function diffJson(before: unknown, after: unknown, at: readonly PathSegment[] = []): JsonChange[] {
  if (isPlain(before) && isPlain(after)) {
    const keys = [...Object.keys(after), ...Object.keys(before).filter((key) => !Object.hasOwn(after, key))];
    return keys.flatMap((key): JsonChange[] => {
      if (!Object.hasOwn(before, key)) return [{ path: named([...at, key]), kind: "added", after: after[key] }];
      if (!Object.hasOwn(after, key)) return [{ path: named([...at, key]), kind: "removed", before: before[key] }];
      return diffJson(before[key], after[key], [...at, key]);
    });
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    return Array.from({ length: Math.max(before.length, after.length) }, (_, index) => index).flatMap((index): JsonChange[] => {
      if (index >= before.length) return [{ path: named([...at, index]), kind: "added", after: after[index] }];
      if (index >= after.length) return [{ path: named([...at, index]), kind: "removed", before: before[index] }];
      return diffJson(before[index], after[index], [...at, index]);
    });
  }
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ path: named(at), kind: "changed", before, after }];
}

export function showValue(value: unknown): string {
  const text = JSON.stringify(value) ?? "undefined";
  return text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN - 1)}…` : text;
}

/** One line per change: "+ path: value", "- path: value", "~ path: before -> after". */
export function formatChanges(changes: readonly JsonChange[]): string[] {
  return changes.map((change) => {
    if (change.kind === "added") return `+ ${change.path}: ${showValue(change.after)}`;
    if (change.kind === "removed") return `- ${change.path}: ${showValue(change.before)}`;
    return `~ ${change.path}: ${showValue(change.before)} -> ${showValue(change.after)}`;
  });
}
