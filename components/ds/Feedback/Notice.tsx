// The system's notice (Feedback README and preview; bundle.css .ad-notice): a status in an icon and words, never in
// colour alone. Neutral for the demo status, unknown availability and limitations; success for a confirmation; error
// for the error summary. A notice either states one message, as one paragraph, or opens with a bold title followed by
// its body.
import type { ReactElement, ReactNode } from "react";
import { cx } from "@/components/ds/html";
import { Icon, type IconName } from "@/components/ds/Icon";

export type NoticeTone = "neutral" | "success" | "error";

export interface NoticeProps {
  /** neutral, with the info icon (the default); success, with the check; error, with the alert. */
  readonly tone?: NoticeTone;
  /** A bold first line (.ad-notice__title), in the page's language. */
  readonly title?: string;
  /** With a title, the blocks that follow it (a <p>, a <ul>); without one, the message itself, set as one paragraph. */
  readonly children: ReactNode;
}

const TONE_ICON: Readonly<Record<NoticeTone, IconName>> = { neutral: "info", success: "check", error: "alert" };

export function Notice({ tone = "neutral", title, children }: NoticeProps): ReactElement {
  return (
    <div className={cx("ad-notice", tone !== "neutral" && `ad-notice--${tone}`)}>
      <Icon name={TONE_ICON[tone]} />
      {title === undefined ? (
        <p>{children}</p>
      ) : (
        <div>
          <p className="ad-notice__title">{title}</p>
          {children}
        </div>
      )}
    </div>
  );
}
