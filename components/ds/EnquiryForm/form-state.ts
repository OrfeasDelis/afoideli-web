// The enquiry form's state (step 1.9) and how each action changes it: pure functions that return a new state, after
// what bundle.js does to the form's markup. Its setErr marks a field invalid or not, shows or hides its message, and
// rewrites its aria-describedby; a fixed field keeps its last message inside the hidden error. A failed submit fills
// the error summary, which keeps its links once hidden again; a valid one hides the summary and the last result and
// waits; when the wait ends, the result says what the form held then. Removing the last attached product leaves the
// short hint. An enquiry action's prefill chooses the type, attaches what is new and chooses an offered showroom.
import { isEnquiryType, type EnquiryContextItem, type EnquiryPrefill, type EnquiryShowroom, type EnquiryType } from "./types";
import { REQUIRED_FIELDS, type RequiredField } from "./validation";

/** The showroom select's last option, «Όποιο εξυπηρετεί» / "Either". */
export const ANY_SHOWROOM = "any";

/** A required field's check. */
export interface FieldState {
  /** The last message shown; it stays inside the hidden error once the field is fixed, as bundle.js leaves it. */
  readonly message: string;
  readonly invalid: boolean;
  /** Whether the field has been checked once: its aria-describedby is then rewritten from its error (setErr). */
  readonly checked: boolean;
}

/** A link of the error summary: the field and the message that says how to fix it. */
export interface SummaryLink {
  readonly field: RequiredField;
  readonly message: string;
}

/** What the demonstration would have sent: the request type and the attached products' words. */
export interface SentRequest {
  readonly type: EnquiryType;
  readonly context: readonly string[];
}

export interface EnquiryFormState {
  readonly type: EnquiryType;
  readonly context: readonly EnquiryContextItem[];
  /** True once the visitor has removed the last attached product: the hint is then the short one. */
  readonly emptied: boolean;
  /** The chosen showroom's id, or ANY_SHOWROOM. */
  readonly showroom: string;
  readonly fields: Readonly<Record<RequiredField, FieldState>>;
  readonly summary: readonly SummaryLink[];
  readonly summaryShown: boolean;
  /** The demonstration is waiting before it shows its result. */
  readonly busy: boolean;
  readonly sent: SentRequest | null;
  readonly sentShown: boolean;
}

/** Each required field's message after a check: null when it is fine. */
export type FieldMessages = Readonly<Record<RequiredField, string | null>>;

export type EnquiryFormAction =
  | { readonly kind: "type"; readonly type: EnquiryType }
  | { readonly kind: "showroom"; readonly showroom: string }
  | { readonly kind: "remove"; readonly id: string }
  | { readonly kind: "prefill"; readonly prefill: EnquiryPrefill; readonly showrooms: readonly EnquiryShowroom[] }
  | { readonly kind: "check"; readonly field: RequiredField; readonly message: string | null }
  | { readonly kind: "submit-failed"; readonly messages: FieldMessages }
  | { readonly kind: "submit-started" }
  | { readonly kind: "submit-finished" };

/** The props that give the form its first state. */
export interface EnquiryFormInit {
  readonly type?: EnquiryType;
  readonly context?: readonly EnquiryContextItem[];
  readonly showroom?: string;
  readonly showrooms: readonly EnquiryShowroom[];
}

const UNCHECKED: FieldState = Object.freeze({ message: "", invalid: false, checked: false });

/** The list with each item whose id it does not hold yet added at the end, in order. */
function withItems(items: readonly EnquiryContextItem[], more: readonly EnquiryContextItem[]): readonly EnquiryContextItem[] {
  return more.reduce<readonly EnquiryContextItem[]>(
    (list, item) => (list.some((entry) => entry.id === item.id) ? list : [...list, item]),
    items,
  );
}

/** The showroom's id when the form offers it; undefined for none or an unknown one, which is ignored (3.9). */
function offered(showroom: string | undefined, showrooms: readonly EnquiryShowroom[]): string | undefined {
  return showrooms.some((room) => room.id === showroom) ? showroom : undefined;
}

export function initialEnquiryFormState({ type = "info", context = [], showroom, showrooms }: EnquiryFormInit): EnquiryFormState {
  return {
    type,
    context: withItems([], context),
    emptied: false,
    showroom: offered(showroom, showrooms) ?? ANY_SHOWROOM,
    fields: { name: UNCHECKED, email: UNCHECKED, consent: UNCHECKED },
    summary: [],
    summaryShown: false,
    busy: false,
    sent: null,
    sentShown: false,
  };
}

/** bundle.js's setErr: invalid with the message shown, or fine with the last message kept hidden. */
function checked(field: FieldState, message: string | null): FieldState {
  return message === null ? { ...field, invalid: false, checked: true } : { message, invalid: true, checked: true };
}

/** Every required field checked with its message. */
function allChecked(fields: EnquiryFormState["fields"], messages: FieldMessages): EnquiryFormState["fields"] {
  return {
    name: checked(fields.name, messages.name),
    email: checked(fields.email, messages.email),
    consent: checked(fields.consent, messages.consent),
  };
}

const ALL_FINE: FieldMessages = Object.freeze({ name: null, email: null, consent: null });

function prefilled(state: EnquiryFormState, { prefill, showrooms }: Extract<EnquiryFormAction, { kind: "prefill" }>): EnquiryFormState {
  return {
    ...state,
    type: prefill.type !== undefined && isEnquiryType(prefill.type) ? prefill.type : state.type,
    context: withItems(state.context, prefill.context ?? []),
    showroom: offered(prefill.showroom, showrooms) ?? state.showroom,
  };
}

function removed(state: EnquiryFormState, id: string): EnquiryFormState {
  const context = state.context.filter((item) => item.id !== id);
  return { ...state, context, emptied: state.emptied || (context.length === 0 && state.context.length > 0) };
}

export function reduceEnquiryForm(state: EnquiryFormState, action: EnquiryFormAction): EnquiryFormState {
  switch (action.kind) {
    case "type":
      return { ...state, type: action.type };
    case "showroom":
      return { ...state, showroom: action.showroom };
    case "remove":
      return removed(state, action.id);
    case "prefill":
      return prefilled(state, action);
    case "check":
      return { ...state, fields: { ...state.fields, [action.field]: checked(state.fields[action.field], action.message) } };
    case "submit-failed":
      return {
        ...state,
        fields: allChecked(state.fields, action.messages),
        summary: REQUIRED_FIELDS.flatMap((field) => {
          const message = action.messages[field];
          return message === null ? [] : [{ field, message }];
        }),
        summaryShown: true,
        sentShown: false,
      };
    case "submit-started":
      return { ...state, fields: allChecked(state.fields, ALL_FINE), summaryShown: false, sentShown: false, busy: true };
    case "submit-finished":
      return { ...state, busy: false, sent: { type: state.type, context: state.context.map((item) => item.label) }, sentShown: true };
  }
}

/**
 * A field's aria-describedby, as bundle.js leaves it: first the ids the template writes (the email's hint; the consent
 * box names its error from the start); once the field has been checked, those ids without its error, then its error
 * while it is invalid. So a ticked consent box ends with no description, as setErr leaves it.
 */
export function describedBy(base: readonly string[], errorId: string, field: FieldState | undefined): string | undefined {
  const ids = field?.checked ? [...base.filter((id) => id !== errorId), ...(field.invalid ? [errorId] : [])] : base;
  return ids.length > 0 ? ids.join(" ") : undefined;
}
