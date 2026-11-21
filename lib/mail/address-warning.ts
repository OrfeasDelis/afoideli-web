// The form's limits count requests per visitor address (lib/mail/limits.ts), so the server must see the visitor's real
// address (finding 1 of the security review). Behind a reverse proxy or an HTTP tunnel on this machine, npm run serve
// sees every visitor arrive from this machine unless it was started with --tunnel (docs/agent-api.md, "The limits"): then
// one budget serves everyone, and five requests from anyone close the form to everyone for ten minutes. The limit stays
// as it is; the mistake is made visible instead, once per server process, when the process's first requests (three) all
// came from this machine's address to a site whose own address is not this machine's. One request from this machine
// (someone trying the form on the server itself) is not the mistake; a process that has seen a visitor's address never
// warns.
import { isLoopbackHost } from "../env.ts";

export const LOOPBACK_WARNING =
  "enquiry: every request comes from this machine's address; behind a reverse proxy start npm run serve with --tunnel, the proxy passing Host and appending X-Forwarded-For";

/** Whether a client address (as lib/security/client-address.ts writes it) is this machine's: 127.0.0.0/8 or ::1. */
export function isLoopbackAddress(address: string): boolean {
  return address === "::1" || (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/u.test(address) && isLoopbackHost(address));
}

/** Whether a request from `address` shows that the visitor's address is hidden: it is this machine's, and the site's is not. */
export function hidesVisitors(address: string, siteUrl: string | null): boolean {
  if (!isLoopbackAddress(address) || siteUrl === null || !URL.canParse(siteUrl)) return false;
  const host = new URL(siteUrl).hostname.replace(/^\[(.*)\]$/u, "$1");
  return !isLoopbackHost(host);
}

/** How many requests that hid their visitor a process has seen, whether it has seen a visitor's own address, and whether to warn now. */
export interface AddressesSeen {
  readonly hidden: number;
  readonly visible: boolean;
  readonly warn: boolean;
}

export const NONE_SEEN: AddressesSeen = { hidden: 0, visible: false, warn: false };

/** Requests that hide their visitor, in a row from a process's start, before the warning is written. */
export const HIDDEN_BEFORE_WARNING = 3;

/** What a process has seen after one more request; `warn` holds for the one request that completes the first run of three. */
export function seenAfter(seen: AddressesSeen, hidden: boolean): AddressesSeen {
  if (seen.visible || !hidden) return { hidden: seen.hidden, visible: seen.visible || !hidden, warn: false };
  const count = seen.hidden + 1;
  return { hidden: count, visible: false, warn: count === HIDDEN_BEFORE_WARNING };
}
