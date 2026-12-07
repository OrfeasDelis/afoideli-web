// The token that dates a form (the minimum time on the page, without scripts from elsewhere): the time the server wrote
// the form, signed with a key that never leaves the server. The action reads it back: a form sent sooner than
// MIN_FILL_MS after it was written is refused as too early; one older than MAX_FORM_AGE_MS, or signed with another key,
// as expired, and the answer carries a new token. A forged or altered token reads as expired. Nothing about the visitor
// is in the token.
// The key (siteFormKey): with NEXT_SERVER_ACTIONS_ENCRYPTION_KEY set, one derived from it by HKDF-SHA256 under a label
// of this use's own, so that every server process, every one of Vercel's instances and every release that shares the
// setting signs and checks alike, and Next.js's key itself is never used as it is. Without it, a random key per process,
// kept on globalThis so that every copy of this module in one process shares it: a form written by another process (a
// restart, npm run serve switching to a new process after a publish, another instance) then reads as expired.
import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { serverActionsKey } from "../env.ts";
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
/** HKDF's label for the forms' key: what keeps it apart from anything else ever derived from the same setting. */
const FORM_KEY_LABEL = "afoideli-web/enquiry-form-token/v1";

/** This process's key, made on first use. */
export function processKey(): Buffer {
  const store = globalThis as typeof globalThis & { [KEY]?: Buffer };
  store[KEY] ??= randomBytes(32);
  return store[KEY];
}

/**
 * The key the forms' tokens are signed with: from Next.js's Server Actions key when there is one (HKDF-SHA256, no salt,
 * FORM_KEY_LABEL as its info, 32 bytes: the same wherever that key is, and no use of the key itself), this process's own
 * (processKey) when there is none.
 */
export function formKey(actionsKey: Buffer | null): Buffer {
  if (actionsKey === null) return processKey();
  return Buffer.from(hkdfSync("sha256", actionsKey, Buffer.alloc(0), FORM_KEY_LABEL, 32));
}

/** The key of this server's forms, from its environment (serverActionsKey, lib/env.ts), read on every call. */
export function siteFormKey(): Buffer {
  return formKey(serverActionsKey());
}

function signature(key: Buffer, issued: string): string {
  return createHmac("sha256", key).update(`afoideli enquiry form ${issued}`).digest("base64url");
}

/** A token for a form written at `now` (milliseconds). */
export function issueFormToken(now: number, key: Buffer = siteFormKey()): string {
  const issued = Math.max(0, Math.floor(now)).toString(36);
  return `${issued}.${signature(key, issued)}`;
}

/** Whether a value has a token's shape at all: one the form never sends (a script's «x») is refused, not renewed. */
export function isTokenShaped(token: string): boolean {
  return TOKEN.test(token);
}

/** Whether a form with this token may be sent at `now`. */
export function checkFormToken(token: string, now: number, key: Buffer = siteFormKey(), limits: TokenLimits = TOKEN_LIMITS): TokenCheck {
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

/**
 * The tokens this process has already sent a message with: a token is good for one message, so a page's token cannot be
 * replayed in a burst. Kept in memory until each token's day is over, at most `max` of them (the oldest goes first; the
 * site's own limit sends far fewer in a day). They are this process's alone, as the limits per address are. Without
 * NEXT_SERVER_ACTIONS_ENCRYPTION_KEY each process has its own key, so a token from another one already reads as expired,
 * and a restart forgets the spent tokens together with the key that signed them. With it, the processes (on Vercel, the
 * instances) share the key, so a spent token can send once more on another one, or after a restart, within its day: no
 * more than a fresh token gives, which is one page load away; what bounds the sending is the limits per address.
 */
export interface SpentTokens {
  /** Marks the token spent at `now`; false when it already was. */
  take(token: string, now: number): boolean;
}

export function createSpentTokens(options: { readonly max?: number; readonly maxAgeMs?: number } = {}): SpentTokens {
  const max = options.max ?? 5000;
  const maxAgeMs = options.maxAgeMs ?? MAX_FORM_AGE_MS;
  const spent = new Map<string, number>();
  return {
    take(token, now) {
      for (const [old, until] of spent) {
        if (until > now) break;
        spent.delete(old);
      }
      if (spent.has(token)) return false;
      if (spent.size >= max) spent.delete(spent.keys().next().value ?? "");
      spent.set(token, now + maxAgeMs);
      return true;
    },
  };
}
