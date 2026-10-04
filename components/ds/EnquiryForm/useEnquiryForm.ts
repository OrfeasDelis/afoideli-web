"use client";
// The enquiry form's behaviour (step 1.9), as bundle.js's bindForms and its enquiry actions give it (EnquiryForm README;
// 30-accessibility.md, the keyboard table and Forms). A submit never sends anything: it is a demonstration, and the
// Server Action is step 8's. A failed submit shows the error summary, which takes focus; a valid one waits 700 ms, then
// shows what would have been sent, which takes focus. An error clears as soon as its field is fixed and is checked
// again when the field is left. An enquiry action's prefill (prefill.ts) changes the form and, when it asks, moves focus
// to the title. Removing an attached product hands focus on, where the system's chip leaves the page with focus on it.
import { useLocale, useTranslations } from "next-intl";
import {
  useEffect,
  useEffectEvent,
  useReducer,
  type ChangeEvent,
  type Dispatch,
  type FocusEvent,
  type FormEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { buttonAt, useFocusAfterRender } from "@/components/ds/behaviour";
import {
  initialEnquiryFormState,
  reduceEnquiryForm,
  type EnquiryFormAction,
  type EnquiryFormInit,
  type EnquiryFormState,
  type FieldMessages,
  type FieldState,
} from "./form-state";
import { useEnquiryPrefill } from "./prefill";
import type { EnquiryType } from "./types";
import { problemOf, readRequired, REQUIRED_FIELDS, valueOf, type Problem, type RequiredField, type RequiredValues } from "./validation";

/** How long the demonstration waits before it says what would have been sent (bundle.js, bindForms). */
export const DEMO_SEND_DELAY_MS = 700;

/** A required field's check, for its input: its state, and the handlers that check it again. */
export interface FieldCheck {
  readonly state: FieldState;
  readonly onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLInputElement>) => void;
}

/** The parts of the form that take focus or hand it on, which the form renders: title, summary, result, attached list. */
export interface EnquiryFormParts {
  readonly titleRef: RefObject<HTMLHeadingElement | null>;
  readonly summaryRef: RefObject<HTMLDivElement | null>;
  readonly resultRef: RefObject<HTMLDivElement | null>;
  readonly contextRef: RefObject<HTMLUListElement | null>;
}

export interface EnquiryFormController {
  readonly state: EnquiryFormState;
  submit(event: FormEvent<HTMLFormElement>): void;
  chooseType(type: EnquiryType): void;
  chooseShowroom(showroom: string): void;
  /** Removes the attached item at that position; focus goes to the item that takes its place, the one before, or on. */
  remove(id: string, index: number): void;
  check(field: RequiredField): FieldCheck;
  /** Follows an error summary link: focus moves to its field, and the page's address stays as it is. */
  follow(event: MouseEvent<HTMLAnchorElement>, field: RequiredField): void;
}

/** The id of a part of the form, from the form's own id, as the template builds it (its uid, "-", the part's name). */
export function partId(formId: string, part: string): string {
  return `${formId}-${part}`;
}

type MessageOf = (field: RequiredField, problem: Problem) => string;

/** The message that says how to fix a field's problem, in the page's language. */
function useProblemMessages(): MessageOf {
  const t = useTranslations("tpl.enquiryForm");
  const locale = useLocale();
  return (field, problem) => {
    if (field === "consent" || problem === "consent") return t("errorConsent");
    if (problem === "email") return t("errorEmail");
    // The field's label in lower case, as bindForms reads it from the label: «Συμπληρώστε: ονοματεπώνυμο.»
    return t("errorRequired", { field: t(field).toLocaleLowerCase(locale) });
  };
}

function messagesFor(values: RequiredValues, messageOf: MessageOf): FieldMessages {
  const message = (field: RequiredField): string | null => {
    const problem = problemOf(field, values[field]);
    return problem === null ? null : messageOf(field, problem);
  };
  return { name: message("name"), email: message("email"), consent: message("consent") };
}

function fieldCheck(field: RequiredField, state: FieldState, dispatch: Dispatch<EnquiryFormAction>, messageOf: MessageOf): FieldCheck {
  return {
    state,
    // An error clears as soon as the field is fixed, while the visitor types (bindForms: input and change).
    onChange: (event) => {
      if (state.invalid && problemOf(field, valueOf(event.currentTarget)) === null) dispatch({ kind: "check", field, message: null });
    },
    // Leaving a field that shows an error checks it again, so that its message says what is wrong now (focusout).
    onBlur: (event) => {
      if (!state.invalid) return;
      const problem = problemOf(field, valueOf(event.currentTarget));
      dispatch({ kind: "check", field, message: problem === null ? null : messageOf(field, problem) });
    },
  };
}

/** The demonstration's wait: while the form is busy, onFinish runs once DEMO_SEND_DELAY_MS have passed. */
function useDemoWait(busy: boolean, onFinish: () => void): void {
  const finish = useEffectEvent(onFinish);
  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => finish(), DEMO_SEND_DELAY_MS);
    return () => clearTimeout(timer);
  }, [busy]);
}

export function useEnquiryForm(init: EnquiryFormInit, formId: string, parts: EnquiryFormParts): EnquiryFormController {
  const { titleRef, summaryRef, resultRef, contextRef } = parts;
  const [state, dispatch] = useReducer(reduceEnquiryForm, init, initialEnquiryFormState);
  const focusLater = useFocusAfterRender();
  const messageOf = useProblemMessages();

  useDemoWait(state.busy, () => {
    dispatch({ kind: "submit-finished" });
    focusLater(() => resultRef.current);
  });
  useEnquiryPrefill((request) => {
    dispatch({ kind: "prefill", prefill: request, showrooms: init.showrooms });
    if (request.focus === true) focusLater(() => titleRef.current);
  });

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // A submit while the demonstration waits is ignored, as the system's disabled button ignores it.
    if (state.busy) return;
    const messages = messagesFor(readRequired(event.currentTarget), messageOf);
    if (REQUIRED_FIELDS.some((field) => messages[field] !== null)) {
      dispatch({ kind: "submit-failed", messages });
      focusLater(() => summaryRef.current);
      return;
    }
    dispatch({ kind: "submit-started" });
  };

  return {
    state,
    submit,
    chooseType: (type) => dispatch({ kind: "type", type }),
    chooseShowroom: (showroom) => dispatch({ kind: "showroom", showroom }),
    remove: (id, index) => {
      dispatch({ kind: "remove", id });
      // With nothing left attached, focus moves on to the next control, the showroom.
      focusLater(() => buttonAt(contextRef.current, index) ?? document.getElementById(partId(formId, "room")));
    },
    check: (field) => fieldCheck(field, state.fields[field], dispatch, messageOf),
    follow: (event, field) => {
      event.preventDefault();
      event.currentTarget.ownerDocument.getElementById(partId(formId, field))?.focus();
    },
  };
}
