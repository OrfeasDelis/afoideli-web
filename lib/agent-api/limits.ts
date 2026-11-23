// Every limit of the agent API, by name; docs/agent-api.md lists them with their values. Sizes are in bytes (1 MB here is
// 1,048,576 bytes), times in milliseconds. The rate limits are kept in memory and cover one server process
// (lib/security/rate-limit.ts): a hosted copy also needs a limit at its edge.
import { FAILED_AUTHENTICATION } from "../security/rate-limit.ts";
import type { WindowLimit } from "../security/rate-limit.ts";

const MB = 1024 * 1024;
const MINUTE = 60_000;

/** A JSON request body: a content record, a new changeset's note, a rejection's reason. */
export const MAX_JSON_BODY_BYTES = 1 * MB;
/** One photograph: JPEG, PNG, WebP or AVIF. */
export const MAX_IMAGE_BYTES = 15 * MB;
/** One document: PDF. */
export const MAX_PDF_BYTES = 40 * MB;
/**
 * The longest side of a photograph, and its pixels: the image optimizer decodes the whole grid before it scales it, and
 * an AVIF costs it most. Measured on the build of 2026-11-19 at w=1920, a 50-million-pixel AVIF took a server process
 * from 156 MB to 892 MB, and four at once to 1,392 MB; at 12 million pixels, 243 MB and 395 MB. The site's largest
 * photograph has 5,320,000 pixels (1900 by 2800, media/ceramica-cielo/itaca/card.webp) and its longest side is 2,800.
 */
export const MAX_IMAGE_SIDE = 6000;
export const MAX_IMAGE_PIXELS = 12_000_000;

/** Operations (files put or deleted) in one changeset, and the bytes of all the files it puts. */
export const MAX_OPERATIONS = 500;
export const MAX_CHANGESET_BYTES = 250 * MB;
/** Changesets not yet published or rejected (drafts and submitted ones): together they bound the data folder's size. */
export const MAX_OPEN_CHANGESETS = 10;
/** A changeset's note and a rejection's reason, in characters. */
export const MAX_NOTE_LENGTH = 500;
export const MAX_REASON_LENGTH = 2000;

/**
 * The shape of one record, checked before its schema (lib/agent-api/structure.ts), so that no record makes the schema's
 * checks, or the problems they find, cost more than a record of the site does. Measured on 2026-11-19, content/ holds
 * at most a list of 155 items, an object of 25 keys, 7 levels and 1,844 values in one record (and 72,895 bytes).
 */
export const RECORD_LIMITS = { arrayLength: 2000, objectKeys: 200, depth: 16, nodes: 25_000 } as const;
/** Problems an answer or a stored validation carries (the total count goes beside them), and the characters of each message. */
export const MAX_PROBLEMS = 100;
export const MAX_PROBLEM_MESSAGE = 500;
/**
 * The bytes of the records one changeset puts: content/ holds 1.8 MB in all, so a changeset may replace every record of
 * the site four times over. It bounds what a validation parses and the problems it can find (one at most per value):
 * measured at this cap (500 operations, 8 MB of records finding 254,250 problems, 234 MB of photographs), one validation
 * took a process from 122 MB to a peak of 263 MB, in 0.8 s; validations run one at a time (the data folder's lock).
 */
export const MAX_CHANGESET_CONTENT_BYTES = 8 * MB;
/** Requests with a body one server process handles at once (each holds one copy of its body), and whole-site checks. */
export const MAX_BODIES_IN_FLIGHT = 4;
export const MAX_CHECKS_IN_FLIGHT = 2;

/** Requests of any kind, per key and per client address. */
export const REQUESTS_PER_KEY: WindowLimit = { limit: 600, windowMs: MINUTE };
export const REQUESTS_PER_ADDRESS: WindowLimit = { limit: 1200, windowMs: MINUTE };
/** Uploads (every PUT), per key and per client address. */
export const UPLOADS_PER_KEY: WindowLimit = { limit: 120, windowMs: MINUTE };
export const UPLOADS_PER_ADDRESS: WindowLimit = { limit: 240, windowMs: MINUTE };
/**
 * Requests that read the whole content folder and public/'s image headers (the content list, validate, submit, publish,
 * revert), per key: each costs a few hundred milliseconds, so the general limit alone would let one key keep a core busy.
 */
export const HEAVY_REQUESTS_PER_KEY: WindowLimit = { limit: 30, windowMs: MINUTE };

/**
 * The audit log (lib/agent-api/audit.ts): when the next line would take audit.jsonl past MAX_AUDIT_BYTES it is renamed
 * audit-<time>-<random>.jsonl and a new one begins; the newest MAX_AUDIT_FILES renamed logs are kept, so that the log
 * holds at most about 528 MB however long a key runs at its limits (measured: an upload's line is 293 bytes, and 600
 * requests a minute for a day come to 253 MB), save while the full log cannot be renamed: its lines are then written past
 * MAX_AUDIT_BYTES until a later line's rename is made. A line of normal use is written a few hundred times a day.
 */
export const MAX_AUDIT_BYTES = 16 * MB;
export const MAX_AUDIT_FILES = 32;
/** A key's requests refused for exceeding a rate limit are written to the audit log once in this window at most. */
export const REFUSED_LINES_PER_KEY: WindowLimit = { limit: 1, windowMs: MINUTE };

/**
 * The worker that runs the whole-site checks (lib/agent-api/check-runner.ts; CD-19): a job taking longer than
 * CHECK_TIMEOUT_MS ends it (a check takes 0.7 s today and 4 to 6 s at ten times the catalogue), it ends once it has had
 * no job for CHECK_IDLE_MS, and its heap is capped at CHECK_MEMORY_MB (a check at the changeset's limits peaked at 263 MB).
 */
export const CHECK_TIMEOUT_MS = 120_000;
export const CHECK_IDLE_MS = 60_000;
export const CHECK_MEMORY_MB = 1024;
/** The niceness the checks' worker takes on Linux: the lowest priority, so that pages go first (check-worker.ts). */
export const LOWEST_PRIORITY = 19;

/** The changesets, or the publishes and reverts, one page of GET /changesets or GET /publishes holds (CD-09). */
export const HISTORY_PAGE = 50;

/** Failed authentication: the same policy as the site password's (lib/security/rate-limit.ts). */
export { FAILED_AUTHENTICATION };

/** How long a change waits for the data folder's lock, and when a lock left by a process that died is broken. */
export const LOCK_WAIT_MS = 15_000;
export const LOCK_STALE_MS = 2 * MINUTE;
