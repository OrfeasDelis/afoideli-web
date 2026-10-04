// The system's icon button (Button README and preview; bundle.css .ad-iconbtn): 44 × 44 (size-touch), an icon and no
// visible label, so it always carries an aria-label. It may show a count on its icon, as the saved-list button does. A
// client component gives it its behaviour through `behaviour` (step 1.9): a drawer's opener or close button.
import type { ReactElement } from "react";
import { ariaFlag, cx } from "@/components/ds/html";
import { Icon, type IconName } from "@/components/ds/Icon";
import type { ButtonBehaviour, PreviewState } from "@/components/ds/types";

export interface IconButtonProps {
  readonly icon: IconName;
  /** The accessible name (aria-label), in the page's language. */
  readonly label: string;
  /** A count on the icon (.ad-count); bundle.css hides it at 0 through its data-count attribute. */
  readonly count?: number;
  /** A class of the component the button belongs to, such as ad-header__menu. */
  readonly className?: string;
  readonly state?: PreviewState;
  readonly type?: "button" | "submit";
  readonly disabled?: boolean;
  /** Whether what the button discloses is shown (aria-expanded), as on the menu button. */
  readonly expanded?: boolean;
  /** What a client component's hook gives the button (step 1.9): spread last, so the hook's state wins. */
  readonly behaviour?: ButtonBehaviour;
}

export function IconButton({
  icon,
  label,
  count,
  className,
  state,
  type = "button",
  disabled,
  expanded,
  behaviour,
}: IconButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={cx("ad-iconbtn", className, state)}
      aria-label={label}
      disabled={disabled}
      aria-expanded={ariaFlag(expanded)}
      {...behaviour}
    >
      <Icon name={icon} />
      {count !== undefined && (
        <span className="ad-count" data-count={String(count)}>
          {count}
        </span>
      )}
    </button>
  );
}
