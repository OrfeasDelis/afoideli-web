// The site's form's answer (step 8, D-04), the system's Notice with the state the form gives it: hidden until an answer
// comes, then a status region that takes focus. It tells the truth: «sent» only once the mail server has accepted the
// request; otherwise that nothing was sent and why, in words a visitor can act on, with each showroom's phones and the
// email address beside it (from content, through EnquirySiteProvider) wherever sending failed or was refused. An answer
// that names fields is shown by the error summary instead. A page opened before the site was updated, whose action the
// server no longer recognises, has a notice of its own: the title of a request not sent, then the owner's sentence alone
// (round 17, wave 9, the owner's answer of 23 November: "A notice of its own, as worded").
import { useTranslations } from "next-intl";
import type { ReactElement, RefObject } from "react";
import { Notice, type NoticeTone } from "@/components/ui/Feedback";
import type { FormOutcome, FormResult } from "./form-result";
import { useEnquirySite, type EnquiryContacts } from "./site-context";
import { ENQUIRY_TYPE_MESSAGES } from "./types";

type Shown = Exclude<FormOutcome, "idle" | "invalid">;

const TONES: Readonly<Record<Shown, NoticeTone>> = {
  sent: "success",
  unconfigured: "neutral",
  early: "neutral",
  expired: "neutral",
  failed: "error",
  refused: "error",
  limited: "error",
  busy: "error",
  unknownItem: "error",
  changed: "error",
  uncertain: "neutral",
};

/** The outcomes after which a visitor is shown another way to reach the business. */
const WITH_CONTACTS: ReadonlySet<Shown> = new Set(["unconfigured", "failed", "refused", "limited", "busy", "uncertain"]);

function Contacts({ contacts }: { readonly contacts: EnquiryContacts }): ReactElement {
  const t = useTranslations("site.enquiry");
  const form = useTranslations("tpl.enquiryForm");
  return (
    <>
      <p>{t("contactUs")}</p>
      <ul className="site-enquiry__contacts">
        {contacts.showrooms.map((room) => (
          <li key={room.showroom}>
            {`${room.showroom}: `}
            {room.phones.map((phone, index) => (
              <span key={phone.href}>
                {index > 0 ? ", " : null}
                <a className="ad-link ad-tech" href={phone.href}>
                  {phone.label}
                </a>
              </span>
            ))}
          </li>
        ))}
        {contacts.email === null ? null : (
          <li>
            {`${form("email")}: `}
            <a className="ad-link" href={contacts.email.href}>
              {contacts.email.label}
            </a>
          </li>
        )}
      </ul>
    </>
  );
}

export interface ResultNoticeProps {
  readonly result: FormResult;
  readonly shown: boolean;
  readonly noticeRef: RefObject<HTMLDivElement | null>;
}

export function ResultNotice({ result, shown, noticeRef }: ResultNoticeProps): ReactElement {
  const t = useTranslations("site.enquiry");
  const form = useTranslations("tpl.enquiryForm");
  const { contacts } = useEnquirySite();
  const outcome: Shown = result.outcome === "idle" || result.outcome === "invalid" ? "failed" : result.outcome;
  const visible = shown && result.outcome !== "idle" && result.outcome !== "invalid";
  const sent = result.sent;
  const body = (() => {
    if (outcome !== "sent") return t(outcome, { submit: form("submit") });
    if (sent === undefined) return t("sentPlain");
    const type = form(ENQUIRY_TYPE_MESSAGES[sent.type].title);
    return sent.items.length === 0 ? t("sentType", { type }) : t("sentAbout", { type, items: sent.items.join(", ") });
  })();
  return (
    <Notice
      tone={TONES[outcome]}
      title={t(outcome === "sent" ? "sentTitle" : outcome === "uncertain" ? "uncertainTitle" : "notSentTitle")}
      role="status"
      hidden={!visible}
      tabIndex={result.outcome === "idle" ? undefined : -1}
      ref={noticeRef}
    >
      <p>{body}</p>
      {visible && contacts !== null && WITH_CONTACTS.has(outcome) ? <Contacts contacts={contacts} /> : null}
    </Notice>
  );
}
