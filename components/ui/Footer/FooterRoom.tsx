// One showroom in the footer's showrooms column (bundle.js, tpl.footer; bundle.css .ad-footer__room): the name in
// bold, linked to the showroom's own page where the site gives one, then the address, the phones and the opening
// hours, each group on its own line, phones and hours separated by « · ».
import Link from "next/link";
import { Fragment, type ReactElement } from "react";
import { AddressLines, type ShowroomHours } from "@/components/ui/ShowroomCard";
import type { LinkView } from "@/components/ui/types";

/** A showroom as the footer shows it. */
export interface FooterShowroom {
  readonly name: string;
  /** The showroom's page (SITE_PLAN.md 1.2); without it the name is not a link, as in the system's footer. */
  readonly href?: string;
  /** The address, one entry per line. */
  readonly address: readonly string[];
  /** Each phone as written (label), with its tel: address (href). */
  readonly phones: readonly LinkView[];
  /** The opening hours with the short day names the record stores («Δευ–Παρ»: Showroom.hours[].daysShort). */
  readonly hours: readonly ShowroomHours[];
}

/** The system's separator between the items of one footer line: phones, hours, the bottom line's links. */
export const SEPARATOR = " · ";

export function FooterRoom({ name, href, address, phones, hours }: FooterShowroom): ReactElement {
  return (
    <div className="ad-footer__room">
      <strong>{href === undefined ? name : <Link href={href}>{name}</Link>}</strong>
      <AddressLines lines={address} />
      <br />
      {phones.map((phone, index) => (
        <Fragment key={phone.href}>
          {index > 0 && SEPARATOR}
          <a href={phone.href}>{phone.label}</a>
        </Fragment>
      ))}
      <br />
      {hours.map((line) => `${line.days} ${line.time}`).join(SEPARATOR)}
    </div>
  );
}
