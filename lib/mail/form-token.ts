// The token that dates a form (the minimum time on the page, without scripts from elsewhere): the time the server wrote
// the form, signed with a key that never leaves this server process. The action reads it back: a form sent sooner than
// MIN_FILL_MS after it was written is refused as too early; one older than MAX_FORM_AGE_MS, or signed by another process
// (a restart, or npm run serve switching to a new process after a publish), as expired, and the answer carries a new
// token. A forged or altered token reads as expired. The key is random per process and kept on globalThis, so that every
// copy of this module in one process shares it. Nothing about the visitor is in the token.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { MIN_FILL_MS } from "./rules.ts";

/** How long a written form stays good: a day, for a page left open while the visitor thinks. */
export const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

export interface TokenLimits {
  readonly minMs: number;
  readonly maxMs: number;
}

export const TOKEN_LIMITS: TokenLimits = { minMs: MIN_FILL_MS, maxMs: MAX_FORM_AGE_MS };

export type TokenCheck = "ok" | "early" | "expired";

const KEY = Symbol.for("afoideli.enquiry.form-key");
const TOKEN = /^([0-9a-z]{1,11})\.([A-Za-z0-9_-]{43})$/u;

/** This process's key, made on first use. */
export function processKey(): Buffer {
  const store = globalThis as typeof globalThis & { [KEY]?: Buffer };
  store[KEY] ??= randomBytes(32);
  return store[KEY];
}

function signature(key: Buffer, issued: string): string {
  return createHmac("sha256", key).update(`afoideli enquiry form ${issued}`).digest("base64url");
}

/** A token for a form written at `now` (milliseconds). */
export function issueFormToken(now: number, key: Buffer = processKey()): string {
  const issued = Math.max(0, Math.floor(now)).toString(36);
  return `${issued}.${signature(key, issued)}`;
}

/** Whether a form with this token may be sent at `now`. */
export function checkFormToken(token: string, now: number, key: Buffer = processKey(), limits: TokenLimits = TOKEN_LIMITS): TokenCheck {
  const match = TOKEN.exec(token);
  if (match === null) return "expired";
  const [, issued = "", given = ""] = match;
  const expected = Buffer.from(signature(key, issued), "utf8");
  const presented = Buffer.from(given, "utf8");
  if (presented.length !== expected.length || !timingSafeEqual(presented, expected)) return "expired";
  const age = now - Number.parseInt(issued, 36);
  if (age > limits.maxMs || age < -limits.maxMs) return "expired";
  return age < limits.minMs ? "early" : "ok";
}
