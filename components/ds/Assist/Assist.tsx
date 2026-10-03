// The system's assist block, tpl.assist in bundle.js (bundle.css .ad-assist): the help under a listing, on the quiet
// ground: a heading and one sentence, then the showroom-visit action and a showroom's phone. The heading and the
// sentence are content (Site.assist, SITE_PLAN.md 2.6 and 3.3), because the system's own sentence states a claim no
// source supports (messages/register.json, assistBody); the phone is a showroom record's. Only the action's label is
// the interface's (ds.visit). The stack's gap is the template's own per-instance parameter, written as it writes it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import type { LinkView } from "@/components/ds/types";

/** The template's gap between the heading and the sentence (--ad-stack; the value of space-2). */
const STACK_GAP = "8px";

export interface AssistProps {
  /** The block's heading, in the page's language (Site.assist.title). */
  readonly title: string;
  /** Its one sentence, in the page's language (Site.assist.body). */
  readonly body: string;
  /** The visit action's final address: Contact, with the showroom request preset. */
  readonly visitHref: string;
  /** A showroom's phone: its tel: address and the number as the brand book writes it; left out when none is given. */
  readonly phone?: LinkView;
}

export function Assist({ title, body, visitHref, phone }: AssistProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <aside className="ad-assist">
      <div className="ad-stack" style={{ "--ad-stack": STACK_GAP }}>
        <h2 className="ad-h3">{title}</h2>
        <p className="ad-body-sm ad-measure">{body}</p>
      </div>
      <div className="ad-btnrow">
        <Button variant="secondary" href={visitHref} icon="calendar">
          {t("visit")}
        </Button>
        {phone ? (
          <Button variant="ghost" href={phone.href} icon="phone">
            {phone.label}
          </Button>
        ) : null}
      </div>
    </aside>
  );
}
