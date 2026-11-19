// The addresses in a changeset's records, for the "Links and addresses" block of npm run agent:review: every value a
// visitor can follow or a browser can load, in full (docs/agent-api.md). Found by value, whatever the field: an http or
// https address (or one beginning with //), a mailto: or tel: address, an email address, a path on the site (one slash
// first), an address written inside a text, and a link target ({ page } or { type, id }; { external } is its address).
// And found by name, for the plain strings the templates turn into links: `web` (https:// before it,
// components/prototype/ContactView.tsx) and `phones` (tel:). Every address type of the schemas (HttpUrl, PublicPath,
// SitePath, z.email, LinkTarget) is found by value; tests/scripts/agent-addresses.test.ts fails when a schema gains an
// address-like field that is neither one of them nor named here.
import { formatPath } from "../../../lib/content/problems.ts";
import type { PathSegment } from "../../../lib/content/problems.ts";

export interface FoundAddress {
  /** The content file, e.g. "brands/brand-a.json". */
  readonly file: string;
  /** The field path in the record, e.g. "media.hero.src". */
  readonly path: string;
  /** The address as a visitor's browser gets it, or what a link target leads to. */
  readonly address: string;
  /** The host of an address that leaves the site ("mailto" and "tel" for those); null for one on the site. */
  readonly host: string | null;
}

/** The plain-string fields the templates turn into links, and the address each becomes. */
export const PLAIN_ADDRESS_FIELDS: Readonly<Record<string, (value: string) => string>> = {
  web: (value) => `https://${value}`,
  phones: (value) => `tel:${value}`,
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const LEAVES_SITE = /^(?:(?:https?:)?\/\/|mailto:|tel:)/iu;
const IN_TEXT = /https?:\/\/[^\s"'<>]+|\bwww\.[^\s"'<>]+/giu;

function hostOf(address: string): string {
  if (/^mailto:/iu.test(address)) return "mailto";
  if (/^tel:/iu.test(address)) return "tel";
  try {
    return new URL(address.startsWith("//") ? `https:${address}` : address).host || address;
  } catch {
    return address;
  }
}

function found(file: string, at: readonly PathSegment[], address: string, leaves: boolean): FoundAddress {
  return { file, path: formatPath(at), address, host: leaves ? hostOf(address) : null };
}

function fromString(file: string, at: readonly PathSegment[], key: string | undefined, text: string): FoundAddress[] {
  const plain = key === undefined ? undefined : PLAIN_ADDRESS_FIELDS[key];
  if (plain !== undefined) return [found(file, at, plain(text), true)];
  if (LEAVES_SITE.test(text)) return [found(file, at, text, true)];
  if (EMAIL.test(text)) return [found(file, at, `mailto:${text}`, true)];
  if (text.startsWith("/")) return [found(file, at, text, false)];
  return [...text.matchAll(IN_TEXT)].map((match) => found(file, at, /^www\./iu.test(match[0]) ? `https://${match[0]}` : match[0], true));
}

/** A link target that names a page rather than an address: a page of the site, or a record's page. */
function fromTarget(file: string, at: readonly PathSegment[], value: Readonly<Record<string, unknown>>): FoundAddress[] | null {
  const keys = Object.keys(value);
  if (keys.length === 1 && typeof value.page === "string") return [found(file, at, `(the site's ${value.page} page)`, false)];
  if (keys.length === 2 && typeof value.type === "string" && typeof value.id === "string") return [found(file, at, `(the page of ${value.type} ${value.id})`, false)];
  return null;
}

function walk(file: string, value: unknown, at: readonly PathSegment[], key: string | undefined): FoundAddress[] {
  if (typeof value === "string") return fromString(file, at, key, value);
  // The items of a list keep the list's name: each of `phones` is a phone.
  if (Array.isArray(value)) return value.flatMap((item, index) => walk(file, item, [...at, index], key));
  if (typeof value !== "object" || value === null) return [];
  const fields = value as Readonly<Record<string, unknown>>;
  return fromTarget(file, at, fields) ?? Object.entries(fields).flatMap(([name, item]) => walk(file, item, [...at, name], name));
}

/** Every address `record`, the content file `file`, holds or makes. */
export function addressesIn(file: string, record: unknown): FoundAddress[] {
  return walk(file, record, [], undefined);
}

/** The block: the hosts outside the site first, each with its addresses, then the site's own paths and pages. */
export function addressLines(addresses: readonly FoundAddress[], shown: (text: string) => string): string[] {
  if (addresses.length === 0) return ["Links and addresses in its records: none."];
  const where = (one: FoundAddress): string => `      ${shown(one.address)}    (${shown(one.file)} ${shown(one.path)})`;
  const hosts = new Map<string, FoundAddress[]>();
  for (const one of addresses) if (one.host !== null) hosts.set(one.host, [...(hosts.get(one.host) ?? []), one]);
  const outside = [...hosts.entries()].sort(([a], [b]) => a.localeCompare(b)).flatMap(([host, list]) => [`    ${shown(host)}`, ...list.map(where)]);
  const inside = addresses.filter((one) => one.host === null).sort((a, b) => a.address.localeCompare(b.address));
  return [
    "Links and addresses in its records, in full:",
    `  Outside the site${outside.length === 0 ? ": none" : ""}`,
    ...outside,
    `  On the site${inside.length === 0 ? ": none" : ""}`,
    ...inside.map((one) => where(one).slice(2)),
  ];
}
