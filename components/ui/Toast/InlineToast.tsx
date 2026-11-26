// The toast as the original Feedback and Shortlist previews draw it (.ad-toast--inline): in the flow, always shown,
// and not a live region. Only the component gallery shows it; a page's toast is Toast.
import type { ReactElement } from "react";
import { ToastContent } from "./ToastContent";

export interface InlineToastProps {
  /** The message, in the page's language. */
  readonly text: string;
}

export function InlineToast({ text }: InlineToastProps): ReactElement {
  return (
    <div className="ad-toast ad-toast--inline">
      <ToastContent text={text} />
    </div>
  );
}
