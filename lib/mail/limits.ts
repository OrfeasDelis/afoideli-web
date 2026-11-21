// How many enquiries the site takes, with the limiter of the site password and the agent API (lib/security/rate-limit.ts):
// per client address (lib/security/client-address.ts, an IPv6 address by its /64), every request the action receives,
// so that one address can neither flood the owner's inbox nor probe the form's rules at speed; and for the whole site,
// every message handed to the mail server, so that many addresses together cannot either, nor exhaust the mail account's
// sending allowance. A person sends one or two; the numbers leave room for an office behind one address. Between the two,
// per network (an IPv4 /24, an IPv6 /48; finding 3 of the security review): one source, however many addresses it takes
// inside its network, spends at most a third of the site's hourly allowance and a fifth of its daily one, so that closing
// the form to everyone takes several networks. Kept in memory, per server process: a restart starts from zero, so the
// server's edge should limit requests too (docs/agent-api.md).
import { limitKeyOf } from "../security/client-address.ts";
import { createWindowLimiter, type Clock, type WindowLimit } from "../security/rate-limit.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const ENQUIRY_LIMITS: { readonly address: readonly WindowLimit[]; readonly network: readonly WindowLimit[]; readonly site: readonly WindowLimit[] } = {
  address: [
    { limit: 5, windowMs: 10 * MINUTE },
    { limit: 20, windowMs: DAY },
  ],
  network: [
    { limit: 10, windowMs: HOUR },
    { limit: 30, windowMs: DAY },
  ],
  site: [
    { limit: 30, windowMs: HOUR },
    { limit: 150, windowMs: DAY },
  ],
};

/** The network an address counts under (lib/security/client-address.ts writes it): IPv4 by its /24, IPv6 by its /48. */
export function networkKeyOf(address: string): string {
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/u.test(address)) return `${address.split(".").slice(0, 3).join(".")}.0/24`;
  if (!address.includes(":")) return address;
  return `${limitKeyOf(address).split(":").slice(0, 3).join(":")}::/48`;
}

export interface EnquiryLimits {
  /** Counts a request from the address (its client address); false once its address or its network is past a limit. */
  fromAddress(address: string): boolean;
  /** Counts a message about to be sent; false once the site is past a limit. */
  toSend(): boolean;
}

export function createEnquiryLimits(options: { readonly now?: Clock; readonly limits?: typeof ENQUIRY_LIMITS } = {}): EnquiryLimits {
  const limits = options.limits ?? ENQUIRY_LIMITS;
  const perAddress = limits.address.map((limit) => createWindowLimiter(limit, { now: options.now }));
  const perNetwork = limits.network.map((limit) => createWindowLimiter(limit, { now: options.now }));
  const site = limits.site.map((limit) => createWindowLimiter(limit, { now: options.now, maxKeys: 1 }));
  // Every window counts the hit, so a refusal in one is remembered in the others.
  const within = (waits: readonly number[]): boolean => waits.every((wait) => wait === 0);
  return {
    fromAddress: (address) => {
      const own = within(perAddress.map((limiter) => limiter.hit(limitKeyOf(address))));
      const network = within(perNetwork.map((limiter) => limiter.hit(networkKeyOf(address))));
      return own && network;
    },
    toSend: () => within(site.map((limiter) => limiter.hit("site"))),
  };
}
