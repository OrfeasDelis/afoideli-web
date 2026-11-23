// A changeset is validated with the site's own rules, never a second copy of them (docs/agent-api.md): the published
// content/ with the changeset laid over it (a put adds or replaces its file, a delete removes it) goes through
// checkContent, the pipeline every content adapter and npm run content:check share (schemas, integrity rules 1 to 5, the
// placeholder rules and the gates of the stage), with public/ seen through PublicFiles plus the changeset's own
// photographs and documents, so that a record may name a file the same changeset uploads. Before that, what no schema can
// see: a required file deleted, a file deleted that is not published, a file of public/ that would be replaced (a
// published photograph is never replaced: browsers and the image optimizer keep it for hours), and a file that changed
// since the operation was made, against the digest the operation recorded; and a record put with status "placeholder",
// which content/ never holds (the site's rule, lib/content/integrity/placeholder-records.ts, which content:check reports).
import type { Stage } from "../content/constants.ts";
import type { PublicFiles } from "../content/integrity/files.ts";
import { placeholderStatusProblem } from "../content/integrity/placeholder-records.ts";
import { problem, sortProblems } from "../content/problems.ts";
import type { Problem } from "../content/problems.ts";
import { checkContent, REQUIRED_FILES } from "../content/sources/load.ts";
import type { ContentFiles } from "../content/sources/load.ts";
import type { Operation, PutMedia } from "./changeset-model.ts";

export interface OverlayInput {
  /** content/ as the site reads it now. */
  readonly published: ContentFiles;
  /** The SHA-256 of each operation's published content file now, or null where there is none. */
  readonly digests: ReadonlyMap<string, string | null>;
  /** public/ as integrity rule 4 reads it now. */
  readonly publicFiles: PublicFiles;
  readonly operations: readonly Operation[];
  /** The record of each put-content operation, by its path, as the changeset holds it. */
  readonly records: ReadonlyMap<string, unknown>;
  readonly stage: Stage;
}

/** content/ as it would be with the changeset applied. */
export function overlayContent(published: ContentFiles, operations: readonly Operation[], records: ReadonlyMap<string, unknown>): ContentFiles {
  const deleted = new Set(operations.filter((operation) => operation.kind === "delete-content").map((operation) => operation.path));
  const kept = Object.entries(published).filter(([path]) => !deleted.has(path));
  const put = operations.filter((operation) => operation.kind === "put-content").map((operation) => [operation.path, records.get(operation.path)] as const);
  return Object.fromEntries([...kept, ...put]);
}

/** public/ as it would be with the changeset's photographs and documents in it. */
export function overlayPublicFiles(base: PublicFiles, operations: readonly Operation[]): PublicFiles {
  const media = new Map<string, PutMedia>(
    operations.filter((operation): operation is PutMedia => operation.kind === "put-media").map((operation) => [`/${operation.path}`, operation]),
  );
  return {
    size: (path) => media.get(path)?.bytes ?? base.size(path),
    dimensions: (path) => {
      const upload = media.get(path);
      if (upload === undefined) return base.dimensions(path);
      return upload.width !== null && upload.height !== null ? { width: upload.width, height: upload.height } : null;
    },
  };
}

function operationProblems(operation: Operation, input: OverlayInput): Problem[] {
  const fail = (message: string): Problem[] => [problem(operation.path, [], "file", message)];
  if (operation.kind === "put-media") {
    return input.publicFiles.size(`/${operation.path}`) === null
      ? []
      : fail("public/ already holds this file, and a published file is never replaced: upload it under a new name and point the records at it");
  }
  if (operation.kind === "delete-content" && REQUIRED_FILES.includes(operation.path)) {
    return fail("a required file cannot be deleted: no page renders without it");
  }
  if (operation.kind === "delete-content" && !(operation.path in input.published)) return fail("content/ holds no such file to delete");
  if (operation.kind === "put-content" && !input.records.has(operation.path)) return fail("the changeset's copy of this file is missing: put it again");
  const placeholder = operation.kind === "put-content" ? placeholderStatusProblem(operation.path, input.records.get(operation.path)) : null;
  const own = placeholder === null ? [] : [placeholder];
  const now = input.digests.get(operation.path) ?? null;
  if (now === operation.base) return own;
  return [
    ...own,
    ...fail(
      operation.base === null
        ? "another publish added this file after the operation was made: make the change again against the file as it is now"
        : "the published file changed after the operation was made: make the change again against the file as it is now",
    ),
  ];
}

/** Every problem the changeset would bring to the site, in the order of the site's own reports; none means it may go. */
export function validateOverlay(input: OverlayInput): readonly Problem[] {
  const own = input.operations.flatMap((operation) => operationProblems(operation, input));
  const { problems } = checkContent(overlayContent(input.published, input.operations, input.records), {
    stage: input.stage,
    publicFiles: overlayPublicFiles(input.publicFiles, input.operations),
  });
  return sortProblems([...own, ...problems]);
}
