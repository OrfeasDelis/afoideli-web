// What the original bundle.js's toast() writes into .ad-toast: the check icon, then the message. Every toast is a
// confirmation; words, never the icon alone (the original Feedback README).
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";

export interface ToastContentProps {
  /** The message, in the page's language. */
  readonly text: string;
}

export function ToastContent({ text }: ToastContentProps): ReactElement {
  return (
    <>
      <Icon name="check" />
      <span>{text}</span>
    </>
  );
}
