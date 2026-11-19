// The address a request comes from, for the per-address limits of the site password (proxy.ts) and of the agent API.
// Neither a proxy nor a route handler sees the connection: Next.js hands both the X-Forwarded-For header, which it fills
// with the connection's address only when the request carries none (next/dist/server/base-server.js, `??=`). So:
//   - behind `npm run serve` (scripts/serve.ts), whose front proxy replaces any X-Forwarded-For with the connection's
//     own address, the value is the visitor's;
//   - behind another reverse proxy that appends to the header, the last entry is the address that proxy saw;
//   - on a bare `next start` reached directly, a client can name any address it likes, and a per-address limit can be
//     dodged; the limits' global ceilings (lib/security/rate-limit.ts) still hold.
// The last entry is taken, as the nearest proxy's. Anything that is not an IPv4 or IPv6 address (Node's own parser;
// no port, no zone) is "unknown", which is a key of its own and has its own limit.
import { isIP } from "node:net";

export const UNKNOWN_ADDRESS = "unknown";

/** The longest text form of an IPv6 address (with an IPv4 address in its last 32 bits). */
const MAX_ADDRESS_LENGTH = 45;
const IPV4_MAPPED = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/u;

/** The address in one form per visitor: lowercase, an IPv4 address written in IPv6 form as the IPv4 address. */
function normalize(text: string): string | null {
  const lower = text.trim().toLowerCase();
  if (lower.length > MAX_ADDRESS_LENGTH || lower.includes("%")) return null;
  const mapped = IPV4_MAPPED.exec(lower)?.[1];
  if (mapped !== undefined) return isIP(mapped) === 4 ? mapped : null;
  return isIP(lower) === 0 ? null : lower;
}

/** The client's address, read from the last entry of X-Forwarded-For; "unknown" when there is no address there. */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded === null) return UNKNOWN_ADDRESS;
  return normalize(forwarded.split(",").at(-1) ?? "") ?? UNKNOWN_ADDRESS;
}
