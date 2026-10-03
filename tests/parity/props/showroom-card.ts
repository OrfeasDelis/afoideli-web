// tpl.showroomCard's arguments as ShowroomCard's props (step 1.7). The template takes the system's Showroom and the
// language; the component takes the showroom as a view gives it (SITE_PLAN.md 2.6, 2.11): every line in the page's
// language and every link with its final address. The tel: and mailto: addresses are built here as the system's
// templates build them, +30 and the number's digits, because on the site the view builds them, not the component.
// The assist block's and the footer's adapters build their phone links the same way.
import * as z from "zod";
import type { ShowroomCardProps } from "@/components/ds/ShowroomCard";
import type { LinkView } from "@/components/ds/types";
import { resolveShowroom } from "../component-parity.ts";
import { LangOption, Localized, LocalizedList } from "./schemas.ts";

/** The system's Showroom (components/index.d.ts). */
const SystemShowroom = z.object({
  id: z.string(),
  name: Localized,
  address: LocalizedList,
  phones: z.array(z.string()),
  email: z.string(),
  hours: z.array(z.object({ el: z.string(), en: z.string(), t: z.string(), tEn: z.string().optional() })),
  maps: z.string(),
});

const ShowroomCardArgs = z.tuple([SystemShowroom, LangOption]);

/** A phone as written, with the tel: address the system's templates give it: +30 and the number's digits. */
export function phoneLink(phone: string): LinkView {
  return { href: `tel:+30${phone.replace(/\s/g, "")}`, label: phone };
}

/** An email address with its mailto: address. */
export function emailLink(email: string): LinkView {
  return { href: `mailto:${email}`, label: email };
}

/** ShowroomCard's props for one call of tpl.showroomCard(showroom, { lang }). */
export function showroomCardProps(args: readonly unknown[]): ShowroomCardProps {
  const [showroom, { lang }] = ShowroomCardArgs.parse(args);
  const view = resolveShowroom(showroom, lang);
  return {
    name: view.name,
    address: view.address,
    hours: view.hours,
    phones: view.phones.map(phoneLink),
    email: emailLink(view.email),
    maps: view.maps,
  };
}
