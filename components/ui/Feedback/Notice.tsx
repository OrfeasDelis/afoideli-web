// Notice, after the original Feedback README and preview (design-system/vendor/components/Feedback): a status in an
// icon and words, never in colour alone. Neutral for the demo status, unknown availability and limitations; success
// for a confirmation; error for the error summary. A notice either states one message, as one paragraph, or opens with
// a bold title followed by its body. A form's notices carry the state its behaviour gives them: hidden until needed,
// focusable from script once shown, and a status region for a result that is announced politely. A page that is itself
// the answer to a failed submit (the password page) gives its summary the focus as it loads (autofocus), which the
// browser honours with scripts off too.
import type { ReactElement, ReactNode, Ref } from "react";
import { cx } from "@/components/ui/html";
import { Icon, type IconName } from "@/components/ui/Icon";

export type NoticeTone = "neutral" | "success" | "error";

export interface NoticeProps {
  /** neutral, with the info icon (the default); success, with the check; error, with the alert. */
  readonly tone?: NoticeTone;
  /** A bold first line (.ad-notice__title), in the page's language. */
  readonly title?: string;
  /** With a title, the blocks that follow it (a <p>, a <ul>); without one, the message itself, set as one paragraph. */
  readonly children: ReactNode;
  /** Hidden until the form needs it, as the error summary and the demo result wait. */
  readonly hidden?: boolean;
  /** -1 for a notice the form moves focus to once it is shown. */
  readonly tabIndex?: -1;
  /** Focus as the page loads, with tabIndex -1: a page that is the answer to a failed submit. */
  readonly autoFocus?: boolean;
  /** status for a result that is announced politely. */
  readonly role?: "status";
  /** The element, for the form that moves focus to it. */
  readonly ref?: Ref<HTMLDivElement>;
}

const TONE_ICON: Readonly<Record<NoticeTone, IconName>> = { neutral: "info", success: "check", error: "alert" };

export function Notice({ tone = "neutral", title, children, hidden, tabIndex, autoFocus, role, ref }: NoticeProps): ReactElement {
  return (
    <div className={cx("ad-notice", tone !== "neutral" && `ad-notice--${tone}`)} role={role} hidden={hidden} tabIndex={tabIndex} autoFocus={autoFocus} ref={ref}>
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
