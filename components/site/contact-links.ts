// The phone and email links of the site's views: Contact, the showroom pages and cards, the enquiry's contacts and the error
// page shown without the frame (round 17, wave 8b). Written as the first design system's templates write them (a phone as
// printed, called at +30 and its digits; an address as its own label), and moved here from the system's demo adapters
// (components/ds-preview/demo/props/showroom-card.ts), which take them from here too, since the demo goes at launch.
import type { LinkView } from "@/components/ds/types";

/** A phone as written, with the tel: address the system's templates give it: +30 and the number's digits. */
export function phoneLink(phone: string): LinkView {
  return { href: `tel:+30${phone.replace(/\s/g, "")}`, label: phone };
}

/** An email address with its mailto: address. */
export function emailLink(email: string): LinkView {
  return { href: `mailto:${email}`, label: email };
}
