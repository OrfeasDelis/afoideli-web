"use client";
// The site's enquiry form (step 8, D-04; R-26): the system's form, which sends. Its markup is the system's with the
// changes sending needs, each made here and nowhere else:
//   - the form's action is the Server Action (through useActionState), so a submit made before the page's scripts run, or
//     without them, posts to it and the page answers at #enquiry with the result; it posts (React sets the method);
//   - beside the fields go the page's language, the token that dates the form, the page's own address (page-path.ts),
//     the attached items and the honeypot (CarriedFields);
//   - every field carries its longest length, and keeps what was entered on a page rendered after a submit without
//     scripts; every field is checked, with the rules the server applies again (live-checks.ts), and the roles send
//     their ids;
//   - the caption beside the button says that nothing is sent only where the site has no mail settings;
//   - the demonstration's result is replaced by the answer's notice (ResultNotice), which tells the truth.
// The consent line is the site's (EnquirySiteProvider) when content holds one, else the props'. The compact band of a
// record's page (A-06) puts what the request is about before the request types, keeps its title for assistive technology
// only (the band's heading stands beside it), and holds every field after the types in one group, which its stylesheet
// shows once a type is chosen.
import { useTranslations } from "next-intl";
import { useId, useRef, type ReactElement } from "react";
import { ATTACHMENT_LIMITS, FIELD_LIMITS } from "@/lib/mail/rules";
import { CarriedFields } from "./CarriedFields";
import { ConsentField } from "./ConsentField";
import { ContextField } from "./ContextField";
import type { EnquiryFormProps } from "./EnquiryForm";
import { fieldState } from "./form-state";
import { FormErrorSummary } from "./FormNotices";
import { controlPart } from "./live-checks";
import { useFormPage } from "./page-path";
import { RequestTypes } from "./RequestTypes";
import { ResultNotice } from "./ResultNotice";
import { SelectFields } from "./SelectFields";
import { useEnquirySite } from "./site-context";
import { SubmitRow } from "./SubmitRow";
import { TextField } from "./TextField";
import type { EnquiryLive } from "./types";
import { partId } from "./useEnquiryForm";
import { useLiveEnquiryForm } from "./useLiveEnquiryForm";

export interface LiveEnquiryFormProps extends EnquiryFormProps {
  readonly live: EnquiryLive;
}

/** The form's props with the category the request is about (D-07) as its first chip. */
function withCategory(props: LiveEnquiryFormProps): LiveEnquiryFormProps {
  const { category } = props.live;
  if (category === undefined) return props;
  return { ...props, context: [{ id: `category:${category.id}`, label: category.label, kind: "category", ref: category.id }, ...(props.context ?? [])] };
}

export function LiveEnquiryForm(given: LiveEnquiryFormProps): ReactElement {
  const props = withCategory(given);
  const { title, showrooms, message, live } = props;
  const t = useTranslations("tpl.enquiryForm");
  const words = useTranslations("site.enquiry");
  const site = useEnquirySite();
  const consent = site.consent ?? props.consent;
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<HTMLUListElement>(null);
  const form = useLiveEnquiryForm(props, live, formId, { formRef, titleRef, summaryRef, noticeRef, contextRef });
  const page = useFormPage(live.lang);
  const { state, result } = form;
  const values = result.values;
  const id = (part: string): string => partId(formId, part);
  const compact = live.compact === true;
  const types = <RequestTypes chosen={state.type} onChoose={form.chooseType} firstId={id("type")} />;
  const context = (
    <ContextField
      items={state.context}
      emptied={state.emptied}
      listRef={contextRef}
      onRemove={form.remove}
      {...(state.leftOut > 0 ? { note: words("itemsLeftOut", { max: ATTACHMENT_LIMITS.items, count: state.leftOut }) } : {})}
      {...(compact ? { className: "site-enquiry__about" } : {})}
    />
  );
  return (
    <form
      className={compact ? "ad-form site-enquiry--compact" : "ad-form"}
      action={form.formAction}
      noValidate
      aria-labelledby={id("title")}
      onSubmit={form.submit}
      ref={formRef}
    >
      <FormErrorSummary links={state.summary} shown={state.summaryShown} summaryRef={summaryRef} fieldId={(field) => id(controlPart(field))} onFollow={form.follow} />
      <h2 className={compact ? "ad-sr" : "ad-h2"} id={id("title")} tabIndex={-1} ref={titleRef}>
        {title ?? t("defaultTitle")}
      </h2>
      {compact ? context : types}
      {compact ? types : context}
      <CarriedFields lang={live.lang} token={form.token} page={page} items={state.context} trapId={id("website")} />
      {/* The fields: in the compact band, shown once a request type is chosen (styles/floor-bath/enquiry.css). */}
      <div className="site-enquiry__fields">
        <SelectFields
          roomId={id("room")}
          roleId={id("role")}
          showrooms={showrooms}
          showroom={state.showroom}
          onShowroomChange={form.chooseShowroom}
          live={{ role: values?.role ?? "", showroomState: fieldState(state, "showroom"), roleState: fieldState(state, "role") }}
        />
        <div className="ad-form__row ad-form__row--2">
          <TextField id={id("name")} name="name" label={t("name")} autoComplete="name" maxLength={FIELD_LIMITS.name} defaultValue={values?.name ?? ""} check={form.check("name")} />
          <TextField
            id={id("email")}
            name="email"
            type="email"
            label={t("email")}
            hint={t("emailHint")}
            autoComplete="email"
            maxLength={FIELD_LIMITS.email}
            defaultValue={values?.email ?? ""}
            check={form.check("email")}
          />
        </div>
        <div className="ad-form__row ad-form__row--2">
          <TextField id={id("phone")} name="phone" type="tel" label={t("phone")} autoComplete="tel" optional maxLength={FIELD_LIMITS.phone} defaultValue={values?.phone ?? ""} check={form.check("phone")} />
          <TextField id={id("area")} name="area" label={t("area")} optional maxLength={FIELD_LIMITS.area} defaultValue={values?.area ?? ""} check={form.check("area")} />
        </div>
        <TextField
          id={id("message")}
          name="message"
          label={t("message")}
          multiline
          optional
          maxLength={FIELD_LIMITS.message}
          defaultValue={values?.message ?? message ?? ""}
          check={form.check("message")}
        />
        <ConsentField id={id("consent")} consent={consent} check={form.check("consent")} defaultChecked={values?.consent ?? false} />
        <SubmitRow busy={state.busy} note={live.sending ? null : words("offNote")} />
      </div>
      <ResultNotice result={result} shown={form.noticeShown} noticeRef={noticeRef} />
    </form>
  );
}
