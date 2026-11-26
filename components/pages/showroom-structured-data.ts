// A showroom's structured data (round 17, D-11): a schema.org Store built from the showroom record's own facts, as the
// record writes them, at absolute addresses on the site's origin. The record writes its address and its hours as text and
// has no geo, so the address is given as its lines joined, and no opening hours or coordinates are given: converting the
// record's day names into schema.org's day codes, or parsing a postal code out of an address line, would be writing a
// fact the record does not state. ShowroomStructuredData.tsx decides when it is given.
import type { ShowroomView } from "@/lib/content";

export function showroomStructuredData(room: ShowroomView, company: string, origin: string): Readonly<Record<string, unknown>> {
  const absolute = (path: string): string => new URL(path, origin).href;
  const hero = room.media.hero ?? null;
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    name: `${company} · ${room.name}`,
    url: absolute(room.href),
    address: room.address.join(", "),
    ...(room.phones.length === 0 ? {} : { telephone: [...room.phones] }),
    email: room.email,
    hasMap: room.maps,
    ...(hero === null ? {} : { image: absolute(hero.src) }),
    parentOrganization: { "@type": "Organization", name: company, url: absolute("/") },
  };
}
