// The image optimizer fetches the photograph it optimizes through the server's own router with a request of no headers at
// all (next/dist/server/image-optimizer.js, fetchInternalImage), which can carry neither the visitor's password nor their
// session cookie. So each site password (the browser's own prompt, lib/security/site-gate.ts, and the password page,
// lib/security/password-gate.ts) lets a GET with no Host header through for a photograph the optimizer serves only once
// per /_next/image request for that same photograph that passed it, within GRANT_MS. Node.js refuses an HTTP/1.1 request
// without Host, so from outside only an HTTP/1.0 client can send one, and it gets a photograph only in the moment after
// someone with the password asked for it; the front proxy of npm run serve refuses every request without Host
// (scripts/lib/serve/front-proxy.ts), which closes even that. Kept in memory, per server process, bounded.
import { isOptimizableImagePath } from "./images.ts";
import type { Clock } from "./rate-limit.ts";

/**
 * How long after a /_next/image request that passed a password the optimizer's own fetch of that photograph may pass.
 * The fetch follows within milliseconds, before any resizing; when the optimizer answers from its cache it makes no fetch,
 * and the pass lapses unused after this time (on a bare next start an HTTP/1.0 client without Host could take it meanwhile).
 */
export const GRANT_MS = 5000;
/** Photographs with a pass waiting, at most; the oldest is dropped beyond. */
const MAX_GRANTS = 1000;

export interface OptimizerGrants {
  /** A /_next/image request that passed a password, for the photograph its `url` names (null: none). */
  grant(url: string | null): void;
  /** Whether a request with no Host for `path` is the optimizer's fetch of a photograph granted lately: once per grant. */
  take(path: string): boolean;
}

interface Grant {
  readonly count: number;
  readonly until: number;
}

export function createOptimizerGrants(options: { readonly now: Clock; readonly grantMs?: number | undefined }): OptimizerGrants {
  const { now } = options;
  const grantMs = options.grantMs ?? GRANT_MS;
  const grants = new Map<string, Grant>();
  return {
    grant(path) {
      if (path === null || !isOptimizableImagePath(path)) return;
      const time = now();
      const held = grants.get(path);
      grants.delete(path);
      grants.set(path, { count: (held !== undefined && held.until > time ? held.count : 0) + 1, until: time + grantMs });
      if (grants.size > MAX_GRANTS) grants.delete(grants.keys().next().value ?? path);
    },
    take(path) {
      const held = grants.get(path);
      if (held === undefined || held.until <= now()) {
        grants.delete(path);
        return false;
      }
      if (held.count <= 1) grants.delete(path);
      else grants.set(path, { ...held, count: held.count - 1 });
      return true;
    },
  };
}
