// tpl.enquiryForm's arguments as EnquiryForm's props (step 1.9), and the system's form after a visitor's actions. The
// template takes its options: the language, the request type, the attached products as labels (context), the chosen
// showroom, a title and a first message. The port takes them as view data: each attached product with the id that keeps
// it once (here its label, which is unique in every fixture), the showrooms to choose from in the page's language (the
// demo's two, as the template reads them), and the consent line, which is content: the client has supplied no wording
// (SITE_PLAN.md 3.6 item 3), so the tests pass the system's own, read from the register, with its privacy link to "#".
//
// systemEnquiry runs the system's form with its own behaviour (bundle.js: bindForms, and the enquiry actions of
// bindGlobal) in a page of its own (mountSystemPage), applies the steps a test applies to the port, waits as the test
// says, and returns the form and the element that has focus, before the page is closed with its timers.
import * as z from "zod";
import type { ConsentPart, EnquiryFormProps } from "@/components/ds/EnquiryForm";
import {
  demo,
  localize,
  mountSystemPage,
  registeredText,
  systemWord,
  type BundleWindow,
  type Lang,
  type SystemPrepare,
} from "../component-parity.ts";
import { Lang as LangOption } from "./schemas.ts";

const EnquiryFormOptions = z.strictObject({
  lang: LangOption,
  type: z.enum(["info", "samples", "project", "showroom"]).optional(),
  context: z.array(z.string()).optional(),
  showroom: z.string().optional(),
  title: z.string().optional(),
  message: z.string().optional(),
});

const EnquiryFormArgs = z.tuple([EnquiryFormOptions]);

/** The register's key of the consent line, which awaits the client's wording. */
const CONSENT_KEY = "template:enquiryForm:consent";
/** How the register marks the privacy link inside the consent line. */
const PRIVACY_LINK = "<link>{privacy}</link>";

/** The system's consent line as the port takes it: the words around the privacy link, which leads to "#". */
export function systemConsent(lang: Lang): readonly [ConsentPart, ...ConsentPart[]] {
  const pieces = registeredText(CONSENT_KEY, lang).split(PRIVACY_LINK);
  if (pieces.length !== 2) throw new Error(`${CONSENT_KEY} holds ${pieces.length - 1} privacy links in ${lang}, not one`);
  const [before, after] = pieces;
  return [before, { href: "#", label: systemWord(lang, "privacy") }, after];
}

/** EnquiryForm's props for one call of tpl.enquiryForm(options). */
export function enquiryFormProps(args: readonly unknown[]): EnquiryFormProps {
  const [{ lang, type, context, showroom, title, message }] = EnquiryFormArgs.parse(args);
  return {
    title,
    type,
    context: context?.map((label) => ({ id: label, label })),
    showroom,
    showrooms: demo.showrooms.map((room) => ({ id: room.id, name: localize(room.name, lang) })),
    message,
    consent: systemConsent(lang),
  };
}

/** An enquiry action as the system's templates write it: its request type, the product it attaches, its showroom. */
export interface SystemEnquiryAction {
  readonly type: string;
  readonly context?: string;
  readonly showroom?: string;
}

/** One thing a visitor does to the system's form, in the order a test does it to the port. */
export type SystemStep =
  /** Types a value into the field of that name: its value, then an input event. */
  | { readonly fill: string; readonly value: string }
  /** Clicks the consent box. */
  | { readonly tick: true }
  /** Leaves the field of that name (focusout). */
  | { readonly leave: string }
  /** Clicks the request type of that value. */
  | { readonly choose: string }
  /** Clicks the remove button of the attached product at that position. */
  | { readonly removeChip: number }
  /** Clicks an enquiry action (a [data-ad-enquire] button) elsewhere on the page. */
  | { readonly enquire: SystemEnquiryAction }
  /** Submits the form, as the submit button does. */
  | { readonly submit: true };

/** The system's form after the steps, and the element that has focus then ("" for none). */
export interface SystemEnquiry {
  readonly form: string;
  readonly focused: string;
}

function windowOf(element: Element): BundleWindow {
  const window = element.ownerDocument.defaultView;
  if (!window) throw new Error("The system's markup is in no window");
  return window;
}

function field(form: HTMLFormElement, name: string): HTMLInputElement | HTMLTextAreaElement {
  const { HTMLInputElement, HTMLTextAreaElement } = windowOf(form);
  const element = form.querySelector(`[name="${name}"]`);
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element;
  throw new Error(`The system's form has no field named ${name}`);
}

function click(root: Element, selector: string): void {
  const element = root.querySelector(selector);
  if (!(element instanceof windowOf(root).HTMLElement)) throw new Error(`Nothing to click at ${selector}`);
  element.click();
}

/** Clicks an enquiry action placed beside the form, as a product page's buttons sit outside it. */
function enquire(host: HTMLElement, action: SystemEnquiryAction): void {
  const button = host.ownerDocument.createElement("button");
  button.type = "button";
  button.setAttribute("data-ad-enquire", action.type);
  if (action.context !== undefined) button.setAttribute("data-context", action.context);
  if (action.showroom !== undefined) button.setAttribute("data-showroom", action.showroom);
  host.append(button);
  button.click();
}

function apply(form: HTMLFormElement, host: HTMLElement, step: SystemStep): void {
  const window = windowOf(form);
  if ("fill" in step) {
    const element = field(form, step.fill);
    element.value = step.value;
    element.dispatchEvent(new window.Event("input", { bubbles: true }));
  } else if ("tick" in step) click(form, 'input[name="consent"]');
  else if ("leave" in step) field(form, step.leave).dispatchEvent(new window.FocusEvent("focusout", { bubbles: true }));
  else if ("choose" in step) click(form, `input[name="type"][value="${step.choose}"]`);
  else if ("removeChip" in step) click(form, `[data-ad-context] li:nth-child(${step.removeChip + 1}) button`);
  else if ("enquire" in step) enquire(host, step.enquire);
  else form.requestSubmit();
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The bundle's enquiry action scrolls the form into view, which jsdom does not implement: here it does nothing. */
const withoutScrolling: SystemPrepare = (_api, window) => {
  window.Element.prototype.scrollIntoView = () => undefined;
};

/**
 * tpl.enquiryForm(options) mounted with the system's behaviour, after the steps and then `waitMs` of real time (the
 * demonstration waits 700 ms before it says what would have been sent). An enquiry action reads the page's language
 * from the nearest data-lang, which the page sets.
 */
export async function systemEnquiry(args: readonly unknown[], steps: readonly SystemStep[], waitMs = 0): Promise<SystemEnquiry> {
  const [options] = EnquiryFormArgs.parse(args);
  const page = mountSystemPage(options.lang, (render) => render("enquiryForm", options), withoutScrolling);
  try {
    const form = page.find("form");
    if (!(form instanceof page.window.HTMLFormElement)) throw new Error("tpl.enquiryForm rendered no form");
    for (const step of steps) apply(form, page.root, step);
    if (waitMs > 0) await sleep(waitMs);
    const { activeElement, body } = page.window.document;
    return { form: form.outerHTML, focused: activeElement && activeElement !== body ? activeElement.outerHTML : "" };
  } finally {
    page.close();
  }
}
