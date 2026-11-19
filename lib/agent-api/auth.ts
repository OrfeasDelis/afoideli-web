// Who is calling (docs/agent-api.md): `Authorization: Bearer <key>` and nothing else, never a key in the address and never
// a cookie. A key is 32 random bytes in base64url, as npm run agent:keygen prints it; the environment holds only the
// SHA-256 digests of the agent key and of the owner key, and the presented key's digest is compared with both in constant
// time (lib/security/secrets.ts). The agent key may do everything but publish, reject and revert; the owner key may do
// everything. A refusal never says which part of the key, or of the header, was wrong.
import { matchDigest } from "../security/secrets.ts";
import type { Actor, Role } from "./changeset-model.ts";

export interface KeyDigests {
  readonly agent: string | null;
  readonly owner: string | null;
}

export interface Caller {
  readonly role: Role;
  /** The digest of the caller's key. */
  readonly digest: string;
  /** The role and the first eight digits of the digest, which name the key in the audit log and in changesets. */
  readonly actor: Actor;
}

export type Authentication = { readonly ok: true; readonly caller: Caller } | { readonly ok: false; readonly presented: boolean };

/** `Bearer` (in any case) and a key in the form npm run agent:keygen prints: 43 characters of base64url. */
const BEARER = /^Bearer ([A-Za-z0-9_-]{43})$/iu;
const KEY_NAME_DIGITS = 8;
const ROLE_ORDER: readonly Role[] = ["agent", "owner"];

/** The caller a header names, or a refusal; `presented` tells a request with credentials from one without. */
export function authenticate(header: string | null, keys: KeyDigests): Authentication {
  if (header === null || header.trim() === "") return { ok: false, presented: false };
  const key = BEARER.exec(header.trim())?.[1];
  if (key === undefined) return { ok: false, presented: true };
  const digests = [keys.agent ?? "", keys.owner ?? ""];
  const index = matchDigest(key, digests);
  const role = ROLE_ORDER[index];
  const digest = digests[index];
  if (role === undefined || digest === undefined || digest === "") return { ok: false, presented: true };
  return { ok: true, caller: { role, digest, actor: { role, key: digest.slice(0, KEY_NAME_DIGITS) } } };
}
