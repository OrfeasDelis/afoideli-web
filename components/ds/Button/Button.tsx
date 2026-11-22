// The system's Button (design-system/vendor/components/Button: README and preview; bundle.css section 4): the .ad-btn
// action in its weights and sizes, as a <button> or, given an href, a link through next/link (a plain link for a file to
// download, which nothing may fetch before a click: round 17, wave 8, BR-08). The system has no
// template for it: the markup follows the preview and the templates that write buttons (assist, downloads, showroom
// card, enquiry form, swatch group, range explorer). One primary per view; labels start with a verb and arrive in the
// page's language. A client component gives a <button> its behaviour through `behaviour` (step 1.9).
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { ariaFlag, cx } from "@/components/ds/html";
import { Icon, type IconName } from "@/components/ds/Icon";
import type { ButtonBehaviour, PreviewState } from "@/components/ds/types";

/** What every button writes, whether it is a <button> or a link (EnquiryAction takes these too). */
export interface ButtonBaseProps {
  /** primary (the one thing the view is for), secondary or ghost; none gives the bare .ad-btn. */
  readonly variant?: "primary" | "secondary" | "ghost";
  /** lg: 52px (size-control-lg), the contextual main action; the default is 44px. */
  readonly size?: "lg";
  /** The container's full width (.ad-btn--block). */
  readonly block?: boolean;
  /** An icon before the label; the label is then wrapped in a <span>, as every system button with an icon writes it. */
  readonly icon?: IconName;
  /** The label. Without an icon it is written as given, so a caller may wrap it as a template does. */
  readonly children: ReactNode;
  /** Visually hidden text after the label that completes the accessible name (.ad-sr), as the downloads write it. */
  readonly srSuffix?: string;
  /** A class of the component the button belongs to, such as ad-download__action. */
  readonly className?: string;
  readonly state?: PreviewState;
}

export interface ButtonAsButtonProps extends ButtonBaseProps {
  readonly href?: undefined;
  readonly type?: "button" | "submit";
  readonly disabled?: boolean;
  /**
   * For an action that can be in progress: renders the system's spinner, shown while busy is true (aria-busy).
   * Leave it out for an action that never waits.
   */
  readonly busy?: boolean;
  /** A toggle's state (aria-pressed), as on the save button. */
  readonly pressed?: boolean;
  /** Whether what the button discloses is shown (aria-expanded). */
  readonly expanded?: boolean;
  /** Hidden while it has nothing to do, as the empty state hides «Καθαρισμός φίλτρων» with nothing ticked. */
  readonly hidden?: boolean;
  /** What a client component's hook gives the button (step 1.9): spread last, so the hook's state wins. */
  readonly behaviour?: ButtonBehaviour;
}

export interface ButtonAsLinkProps extends ButtonBaseProps {
  /** The final address a view gives. */
  readonly href: string;
  /** Saves the linked file instead of opening it. */
  readonly download?: boolean;
}

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

function ButtonLabel({ icon, children, srSuffix }: Pick<ButtonBaseProps, "icon" | "children" | "srSuffix">): ReactElement {
  return (
    <>
      {icon && <Icon name={icon} />}
      {icon ? <span>{children}</span> : children}
      {srSuffix && <span className="ad-sr">{srSuffix}</span>}
    </>
  );
}

export function Button(props: ButtonProps): ReactElement {
  const { variant, size, block = false, icon, children, srSuffix, className, state } = props;
  const classes = cx("ad-btn", variant && `ad-btn--${variant}`, size && `ad-btn--${size}`, block && "ad-btn--block", className, state);
  const label = <ButtonLabel icon={icon} srSuffix={srSuffix}>{children}</ButtonLabel>;
  // A file to download is a plain link (round 17, wave 8, BR-08): Next.js prefetches a Link as soon as it scrolls into
  // view, which for a document meant the whole file in the background, without a click. A page stays a Link.
  if (props.href !== undefined && props.download) {
    return (
      <a className={classes} href={props.href} download>
        {label}
      </a>
    );
  }
  if (props.href !== undefined) {
    return (
      <Link className={classes} href={props.href}>
        {label}
      </Link>
    );
  }
  const { type = "button", disabled, busy, pressed, expanded, hidden, behaviour } = props;
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      hidden={hidden}
      aria-busy={busy ? "true" : undefined}
      aria-pressed={ariaFlag(pressed)}
      aria-expanded={ariaFlag(expanded)}
      {...behaviour}
    >
      {busy !== undefined && <span className="ad-spinner" aria-hidden="true" />}
      {label}
    </button>
  );
}
