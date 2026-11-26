"use client";
// The system's enquiry form, tpl.enquiryForm in bundle.js with bindForms's behaviour (step 1.9; EnquiryForm README;
// 30-accessibility.md; SITE_PLAN.md 3.3, 3.9): the contextual enquiry. In order: the error summary, hidden until a
// failed submit; the title, which an enquiry action moves focus to; the request type as four choice cards; «Σχετικά με»
// with the attached products as removable chips; the showroom and who is asking; name, email, phone, project area and
// message; the consent box; the submit row; the demo result, hidden until a valid submit has waited. The form never
// sends: it says so beside its button and, after a valid submit, says what would have been sent. The Server Action is
// step 8's. The props give the first state; an enquiry action changes it later through prefillEnquiry (prefill.ts).
// The page's band carries #enquiry, so the form's markup stays the system's, with one change to the <form> element: it
// posts. The system's form names no method, so a submit made before the page's scripts run, or without them, would send
// the visitor's name, email and phone as a query, into the address bar, the history and the server's access log; posted,
// they go in the request body and the page answers as it does a visit (the hardening of 2026-11-19).
// Given `live`, the form is the site's, which sends (LiveEnquiryForm, step 8); without it, the demonstration, which the
// design system's previews keep.
import { useTranslations } from "next-intl";
import { useId, useRef, type ReactElement } from "react";
import { ConsentField } from "./ConsentField";
import { ContextField } from "./ContextField";
import { DemoResult, FormErrorSummary } from "./FormNotices";
import { RequestTypes } from "./RequestTypes";
import { SelectFields } from "./SelectFields";
import { SubmitRow } from "./SubmitRow";
import { TextField } from "./TextField";
import { LiveEnquiryForm } from "./LiveEnquiryForm";
import type { ConsentPart, EnquiryContextItem, EnquiryLive, EnquiryShowroom, EnquiryType } from "./types";
import { partId, useEnquiryForm } from "./useEnquiryForm";

export interface EnquiryFormProps {
  /** The form's heading; «Αίτημα» / "Enquiry" when none is given. */
  readonly title?: string;
  /** The request type chosen first; information when none is given, as the system's form. */
  readonly type?: EnquiryType;
  /** What the page attaches (SITE_PLAN.md 3.3): each a removable chip, once. */
  readonly context?: readonly EnquiryContextItem[];
  /** The showroom chosen first, by id; «Όποιο εξυπηρετεί» when none is given or the form does not offer it. */
  readonly showroom?: string;
  /** The showrooms to choose from, in order. */
  readonly showrooms: readonly EnquiryShowroom[];
  /** The message field's first text. */
  readonly message?: string;
  /** The consent line, from content: words, and the privacy page's link once one exists. */
  readonly consent: readonly [ConsentPart, ...ConsentPart[]];
  /** The site's form, which sends; the system's demonstration when not given. */
  readonly live?: EnquiryLive;
}

export function EnquiryForm(props: EnquiryFormProps): ReactElement {
  return props.live === undefined ? <DemoEnquiryForm {...props} /> : <LiveEnquiryForm {...props} live={props.live} />;
}

/** The system's form, which never sends and says so. */
function DemoEnquiryForm(props: EnquiryFormProps): ReactElement {
  const { title, showrooms, message, consent } = props;
  const t = useTranslations("tpl.enquiryForm");
  const formId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<HTMLUListElement>(null);
  const form = useEnquiryForm(props, formId, { titleRef, summaryRef, resultRef, contextRef });
  const { state } = form;
  const id = (part: string): string => partId(formId, part);
  return (
    <form className="ad-form" method="post" noValidate aria-labelledby={id("title")} onSubmit={form.submit}>
      <FormErrorSummary links={state.summary} shown={state.summaryShown} summaryRef={summaryRef} fieldId={id} onFollow={form.follow} />
      <h2 className="ad-h2" id={id("title")} tabIndex={-1} ref={titleRef}>
        {title ?? t("defaultTitle")}
      </h2>
      <RequestTypes chosen={state.type} onChoose={form.chooseType} />
      <ContextField items={state.context} emptied={state.emptied} listRef={contextRef} onRemove={form.remove} />
      <SelectFields roomId={id("room")} roleId={id("role")} showrooms={showrooms} showroom={state.showroom} onShowroomChange={form.chooseShowroom} />
      <div className="ad-form__row ad-form__row--2">
        <TextField id={id("name")} name="name" label={t("name")} autoComplete="name" check={form.check("name")} />
        <TextField id={id("email")} name="email" type="email" label={t("email")} hint={t("emailHint")} autoComplete="email" check={form.check("email")} />
      </div>
      <div className="ad-form__row ad-form__row--2">
        <TextField id={id("phone")} name="phone" type="tel" label={t("phone")} autoComplete="tel" optional />
        <TextField id={id("area")} name="area" label={t("area")} optional />
      </div>
      <TextField id={id("message")} name="message" label={t("message")} multiline optional defaultValue={message} />
      <ConsentField id={id("consent")} consent={consent} check={form.check("consent")} />
      <SubmitRow busy={state.busy} />
      <DemoResult sent={state.sent} shown={state.sentShown} resultRef={resultRef} />
    </form>
  );
}
