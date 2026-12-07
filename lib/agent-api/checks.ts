// The agent API's whole-site checks (docs/agent-api.md): what a validation, a submit, a publish, a revert and the
// content list ask of content/ and public/ as they are now. inlineChecks runs them on the calling thread, as the owner's
// command line does; lib/agent-api/check-runner.ts runs these same functions in a worker thread for the server process
// and for npm run serve, whose thread answers visitors. Both give one answer: the problems, in the order of the site's
// own reports, and how many there were (a worker hands back only the first MAX_PROBLEMS, which is all any answer shows).
import type { Stage } from "../content/constants.ts";
import type { Problem } from "../content/problems.ts";
import { classifyFile } from "../content/schemas/index.ts";
import { checkContent } from "../content/sources/load.ts";
import type { ContentFiles } from "../content/sources/load.ts";
import type { Changeset } from "./changeset-model.ts";
import type { ChangesetRepo } from "./changeset-repo.ts";
import { plannedContent, plannedPublicFiles } from "./plan.ts";
import type { PlannedFile } from "./plan.ts";
import type { AgentStore } from "./store/types.ts";
import { validateChangeset } from "./validation.ts";

export interface Found {
  /** The problems, in the order of the site's reports; from a worker, the first MAX_PROBLEMS. */
  readonly problems: readonly Problem[];
  /** How many problems the check found. */
  readonly count: number;
}

/** A published content file as GET /content lists it. */
export interface ListedFile {
  readonly path: string;
  readonly kind: string | null;
  readonly type?: string;
  readonly id?: string;
  readonly slug?: unknown;
  readonly key?: string;
  readonly status: string | null;
}

export interface Checks {
  /** Every problem the changeset would bring to the site now (lib/agent-api/validation.ts). */
  changeset(changeset: Changeset): Promise<Found>;
  /** The site's content check on content/ and public/ as they are on disk: npm run content:check. */
  site(): Promise<Found>;
  /** The content check on the site as it would be with a revert's planned files. */
  planned(planned: readonly PlannedFile[]): Promise<Found>;
  /** The published content files, with their kind, type, id, slug and status. */
  listing(): Promise<readonly ListedFile[]>;
  /** Ends what runs the checks, if anything does. */
  close(): Promise<void>;
}

export function found(problems: readonly Problem[]): Found {
  return { problems, count: problems.length };
}

function field(record: unknown, key: string): unknown {
  return typeof record === "object" && record !== null && !Array.isArray(record) ? (record as Record<string, unknown>)[key] : undefined;
}

export function listingOf(files: ContentFiles): ListedFile[] {
  return Object.entries(files).map(([path, record]) => {
    const kind = classifyFile(path);
    const entity = kind?.kind === "entity" ? { type: kind.type, id: kind.id, slug: field(record, "slug") ?? null } : {};
    const page = kind?.kind === "page" ? { key: kind.key } : {};
    const status = field(record, "status");
    return { path, kind: kind?.kind ?? null, ...entity, ...page, status: typeof status === "string" ? status : null };
  });
}

/** The checks on the calling thread, over the store as it is when each is asked for; a changeset's records held to `pictureList`. */
export function inlineChecks(store: AgentStore, changesets: ChangesetRepo, stage: Stage, pictureList?: string): Checks {
  return {
    changeset: async (changeset) => found(await validateChangeset({ store, changesets, stage, ...(pictureList === undefined ? {} : { pictureList }) }, changeset)),
    site: async () => found(checkContent(await store.content.snapshot(), { stage, publicFiles: store.media.publicFiles() }).problems),
    planned: async (planned) =>
      found(checkContent(plannedContent(await store.content.snapshot(), planned), { stage, publicFiles: plannedPublicFiles(store.media.publicFiles(), planned) }).problems),
    listing: async () => listingOf(await store.content.snapshot()),
    close: async () => undefined,
  };
}
