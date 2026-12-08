// What the password page's cookie holds (lib/security/password-gate.ts), once the right password was given: a token any
// server process holding the password can check, with nothing kept on the server, so that it holds across Vercel's many
// short-lived instances and across restarts of next start alike.
//
//   v1.<expiry: seconds since 1970, ten digits>.<HMAC-SHA256 of "v1.<expiry>", 43 characters of base64url>
//
// The MAC's key is derived from the password under a fixed label, so changing the password ends every session at once.
// The derivation is scrypt, slow on purpose (some tens of milliseconds, once per server process): a token taken from a
// browser is then no fast way to test guesses at the password offline. Checking a token is cheap: one of another shape or
// length, or past its expiry, is refused before any MAC is computed, and the MAC is compared in constant time, as the
// text it is written in, so no other writing of the same bytes passes.
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

/** How long a session lasts: thirty days, the cookie's Max-Age too. */
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const VERSION = "v1";
/** The fixed label the key is derived under: the derivation's salt, the same for every process. */
const KEY_LABEL = "afoideli-web/site-session/v1";
/** scrypt's cost: 32 MiB and some tens of milliseconds, once per server process. */
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;
const KEY_BYTES = 32;
/** "v1." and ten digits, ".", and the MAC's 43 characters. */
const TOKEN_LENGTH = 57;
const TOKEN = /^v1\.(\d{10})\.([A-Za-z0-9_-]{43})$/u;

/** The MAC key of a password: the same in every process, never the password itself. */
export function sessionKey(password: string): Buffer {
  return scryptSync(password, KEY_LABEL, KEY_BYTES, SCRYPT);
}

function macOf(key: Buffer, signed: string): string {
  return createHmac("sha256", key).update(signed).digest("base64url");
}

/** A new token, valid for SESSION_SECONDS from `nowMs`. */
export function mintSession(key: Buffer, nowMs: number): string {
  const signed = `${VERSION}.${Math.floor(nowMs / 1000) + SESSION_SECONDS}`;
  return `${signed}.${macOf(key, signed)}`;
}

/** Whether a cookie's value is a token of this key that has not expired at `nowMs`. */
export function verifySession(key: Buffer, token: string | null | undefined, nowMs: number): boolean {
  if (typeof token !== "string" || token.length !== TOKEN_LENGTH) return false;
  const match = TOKEN.exec(token);
  if (match === null || Number(match[1]) * 1000 <= nowMs) return false;
  const expected = macOf(key, token.slice(0, token.lastIndexOf(".")));
  return timingSafeEqual(Buffer.from(match[2]), Buffer.from(expected));
}
