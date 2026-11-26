"use client";
// The enquiry form, after the original template (tpl.enquiryForm in design-system/vendor/components/bundle.js) and its
// bindForms behaviour. In order: the error summary, hidden until a failed submit; the title, which an enquiry action
// moves focus to; the request type as four choice cards; «Σχετικά με» with the attached products as removable chips;
// the showroom and who is asking; name, email, phone, project area and message; the consent box; the submit row.
// Given `live`, it is the site's form, which sends (LiveEnquiryForm); without it, the demonstration form that the
// component gallery shows, which never sends: it says so beside its button and, after a valid submit, says what would
// have been sent. The props give the first state; an enquiry action changes it later through prefillEnquiry.
// The page's band carries #enquiry. The <form> posts, where the original names no method: a submit made before the
// page's scripts run, or without them, would otherwise put the visitor's name, email and phone in the query, and so in
// the address bar, the history and the server's access log.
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
  /** The request type chosen first; information when none is given, as in the original form. */
  readonly type?: EnquiryType;
  /** What the page attaches: each a removable chip, once. */
  readonly context?: readonly EnquiryContextItem[];
  /** The showroom chosen first, by id; «Όποιο εξυπηρετεί» when none is given or the form does not offer it. */
  readonly showroom?: string;
  /** The showrooms to choose from, in order. */
  readonly showrooms: readonly EnquiryShowroom[];
  /** The message field's first text. */
  readonly message?: string;
  /** The consent line, from content: words, and the privacy page's link once one exists. */
  readonly consent: readonly [ConsentPart, ...ConsentPart[]];
  /** The site's form, which sends; the demonstration form when not given. */
  readonly live?: EnquiryLive;
}

export function EnquiryForm(props: EnquiryFormProps): ReactElement {
  return props.live === undefined ? <DemoEnquiryForm {...props} /> : <LiveEnquiryForm {...props} live={props.live} />;
}

/** The demonstration form, which never sends and says so. */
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
