// The system's showroom card, tpl.showroomCard in bundle.js (ShowroomCard README; bundle.css .ad-showroom): one
// showroom's name, address, opening hours as a definition list, phones and email as tel: and mailto: links with
// tabular figures, the map link that opens in a new tab and says so to screen readers, and the booking route
// «Κλείστε ραντεβού», an enquiry action. Every value arrives resolved (SITE_PLAN.md 2.6, 2.11): lines in the page's
// language, each link with its final address, so the card builds no address of its own.
import { useTranslations } from "next-intl";
import { Fragment, type ReactElement } from "react";
import { EnquiryAction } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { LinkView } from "@/components/ui/types";
import { AddressLines } from "./AddressLines";

/** One line of opening hours: the days as written («Δευτέρα – Παρασκευή») and the time, or «Κλειστά» spelled out. */
export interface ShowroomHours {
  readonly days: string;
  readonly time: string;
}

export interface ShowroomCardProps {
  readonly name: string;
  /** The address, one entry per line. */
  readonly address: readonly string[];
  readonly hours: readonly ShowroomHours[];
  /** Each phone as the brand book writes it (label), with its tel: address (href). */
  readonly phones: readonly LinkView[];
  /** The email address (label), with its mailto: address (href). */
  readonly email: LinkView;
  /** The map address «Οδηγίες» opens, in a new tab. */
  readonly maps: string;
  /**
   * Where «Κλείστε ραντεβού» leads: the enquiry form with the showroom request and this showroom preset, on its own
   * page (#enquiry) or on Contact (SITE_PLAN.md 1.3, 3.9). Without it the action is the system's button, which does
   * nothing until a behaviour wires it, so every page passes one.
   */
  readonly enquiryHref?: string;
}

export function ShowroomCard({ name, address, hours, phones, email, maps, enquiryHref }: ShowroomCardProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.showroomCard");
  return (
    <article className="ad-showroom">
      <h3 className="ad-showroom__name">{name}</h3>
      <address>
        <AddressLines lines={address} />
      </address>
      <dl className="ad-hours" aria-label={ds("hours")}>
        {hours.map((line, index) => (
          <Fragment key={index}>
            <dt>{line.days}</dt>
            <dd>{line.time}</dd>
          </Fragment>
        ))}
      </dl>
      <div className="ad-contactlist">
        {phones.map((phone) => (
          <a key={phone.href} href={phone.href}>
            <Icon name="phone" className="ad-icon--sm" />
            <span>{phone.label}</span>
          </a>
        ))}
        <a href={email.href}>
          <Icon name="mail" className="ad-icon--sm" />
          <span>{email.label}</span>
        </a>
        <a href={maps} target="_blank" rel="noopener">
          <Icon name="pin" className="ad-icon--sm" />
          <span>{ds("directions")}</span>
          <span className="ad-sr">{` ${t("newTab")}`}</span>
        </a>
      </div>
      <div>
        <EnquiryAction variant="secondary" icon="calendar" enquiryHref={enquiryHref}>
          {ds("book")}
        </EnquiryAction>
      </div>
    </article>
  );
}
