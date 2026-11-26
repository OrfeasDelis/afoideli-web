// A problem in content/: the file, the field path inside it, the rule it breaks and what to fix. The schemas, the
// integrity pass and the gates all report problems; nothing stops at the first one, so one run lists every fault.

/**
 * Which check found the problem: a file-level check, a schema, one of the five integrity rules (rule-1 to rule-5:
 * identity, references, keys, files and parity, each a module of integrity/), the placeholder rules, a gate, the
 * redirects' rule or the search synonyms' rule.
 */
export type ProblemRule =
  | "file"
  | "schema"
  | "rule-1"
  | "rule-2"
  | "rule-3"
  | "rule-4"
  | "rule-5"
  | "placeholder"
  | "gate-placeholder"
  | "gate-swatch"
  | "gate-published"
  | "gate-hidden"
  | "redirect"
  | "synonyms";

export interface Problem {
  /** Content-relative and POSIX, e.g. "brands/brand-a.json". */
  readonly file: string;
  /** Field path inside the file, e.g. "formats.noble[0].codes.loire"; empty for the whole file. */
  readonly path: string;
  readonly rule: ProblemRule;
  readonly message: string;
}

export type PathSegment = string | number;

/** ["formats", "noble", 0, "codes"] -> "formats.noble[0].codes"; [0, "from"] -> "[0].from". */
export function formatPath(path: readonly PathSegment[]): string {
  return path.reduce<string>((out, segment) => {
    if (typeof segment === "number") return `${out}[${segment}]`;
    return out === "" ? segment : `${out}.${segment}`;
  }, "");
}

export function problem(file: string, path: readonly PathSegment[], rule: ProblemRule, message: string): Problem {
  return { file, path: formatPath(path), rule, message };
}

function compare(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Problems ordered by file, then field path, so a report reads the same whatever order the checks ran in. */
export function sortProblems(problems: readonly Problem[]): Problem[] {
  return [...problems].sort(
    (a, b) => compare(a.file, b.file) || compare(a.path, b.path) || compare(a.rule, b.rule) || compare(a.message, b.message),
  );
}

/** One block per file: the file name, then one line per problem with its field path. */
export function formatProblems(problems: readonly Problem[]): string {
  const byFile = new Map<string, Problem[]>();
  for (const item of sortProblems(problems)) byFile.set(item.file, [...(byFile.get(item.file) ?? []), item]);
  return [...byFile.entries()]
    .map(([file, items]) => [file, ...items.map((p) => `  - ${p.path ? `${p.path}: ` : ""}${p.message} (${p.rule})`)].join("\n"))
    .join("\n");
}

export function summarize(problems: readonly Problem[]): string {
  const files = new Set(problems.map((p) => p.file)).size;
  return `${problems.length} problem${problems.length === 1 ? "" : "s"} in ${files} file${files === 1 ? "" : "s"}`;
}

/** Thrown when content/ fails its schemas, the integrity pass or a gate; the message lists every problem by file. */
export class ContentError extends Error {
  readonly problems: readonly Problem[];

  constructor(problems: readonly Problem[]) {
    super(`content check failed: ${summarize(problems)}\n${formatProblems(problems)}`);
    this.name = "ContentError";
    this.problems = sortProblems(problems);
  }
}
