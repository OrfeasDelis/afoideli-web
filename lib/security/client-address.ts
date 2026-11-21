// The address a request comes from, for the per-address limits of the site password (proxy.ts) and of the agent API.
// Neither a proxy nor a route handler sees the connection: Next.js hands both the X-Forwarded-For header, which it fills
// with the connection's address only when the request carries none (next/dist/server/base-server.js, `??=`). So:
//   - behind `npm run serve` (scripts/serve.ts), whose front proxy replaces any X-Forwarded-For with the connection's
//     own address, the value is the visitor's when visitors connect to it directly; behind a reverse proxy or a tunnel on
//     this machine it is this machine's for everyone, unless serve runs with --tunnel (docs/agent-api.md);
//   - behind another reverse proxy that appends to the header, the last entry is the address that proxy saw;
//   - on a bare `next start` reached directly, a client can name any address it likes, and every per-address limit can
//     be dodged; the failure guard's alert (lib/security/rate-limit.ts) still holds guesses to its ceiling, unless the
//     guesser names an address that authenticated lately. What protects the keys and the site password there is their
//     length: 32 and 18 random bytes from npm run agent:keygen, which no number of guesses finds.
// The last entry is taken, as the nearest proxy's. Anything that is not an IPv4 or IPv6 address (Node's own parser;
// no port, no zone) is "unknown", which is a key of its own and has its own limit. The limits count an IPv6 address by
// its /64 (limitKeyOf).
import { isIP } from "node:net";

export const UNKNOWN_ADDRESS = "unknown";

/** The longest text form of an IPv6 address (with an IPv4 address in its last 32 bits). */
const MAX_ADDRESS_LENGTH = 45;
const IPV6_GROUPS = 8;
const PREFIX_GROUPS = 4;
const MAPPED_GROUP = 0xffff;

/** A last part of an IPv6 address as its groups: a dotted IPv4 tail is two. */
function tailGroups(part: string): string[] {
  if (!part.includes(".")) return [part];
  const [a = 0, b = 0, c = 0, d = 0] = part.split(".").map(Number);
  return [((a << 8) | b).toString(16), ((c << 8) | d).toString(16)];
}

/** The eight groups of an IPv6 address that Node.js accepts, as numbers. */
function groupsOf(address: string): number[] {
  const parts = (text: string): string[] => (text === "" ? [] : text.split(":").flatMap((part, index, all) => (index === all.length - 1 ? tailGroups(part) : [part])));
  const [head = "", tail] = address.split("::");
  const front = parts(head);
  const back = tail === undefined ? [] : parts(tail);
  const zeros = tail === undefined ? [] : Array.from({ length: IPV6_GROUPS - front.length - back.length }, () => "0");
  return [...front, ...zeros, ...back].map((group) => Number.parseInt(group, 16));
}

/** The address in one form per visitor: lowercase, an IPv4 address written in IPv6 form as the IPv4 address. */
function normalize(text: string): string | null {
  const lower = text.trim().toLowerCase();
  if (lower.length > MAX_ADDRESS_LENGTH || lower.includes("%")) return null;
  const kind = isIP(lower);
  if (kind === 4) return lower;
  if (kind !== 6) return null;
  const groups = groupsOf(lower);
  if (!groups.slice(0, 5).every((group) => group === 0) || groups[5] !== MAPPED_GROUP) return lower;
  const [high = 0, low = 0] = groups.slice(6);
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
}

/** The client's address, read from the last entry of X-Forwarded-For; "unknown" when there is no address there. */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded === null) return UNKNOWN_ADDRESS;
  return normalize(forwarded.split(",").at(-1) ?? "") ?? UNKNOWN_ADDRESS;
}

/**
 * The key an address counts under in the limits: an IPv4 address itself; an IPv6 address by its /64, since one
 * subscriber holds a whole /64 and could otherwise take a new address for every attempt. The audit log keeps the address.
 */
export function limitKeyOf(address: string): string {
  if (!address.includes(":")) return address;
  return `${groupsOf(address)
    .slice(0, PREFIX_GROUPS)
    .map((group) => group.toString(16))
    .join(":")}::/64`;
}
