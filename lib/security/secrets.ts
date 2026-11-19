// The site password and the agent API keys are never stored: the environment holds their SHA-256 digests (lib/env.ts),
// and a presented secret is hashed and its digest compared with every configured one in constant time
// (crypto.timingSafeEqual on the 32 bytes), so the time a comparison takes tells nothing about how much of it matched,
// nor which digest, if any, did. Node.js only: proxy.ts runs on the Node.js runtime (Next.js 16's proxy), as do the
// API's route handler and the scripts.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** A SHA-256 digest as the environment holds it: 64 lowercase hexadecimal digits. */
export const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/u;

/** The random bytes of a new key or password: 32, a 256-bit secret that cannot be guessed. */
export const SECRET_BYTES = 32;

export function isSha256Hex(value: string): boolean {
  return SHA256_HEX_PATTERN.test(value);
}

/** The SHA-256 of the text's UTF-8 bytes, in lowercase hexadecimal. */
export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** Whether two digests are the same, compared in constant time; false, never an error, when either is not a digest. */
export function sameDigest(a: string, b: string): boolean {
  if (!isSha256Hex(a) || !isSha256Hex(b)) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

/**
 * The position among `digests` of the one the secret hashes to, or -1. Every digest is compared, whichever matches, so
 * that the time taken does not tell which one did or whether any did.
 */
export function matchDigest(secret: string, digests: readonly string[]): number {
  const digest = sha256Hex(secret);
  return digests.reduce((found, candidate, index) => (sameDigest(digest, candidate) && found === -1 ? index : found), -1);
}

/** A new secret: `bytes` random bytes in base64url (43 characters for the default 32), as npm run agent:keygen prints it. */
export function randomSecret(bytes: number = SECRET_BYTES): string {
  return randomBytes(bytes).toString("base64url");
}
