// The shape of a record the agent puts, checked before the site's schema sees it (lib/agent-api/records.ts): its
// longest list, its widest object, its depth and its count of values, each against RECORD_LIMITS
// (lib/agent-api/limits.ts), which give the site's own records ample room. A record over one of them is refused with
// one problem, so that neither the schema's checks nor the problems they would list can grow with what the agent sends:
// a list of half a million numbers would make half a million problems, and a deep enough value would overflow the
// schema's stack. The walk keeps its own stack, so no depth of input can overflow this one.
import { RECORD_LIMITS } from "./limits.ts";

interface Pending {
  readonly value: unknown;
  readonly depth: number;
}

/** Why `value` is too large to be a record of the site, or null when it is not. */
export function structureProblem(value: unknown): string | null {
  const stack: Pending[] = [{ value, depth: 1 }];
  let nodes = 0;
  for (let item = stack.pop(); item !== undefined; item = stack.pop()) {
    nodes += 1;
    if (nodes > RECORD_LIMITS.nodes) return `the record holds more than ${RECORD_LIMITS.nodes} values in all`;
    if (item.depth > RECORD_LIMITS.depth) return `the record nests deeper than ${RECORD_LIMITS.depth} levels`;
    const { value: current, depth } = item;
    if (Array.isArray(current)) {
      if (current.length > RECORD_LIMITS.arrayLength) return `the record has a list of more than ${RECORD_LIMITS.arrayLength} items`;
      for (const child of current) stack.push({ value: child, depth: depth + 1 });
    } else if (typeof current === "object" && current !== null) {
      const children = Object.values(current);
      if (children.length > RECORD_LIMITS.objectKeys) return `the record has an object of more than ${RECORD_LIMITS.objectKeys} keys`;
      for (const child of children) stack.push({ value: child, depth: depth + 1 });
    }
  }
  return null;
}
