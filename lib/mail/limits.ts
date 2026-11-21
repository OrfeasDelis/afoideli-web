// How many enquiries the site takes, with the limiter of the site password and the agent API (lib/security/rate-limit.ts),
// in three windows:
//   - per client address (lib/security/client-address.ts, an IPv6 address by its /64): every request the action
//     receives, refused or not, so that one address can neither flood the owner's inbox nor probe the form's rules at
//     speed. A person sends one or two; the numbers leave room for an office behind one address.
//   - per network (an IPv4 /24, an IPv6 /48; finding 3 of the security review): the messages handed to the mail server,
//     and nothing else (follow-up 4 of the re-check). One source, however many addresses it takes inside its network,
//     spends at most a third of the site's hourly allowance and a fifth of its daily one, so that closing the form to
//     everyone takes several networks; and refused requests, which cost the owner nothing, no longer close the form to
//     the neighbours of the address that made them (a mobile carrier's shared addresses are many visitors). The window is
//     looked at, not counted, when a request comes, so a network that has sent its share is told at once.
//   - for the whole site: the messages handed to the mail server, so that many networks together cannot flood the inbox
//     or exhaust the mail account's sending allowance.
// A message is counted in the last two only after every check has passed, just before it goes (lib/mail/enquiry.ts):
// full() then sending(), with no wait between them, so parallel requests cannot pass one window together. Kept in
// memory, per server process: a restart starts from zero, so the server's edge should limit requests too
// (docs/agent-api.md).
import { limitKeyOf } from "../security/client-address.ts";
import { createWindowLimiter, type Clock, type WindowLimit, type WindowLimiter } from "../security/rate-limit.ts";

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

/** The window that has no room for one more message: the network's or the site's. */
export type FullWindow = "network" | "site";

export interface EnquiryLimits {
  /**
   * Counts a request in its address's windows (every request, refused or not); false once the address is past one of
   * them, or once its network has sent all the messages its windows allow (looked at, not counted).
   */
  fromAddress(address: string): boolean;
  /** The window with no room for one more message from the address, or null when there is room in both. Counts nothing. */
  full(address: string): FullWindow | null;
  /** Counts a message from the address handed to the mail server, in its network's windows and the site's. */
  sending(address: string): void;
}

export function createEnquiryLimits(options: { readonly now?: Clock; readonly limits?: typeof ENQUIRY_LIMITS } = {}): EnquiryLimits {
  const limits = options.limits ?? ENQUIRY_LIMITS;
  const perAddress = limits.address.map((limit) => createWindowLimiter(limit, { now: options.now }));
  const perNetwork = limits.network.map((limit) => createWindowLimiter(limit, { now: options.now }));
  const site = limits.site.map((limit) => createWindowLimiter(limit, { now: options.now, maxKeys: 1 }));
  const within = (waits: readonly number[]): boolean => waits.every((wait) => wait === 0);
  const room = (limiters: readonly WindowLimiter[], key: string): boolean => within(limiters.map((limiter) => limiter.peek(key)));
  return {
    // Every one of the address's windows counts the hit, so a refusal in one is remembered in the other.
    fromAddress: (address) => within(perAddress.map((limiter) => limiter.hit(limitKeyOf(address)))) && room(perNetwork, networkKeyOf(address)),
    full: (address) => (room(perNetwork, networkKeyOf(address)) ? (room(site, "site") ? null : "site") : "network"),
    sending: (address) => {
      for (const limiter of perNetwork) limiter.hit(networkKeyOf(address));
      for (const limiter of site) limiter.hit("site");
    },
  };
}
