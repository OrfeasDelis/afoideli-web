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
/** The longest side of a photograph, and its pixels: the image optimizer decodes the whole grid before it scales it. */
export const MAX_IMAGE_SIDE = 10_000;
export const MAX_IMAGE_PIXELS = 50_000_000;

/** Operations (files put or deleted) in one changeset, and the bytes of all the files it puts. */
export const MAX_OPERATIONS = 500;
export const MAX_CHANGESET_BYTES = 250 * MB;
/** Changesets not yet published or rejected (drafts and submitted ones): together they bound the data folder's size. */
export const MAX_OPEN_CHANGESETS = 10;
/** A changeset's note and a rejection's reason, in characters. */
export const MAX_NOTE_LENGTH = 500;
export const MAX_REASON_LENGTH = 2000;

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

/** Failed authentication: the same policy as the site password's (lib/security/rate-limit.ts). */
export { FAILED_AUTHENTICATION };

/** How long a change waits for the data folder's lock, and when a lock left by a process that died is broken. */
export const LOCK_WAIT_MS = 15_000;
export const LOCK_STALE_MS = 2 * MINUTE;
