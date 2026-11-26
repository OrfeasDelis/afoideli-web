// The enquiry form's state and how each action changes it: pure functions that return a new state, after what the
// original bundle.js does to the form's markup. Its setErr marks a field invalid or not, shows or hides its message,
// and rewrites its aria-describedby; a fixed field keeps its last message inside the hidden error. A failed submit
// fills the error summary, which keeps its links once hidden again; a valid one hides the summary and the last result
// and waits; when the wait ends, the result says what the form held then. Removing the last attached product leaves
// the short hint. An enquiry action's prefill chooses the type, attaches what is new and chooses an offered showroom.
// The site's form, which sends, uses the same state with every field it checks, a request type that may be none yet
// (the compact band opens on a choice) and attached items that say what they are (lib/mail/rules.ts). On Contact it
// attaches the saved list: the list's items follow the list, except those the visitor removed from the request, and
// only as many as one request takes.
import { ATTACHMENT_LIMITS, ENQUIRY_FIELDS, type EnquiryField } from "@/lib/mail/rules";
import { isEnquiryType, type EnquiryContextItem, type EnquiryPrefill, type EnquiryShowroom, type EnquiryType } from "./types";
import { REQUIRED_FIELDS } from "./validation";

/** The showroom select's last option, «Όποιο εξυπηρετεί» / "Either". */
export const ANY_SHOWROOM = "any";

/** A checked field's state. */
export interface FieldState {
  /** The last message shown; it stays inside the hidden error once the field is fixed, as the original leaves it. */
  readonly message: string;
  readonly invalid: boolean;
  /** Whether the field has been checked once: its aria-describedby is then rewritten from its error (setErr). */
  readonly checked: boolean;
}

/** A link of the error summary: the field and the message that says how to fix it. */
export interface SummaryLink {
  readonly field: EnquiryField;
  readonly message: string;
}

/** What the demonstration would have sent: the request type and the attached products' words. */
export interface SentRequest {
  readonly type: EnquiryType;
  readonly context: readonly string[];
}

export type FieldStates = Readonly<Partial<Record<EnquiryField, FieldState>>>;

export interface EnquiryFormState {
  /** The chosen request type; none until the visitor chooses one in the compact band. */
  readonly type: EnquiryType | null;
  readonly context: readonly EnquiryContextItem[];
  /** True once the visitor has removed the last attached product: the hint is then the short one. */
  readonly emptied: boolean;
  /** Saved-list items the visitor removed from this request, or sent: the list does not attach them again. */
  readonly detached: readonly string[];
  /** Saved-list items left out because the request holds as many items as one request takes. */
  readonly leftOut: number;
  /** The chosen showroom's id, or ANY_SHOWROOM. */
  readonly showroom: string;
  /** Each checked field: the demonstration checks the name, the email address and the box; the site's form, all. */
  readonly fields: FieldStates;
  readonly summary: readonly SummaryLink[];
  readonly summaryShown: boolean;
  /** The form is waiting before it shows its result (the demonstration) or before it sends (the site's form). */
  readonly busy: boolean;
  readonly sent: SentRequest | null;
  readonly sentShown: boolean;
}

/** Each checked field's message after a check: null when it is fine. */
export type FieldMessages = Readonly<Partial<Record<EnquiryField, string | null>>>;

export type EnquiryFormAction =
  | { readonly kind: "type"; readonly type: EnquiryType }
  /** Chooses the type only when none is chosen yet: the compact band opening at its page's link. */
  | { readonly kind: "open"; readonly type: EnquiryType }
  | { readonly kind: "showroom"; readonly showroom: string }
  | { readonly kind: "remove"; readonly id: string }
  | { readonly kind: "prefill"; readonly prefill: EnquiryPrefill; readonly showrooms: readonly EnquiryShowroom[] }
  | { readonly kind: "check"; readonly field: EnquiryField; readonly message: string | null }
  | { readonly kind: "submit-failed"; readonly messages: FieldMessages }
  | { readonly kind: "submit-started" }
  | { readonly kind: "submit-finished" }
  | { readonly kind: "send-finished" }
  | { readonly kind: "saved"; readonly items: readonly EnquiryContextItem[] }
  | { readonly kind: "reset"; readonly init: EnquiryFormInit };

/** The props that give the form its first state. */
export interface EnquiryFormInit {
  /** The request type chosen first; null for none (the compact band), information when not given. */
  readonly type?: EnquiryType | null;
  readonly context?: readonly EnquiryContextItem[];
  readonly showroom?: string;
  readonly showrooms: readonly EnquiryShowroom[];
  /** The fields the form checks; the demonstration's three when not given. */
  readonly checked?: readonly EnquiryField[];
}

const UNCHECKED: FieldState = Object.freeze({ message: "", invalid: false, checked: false });

/** A field's state, unchecked when the form has not checked it. */
export function fieldState(state: Pick<EnquiryFormState, "fields">, field: EnquiryField): FieldState {
  return state.fields[field] ?? UNCHECKED;
}

/** The list with each item whose id it does not hold yet added at the end, in order. */
function withItems(items: readonly EnquiryContextItem[], more: readonly EnquiryContextItem[]): readonly EnquiryContextItem[] {
  return more.reduce<readonly EnquiryContextItem[]>(
    (list, item) => (list.some((entry) => entry.id === item.id) ? list : [...list, item]),
    items,
  );
}

/** The showroom's id when the form offers it; undefined for none or an unknown one, which is ignored. */
function offered(showroom: string | undefined, showrooms: readonly EnquiryShowroom[]): string | undefined {
  return showrooms.some((room) => room.id === showroom) ? showroom : undefined;
}

function unchecked(fields: readonly EnquiryField[]): FieldStates {
  return Object.fromEntries(fields.map((field) => [field, UNCHECKED]));
}

export function initialEnquiryFormState({ type = "info", context = [], showroom, showrooms, checked = REQUIRED_FIELDS }: EnquiryFormInit): EnquiryFormState {
  return {
    type,
    context: withItems([], context),
    emptied: false,
    detached: [],
    leftOut: 0,
    showroom: offered(showroom, showrooms) ?? ANY_SHOWROOM,
    fields: unchecked(checked),
    summary: [],
    summaryShown: false,
    busy: false,
    sent: null,
    sentShown: false,
  };
}

/** The original bundle.js's setErr: invalid with the message shown, or fine with the last message kept hidden. */
function checkedField(field: FieldState | undefined, message: string | null): FieldState {
  return message === null ? { ...(field ?? UNCHECKED), invalid: false, checked: true } : { message, invalid: true, checked: true };
}

/** Every field the form checks, with its message; a field not named in `messages` is fine. */
function allChecked(fields: FieldStates, messages: FieldMessages): FieldStates {
  return Object.fromEntries(Object.entries(fields).map(([field, state]) => [field, checkedField(state, messages[field as EnquiryField] ?? null)]));
}

function prefilled(state: EnquiryFormState, { prefill, showrooms }: Extract<EnquiryFormAction, { kind: "prefill" }>): EnquiryFormState {
  const more = (prefill.context ?? []).filter((item) => !state.detached.includes(item.id) || prefill.focus === true);
  return {
    ...state,
    type: prefill.type !== undefined && isEnquiryType(prefill.type) ? prefill.type : state.type,
    context: withItems(state.context, more),
    showroom: offered(prefill.showroom, showrooms) ?? state.showroom,
  };
}

/**
 * The saved list's items in the request: the list as it is now, each chip once (saved-items.ts), but those removed or
 * sent, up to the request's limit.
 */
function withSaved(state: EnquiryFormState, items: readonly EnquiryContextItem[]): EnquiryFormState {
  const others = state.context.filter((item) => item.kind !== "saved");
  const wanted = withItems([], items.filter((item) => !state.detached.includes(item.id)));
  const room = Math.max(0, ATTACHMENT_LIMITS.items - others.length);
  return { ...state, context: withItems(others, wanted.slice(0, room)), leftOut: Math.max(0, wanted.length - room) };
}

function removed(state: EnquiryFormState, id: string): EnquiryFormState {
  const context = state.context.filter((item) => item.id !== id);
  const item = state.context.find((entry) => entry.id === id);
  const detached = item?.kind === "saved" && !state.detached.includes(id) ? [...state.detached, id] : state.detached;
  return { ...state, context, detached, emptied: state.emptied || (context.length === 0 && state.context.length > 0) };
}

export function reduceEnquiryForm(state: EnquiryFormState, action: EnquiryFormAction): EnquiryFormState {
  switch (action.kind) {
    case "type":
      return { ...state, type: action.type };
    case "open":
      return state.type === null ? { ...state, type: action.type } : state;
    case "showroom":
      return { ...state, showroom: action.showroom };
    case "remove":
      return removed(state, action.id);
    case "prefill":
      return prefilled(state, action);
    case "check":
      return { ...state, fields: { ...state.fields, [action.field]: checkedField(state.fields[action.field], action.message) } };
    case "submit-failed":
      return {
        ...state,
        fields: allChecked(state.fields, action.messages),
        summary: ENQUIRY_FIELDS.flatMap((field) => {
          const message = action.messages[field];
          return message === null || message === undefined ? [] : [{ field, message }];
        }),
        summaryShown: true,
        sentShown: false,
      };
    case "submit-started":
      return { ...state, fields: allChecked(state.fields, {}), summaryShown: false, sentShown: false, busy: true };
    case "submit-finished":
      return { ...state, busy: false, sent: { type: state.type ?? "info", context: state.context.map((item) => item.label) }, sentShown: true };
    case "send-finished":
      return { ...state, busy: false };
    case "saved":
      return withSaved(state, action.items);
    case "reset": {
      // After a request was sent: the form starts again as the page gave it; the saved items it sent stay in the list
      // but are not attached again.
      const fresh = initialEnquiryFormState({ ...action.init, checked: Object.keys(state.fields) as EnquiryField[] });
      const sent = state.context.filter((item) => item.kind === "saved").map((item) => item.id);
      return { ...fresh, detached: [...state.detached, ...sent.filter((id) => !state.detached.includes(id))] };
    }
  }
}

/**
 * A field's aria-describedby, as the original leaves it: first the ids the template writes (the email's hint; the
 * consent box names its error from the start); once the field has been checked, those ids without its error, then its
 * error while it is invalid. So a ticked consent box ends with no description, as setErr leaves it.
 */
export function describedBy(base: readonly string[], errorId: string, field: FieldState | undefined): string | undefined {
  const ids = field?.checked ? [...base.filter((id) => id !== errorId), ...(field.invalid ? [errorId] : [])] : base;
  return ids.length > 0 ? ids.join(" ") : undefined;
}
