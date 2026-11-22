// The loading pipeline every adapter shares (SITE_PLAN.md 2.8 and 2.11): classify each file, parse it with its
// schema, require the files the site cannot do without, then run the integrity pass and the gates of the stage.
// Problems are collected, never thrown one by one. loadContent fails once, with all of them, and deep-freezes the
// result. `npm run content:check` calls checkContent directly.
import { ENTITY_TYPES, PAGE_KEYS } from "../constants.ts";
import type { EntityType, PageKey, Stage } from "../constants.ts";
import { deepFreeze } from "../freeze.ts";
import { NO_PUBLIC_FILES } from "../integrity/files.ts";
import type { PublicFiles } from "../integrity/files.ts";
import { checkIntegrity } from "../integrity/index.ts";
import { ContentError, problem, sortProblems } from "../problems.ts";
import type { Problem } from "../problems.ts";
import { CONTENT_FILE_FORMS, classifyFile, validateFile } from "../schemas/index.ts";
import type { Categories, EntityRecords, FileKind, PageRecords, Redirects, SiteNavigation, SiteSettings, Synonyms } from "../schemas/index.ts";
import type { ContentSet, Stored } from "../source.ts";

/** A file under content/ that did not parse as JSON; the reader keeps it so the problem names the file. */
export class InvalidJson {
  readonly message: string;

  constructor(message: string) {
    this.message = message;
  }
}

/** Content-relative POSIX path -> parsed JSON (or InvalidJson). */
export type ContentFiles = Readonly<Record<string, unknown>>;

export interface CheckOptions {
  /** Review (the default) runs rules 1 to 5, the placeholder rules and the review gates; production adds the publish gates. */
  readonly stage?: Stage;
  readonly publicFiles?: PublicFiles;
}

export interface CheckResult {
  /** The validated set, or null when a file is missing, unreadable or fails its schema. */
  readonly content: ContentSet | null;
  readonly problems: readonly Problem[];
  readonly fileCount: number;
}

/**
 * The files without which no page can render, which the loader requires: the site's two (SITE_PLAN.md 2.9). Since round 17
 * a page record is optional: the seed's eight placeholder page records are test fixtures (R-14), and the pages the site
 * serves are built from the records of other types; a page record, once written, gives its page what it holds.
 */
export const SITE_FILES: readonly string[] = ["site/settings.json", "site/navigation.json"];

/**
 * The files the agent API never deletes (lib/agent-api/overlay.ts, docs/agent-api.md): the site's two and the places of the
 * page records, the eight SITE_PLAN.md 2.9 named and the Privacy page's (R-35). Kept as it was: round 17 leaves the agent
 * API unchanged, and a page record is optional to the loader alone.
 */
export const REQUIRED_FILES: readonly string[] = [...SITE_FILES, ...PAGE_KEYS.map((key) => `pages/${key}.json`)];

interface Parsed {
  readonly file: string;
  readonly kind: FileKind;
  readonly data: unknown;
}

function parseFiles(files: ContentFiles): { parsed: Parsed[]; problems: Problem[] } {
  const results = Object.keys(files)
    .sort()
    .map((file): { parsed?: Parsed; problems: readonly Problem[] } => {
      const kind = classifyFile(file);
      if (kind === null) return { problems: [problem(file, [], "file", `not a content file: expected ${CONTENT_FILE_FORMS}`)] };
      const value = files[file];
      if (value instanceof InvalidJson) return { problems: [problem(file, [], "file", `invalid JSON: ${value.message}`)] };
      const validation = validateFile(file, kind, value);
      return validation.ok ? { parsed: { file, kind, data: validation.data }, problems: [] } : { problems: validation.problems };
    });
  const missing = SITE_FILES.filter((file) => !(file in files)).map((file) => problem(file, [], "file", "required file is missing"));
  return {
    parsed: results.flatMap((result) => (result.parsed ? [result.parsed] : [])),
    problems: [...results.flatMap((result) => result.problems), ...missing],
  };
}

function single<T>(parsed: readonly Parsed[], kind: FileKind["kind"]): Stored<T> | null {
  const found = parsed.find((entry) => entry.kind.kind === kind);
  return found ? { file: found.file, data: found.data as T } : null;
}

function required<T>(stored: Stored<T> | null, file: string): Stored<T> {
  if (stored === null) throw new Error(`load: ${file} passed the required-file check but is absent`);
  return stored;
}

function entitiesOf<T extends EntityType>(parsed: readonly Parsed[], type: T): Stored<EntityRecords[T]>[] {
  return parsed
    .filter((entry) => entry.kind.kind === "entity" && entry.kind.type === type)
    .map((entry) => ({ file: entry.file, data: entry.data as EntityRecords[T] }));
}

function assemble(parsed: readonly Parsed[]): ContentSet {
  const entities = Object.fromEntries(ENTITY_TYPES.map((type) => [type, entitiesOf(parsed, type)])) as unknown as ContentSet["entities"];
  return {
    settings: required(single<SiteSettings>(parsed, "settings"), "site/settings.json"),
    navigation: required(single<SiteNavigation>(parsed, "navigation"), "site/navigation.json"),
    redirects: single<Redirects>(parsed, "redirects"),
    categories: single<Categories>(parsed, "categories"),
    synonyms: single<Synonyms>(parsed, "synonyms"),
    pages: parsed
      .filter((entry) => entry.kind.kind === "page")
      .map((entry) => ({ file: entry.file, data: entry.data as PageRecords[PageKey] })),
    entities,
  };
}

/** Validates every file, then (when all are valid) runs the integrity pass of the stage. Never throws on bad content. */
export function checkContent(files: ContentFiles, options: CheckOptions = {}): CheckResult {
  const fileCount = Object.keys(files).length;
  const { parsed, problems } = parseFiles(files);
  if (problems.length > 0) return { content: null, problems: sortProblems(problems), fileCount };
  const content = assemble(parsed);
  const integrity = checkIntegrity(content, {
    stage: options.stage ?? "review",
    publicFiles: options.publicFiles ?? NO_PUBLIC_FILES,
  });
  return { content, problems: sortProblems(integrity), fileCount };
}

/** The validated, deep-frozen content set; throws a ContentError listing every problem by file and field. */
export function loadContent(files: ContentFiles, options: CheckOptions = {}): ContentSet {
  const { content, problems } = checkContent(files, options);
  if (content === null || problems.length > 0) throw new ContentError(problems);
  return deepFreeze(content);
}
