"use client";
// The page's toast (step 1.9): tpl.toast in bundle.js with the system's toast() behaviour (Feedback README: inverse,
// bottom-centre, role="status", 2.6 s, never the only record of something important). app/[locale]/layout.tsx renders
// it once per page; any client component sends it a message with showToast(text) from components/ds/behaviour, as the
// save toggle does. The polite live region is a wrapper that is always rendered and never hidden, with the system's
// .ad-toast inside it (DECISIONS.md 1.8, Toast): a region that appears together with its text is not reliably
// announced. .ad-toast shows the message for 2.6 s through `hidden`; each message is written anew, so the same words
// twice are announced twice; after 2.6 s the last message stays inside the hidden toast, as the system leaves it. The
// server and hydration render the empty region and the hidden toast.
import type { ReactElement } from "react";
import { useToast } from "@/components/ds/behaviour";
import { ToastContent } from "./ToastContent";

export function Toast(): ReactElement {
  const { regionProps, toastProps, message } = useToast();
  return (
    <div {...regionProps}>
      <div className="ad-toast" {...toastProps}>
        {message === null ? null : <ToastContent key={message.id} text={message.text} />}
      </div>
    </div>
  );
}
