// tpl.showroomCard's arguments as ShowroomCard's props (step 1.7). The template takes the system's Showroom and the
// language; the component takes the showroom as a view gives it (SITE_PLAN.md 2.6, 2.11): every line in the page's
// language and every link with its final address. The tel: and mailto: addresses are built as the system's templates
// build them, +30 and the number's digits, by the site's own helpers (components/site/contact-links.ts), because on the
// site the view builds them, not the component. The footer's and the mobile navigation's adapters take them from there too.
import * as z from "zod";
import type { ShowroomCardProps } from "@/components/ds/ShowroomCard";
import { emailLink, phoneLink } from "@/components/site/contact-links";
import { resolveShowroom } from "../data";
import { LangOption, Localized, LocalizedList } from "../schemas";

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
