"use client";
// The site's enquiry form's behaviour (step 8, D-04): the system's form's behaviour (useEnquiryForm.ts), sending for real.
//   - A submit is checked in the browser with the rules the server applies again (live-checks.ts); a failed check shows
//     the error summary, which takes focus, as the system's does.
//   - A valid one waits out what is left of the form's minimum time (lib/mail/rules.ts, MIN_FILL_MS), so that a quick
//     visitor never meets that check, then calls the Server Action with the form's data, which holds the page's address
//     as the server wrote it in the markup (page-path.ts). The submit button is busy meanwhile.
//   - The action's answer is shown as a notice that takes focus; an answer that names fields marks them and fills the
//     summary; a sent request empties the form, which starts again as the page gave it. A call that fails on the way
//     (the visitor's connection, a server error) reads as not sent; a call the server does not recognise, from a page
//     opened before the site was updated, has a notice of its own (form-result.ts; round 17, wave 9).
//   - Without scripts the form posts to the same Server Action (React's useActionState, through #enquiry so that the page
//     that answers opens at the form), and the page rendered with the answer starts from it (startingState).
// An enquiry action's prefill attaches what it carries as a choice made on the page and moves focus to the title. On
// Contact the form attaches the saved list (R-27) once the list is read from storage, and follows it while the page is
// open; an item the visitor removes from the request stays in the list, and a request sent leaves the list as it is.
// The compact band (A-06) starts with no request type chosen, and its fields show once one is (styles/floor-bath/
// enquiry.css, from the checked radio, so that it works without scripts too). Choosing a type moves no focus (WCAG 3.2.2:
// arrow keys move through the types, and a change of focus on each would be a change of context). Following one of the
// page's own enquiry links (#enquiry: the head's «Ζητήστε πληροφορίες», a document's «Αίτημα») chooses the page's type,
// so the band lands open, and moves focus to the chosen type; a page opened at #enquiry opens the band too.
import {
  useActionState,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { buttonAt, useFocusAfterRender, useSavedList } from "@/components/ui/behaviour";
import { IDLE, type EnquiryResult } from "@/lib/mail/result";
import { MIN_FILL_MS, type EnquiryField } from "@/lib/mail/rules";
import type { CheckedControl, FieldCheck } from "./field-check";
import {
  fieldState,
  initialEnquiryFormState,
  reduceEnquiryForm,
  type EnquiryFormAction,
  type EnquiryFormInit,
  type EnquiryFormState,
  type FieldState,
} from "./form-state";
import { unanswered, type FormResult } from "./form-result";
import { controlPart, controlProblem, liveProblems, problemMessages, useProblemWords, type ProblemWords } from "./live-checks";
import { useEnquiryPrefill } from "./prefill";
import { savedContextItem } from "./saved-items";
import type { EnquiryContextItem, EnquiryLive, EnquiryType } from "./types";
import { partId } from "./useEnquiryForm";

/** Every field the site's form checks, so that a server's answer can mark any of them. */
export const LIVE_CHECKED: readonly EnquiryField[] = ["type", "showroom", "role", "name", "email", "phone", "area", "message", "consent"];

/** The answer page without scripts opens at: the page's own form (SITE_PLAN.md 1.3, Enquiry links). */
export const LIVE_PERMALINK = "#enquiry";

export interface LiveParts {
  readonly formRef: RefObject<HTMLFormElement | null>;
  readonly titleRef: RefObject<HTMLHeadingElement | null>;
  readonly summaryRef: RefObject<HTMLDivElement | null>;
  readonly noticeRef: RefObject<HTMLDivElement | null>;
  readonly contextRef: RefObject<HTMLUListElement | null>;
}

export interface LiveController {
  readonly state: EnquiryFormState;
  /** The last answer, or idle; or what the browser could tell of a call that never reached one (form-result.ts). */
  readonly result: FormResult;
  /** The token the next submit sends. */
  readonly token: string;
  /** The form's action, for a submit made before the page's scripts run. */
  readonly formAction: (data: FormData) => void;
  /** Whether the answer's notice shows: not while a new request is on its way, nor for an answer that names fields. */
  readonly noticeShown: boolean;
  submit(event: FormEvent<HTMLFormElement>): void;
  chooseType(type: EnquiryType): void;
  chooseShowroom(showroom: string): void;
  remove(id: string, index: number): void;
  check(field: EnquiryField): FieldCheck;
  follow(event: MouseEvent<HTMLAnchorElement>, field: EnquiryField): void;
}

/** The items the page attaches are the page's own record, unless they say what they are. */
function asKind(items: readonly EnquiryContextItem[] | undefined, kind: NonNullable<EnquiryContextItem["kind"]>): readonly EnquiryContextItem[] | undefined {
  return items?.map((item) => (item.kind === undefined ? { ...item, kind } : item));
}

/** The first state: the page's, or, on a page rendered after a submit made without scripts, the answer's. */
function startingState(init: EnquiryFormInit, result: EnquiryResult, words: ProblemWords, compact: boolean): EnquiryFormState {
  const values = result.values;
  const type = values !== undefined && (["info", "samples", "project", "showroom"] as const).find((one) => one === values.type);
  const first = initialEnquiryFormState({
    ...init,
    context: asKind(init.context, "page"),
    checked: LIVE_CHECKED,
    ...(compact ? { type: null } : {}),
    ...(type ? { type } : {}),
    ...(values?.showroom ? { showroom: values.showroom } : {}),
  });
  return result.outcome === "invalid" ? reduceEnquiryForm(first, { kind: "submit-failed", messages: problemMessages(result.problems ?? [], words) }) : first;
}

function liveFieldCheck(field: EnquiryField, state: FieldState, dispatch: Dispatch<EnquiryFormAction>, words: ProblemWords): FieldCheck {
  const problemOf = (control: CheckedControl) => controlProblem(field, control);
  return {
    state,
    onChange: (event) => {
      if (state.invalid && problemOf(event.currentTarget) === null) dispatch({ kind: "check", field, message: null });
    },
    onBlur: (event) => {
      if (!state.invalid) return;
      const problem = problemOf(event.currentTarget);
      dispatch({ kind: "check", field, message: problem === null ? null : words(field, problem) });
    },
  };
}

export function useLiveEnquiryForm(init: EnquiryFormInit, live: EnquiryLive, formId: string, parts: LiveParts): LiveController {
  const { formRef, titleRef, summaryRef, noticeRef, contextRef } = parts;
  // The action's state is read once, for a page rendered after a submit made without scripts; with scripts the form
  // calls the action itself and keeps the answer below, so that a call that fails on the way reads as not sent.
  const [served, formAction] = useActionState(live.action, IDLE, LIVE_PERMALINK);
  const words = useProblemWords();
  const compact = live.compact === true;
  const [state, dispatch] = useReducer(reduceEnquiryForm, undefined, () => startingState(init, served, words, compact));
  const [result, setResult] = useState<FormResult>(served);
  const [token, setToken] = useState(served.token ?? live.token);
  /** When the token the form holds was received, in the browser's time. */
  const tokenAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = useRef<FormResult>(served);
  const focusLater = useFocusAfterRender();

  useEffect(() => {
    tokenAt.current = Date.now();
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  const onAnswer = useEffectEvent((answer: FormResult) => {
    dispatch({ kind: "send-finished" });
    if (answer.token !== undefined) {
      setToken(answer.token);
      tokenAt.current = Date.now();
    }
    if (answer.outcome === "invalid") {
      dispatch({ kind: "submit-failed", messages: problemMessages(answer.problems ?? [], words) });
      focusLater(() => summaryRef.current);
      return;
    }
    if (answer.outcome === "sent") {
      formRef.current?.reset();
      dispatch({ kind: "reset", init: { ...init, context: asKind(init.context, "page"), ...(compact ? { type: null } : {}) } });
    }
    focusLater(() => noticeRef.current);
  });
  useEffect(() => {
    if (result === shown.current) return;
    shown.current = result;
    onAnswer(result);
  }, [result]);

  const saved = useSavedList();
  useEffect(() => {
    if (live.attachSaved !== true) return;
    dispatch({ kind: "saved", items: saved.items.flatMap((item) => savedContextItem(item) ?? []) });
  }, [live.attachSaved, saved.items]);

  /** The radio of the chosen request type, where focus goes when the compact band opens at a link. */
  const chosenType = (): HTMLInputElement | null => formRef.current?.querySelector<HTMLInputElement>('input[name="type"]:checked') ?? null;

  useEnquiryPrefill((request) => {
    dispatch({ kind: "prefill", prefill: { ...request, context: asKind(request.context, "choice") }, showrooms: init.showrooms });
    if (request.focus === true) focusLater(() => (compact ? chosenType() : titleRef.current));
  });

  const pageType = init.type ?? "info";
  const openAtLink = useEffectEvent((event: globalThis.MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || link.hash !== LIVE_PERMALINK || link.pathname !== window.location.pathname) return;
    dispatch({ kind: "open", type: pageType });
    focusLater(chosenType);
  });
  useEffect(() => {
    if (!compact) return undefined;
    if (window.location.hash === LIVE_PERMALINK) dispatch({ kind: "open", type: pageType });
    const onClick = (event: globalThis.MouseEvent): void => openAtLink(event);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [compact, pageType]);

  const send = (data: FormData): void => {
    timer.current = null;
    live.action(IDLE, data).then(setResult, (error: unknown) => setResult(unanswered(error)));
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // A submit while the request is on its way is ignored, as the busy button ignores it.
    if (state.busy) return;
    const form = event.currentTarget;
    const problems = liveProblems(form);
    if (problems.length > 0) {
      dispatch({ kind: "submit-failed", messages: problemMessages(problems, words) });
      focusLater(() => summaryRef.current);
      return;
    }
    dispatch({ kind: "submit-started" });
    const data = new FormData(form);
    const wait = Math.max(0, (tokenAt.current ?? Date.now()) + MIN_FILL_MS - Date.now());
    timer.current = setTimeout(() => send(data), wait);
  };

  return {
    state,
    result,
    token,
    formAction,
    noticeShown: !state.busy && result.outcome !== "idle" && result.outcome !== "invalid",
    submit,
    chooseType: (type) => dispatch({ kind: "type", type }),
    chooseShowroom: (showroom) => dispatch({ kind: "showroom", showroom }),
    remove: (id, index) => {
      dispatch({ kind: "remove", id });
      focusLater(() => buttonAt(contextRef.current, index) ?? document.getElementById(partId(formId, "room")));
    },
    check: (field) => liveFieldCheck(field, fieldState(state, field), dispatch, words),
    follow: (event, field) => {
      event.preventDefault();
      event.currentTarget.ownerDocument.getElementById(partId(formId, controlPart(field)))?.focus();
    },
  };
}
