// The enquiry form's two notices, after the original template (tpl.enquiryForm): the error summary at the top and the
// demonstration's result at the bottom, Feedback's ErrorSummary and Notice with the state the form gives them: hidden
// until needed, focusable from script (tabindex -1), and the result a status region. The summary links each problem to
// its field; the form moves focus to the field and keeps the page's address. The result says plainly that nothing was
// sent, «Δοκιμαστική λειτουργία: το αίτημα ΔΕΝ στάλθηκε.», and what would have been: the request type and the attached
// products. It becomes focusable once it has been shown, as the original bindForms leaves it.
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactElement, RefObject } from "react";
import { ErrorSummary, Notice } from "@/components/ui/Feedback";
import type { SentRequest, SummaryLink } from "./form-state";
import { ENQUIRY_TYPE_MESSAGES } from "./types";
import type { EnquiryField } from "@/lib/mail/rules";

export interface FormErrorSummaryProps {
  readonly links: readonly SummaryLink[];
  readonly shown: boolean;
  readonly summaryRef: RefObject<HTMLDivElement | null>;
  /** The id of a field the summary links to. */
  readonly fieldId: (field: EnquiryField) => string;
  readonly onFollow: (event: MouseEvent<HTMLAnchorElement>, field: EnquiryField) => void;
}

export function FormErrorSummary({ links, shown, summaryRef, fieldId, onFollow }: FormErrorSummaryProps): ReactElement {
  const errors = links.map(({ field, message }) => ({ field, href: `#${fieldId(field)}`, message }));
  return (
    <ErrorSummary
      errors={errors}
      hidden={!shown}
      tabIndex={-1}
      ref={summaryRef}
      onFollow={(event, error) => {
        const link = errors.find((candidate) => candidate.href === error.href);
        if (link !== undefined) onFollow(event, link.field);
      }}
    />
  );
}

export interface DemoResultProps {
  /** What would have been sent, once a valid submit has waited; null before. */
  readonly sent: SentRequest | null;
  readonly shown: boolean;
  readonly resultRef: RefObject<HTMLDivElement | null>;
}

export function DemoResult({ sent, shown, resultRef }: DemoResultProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  const type = sent === null ? "" : t(ENQUIRY_TYPE_MESSAGES[sent.type].title);
  const summary =
    sent === null
      ? ""
      : sent.context.length === 0
        ? t("demoSummary", { type })
        : t("demoSummaryAbout", { type, items: sent.context.join(", ") });
  return (
    <Notice
      tone="success"
      title={t("demoResult")}
      role="status"
      hidden={!shown}
      tabIndex={sent === null ? undefined : -1}
      ref={resultRef}
    >
      <p>{summary}</p>
    </Notice>
  );
}
