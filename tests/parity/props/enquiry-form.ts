// The original design package's side of the enquiry form: its form after a visitor's actions. systemEnquiry runs the
// original's form with its own behaviour (bundle.js: bindForms, and the enquiry actions of bindGlobal) in a page of
// its own (mountSystemPage), applies the steps a test applies to the React form, waits as the test says, and returns
// the form and the element that has focus, before the page is closed with its timers. The props adapter is
// components/ds-preview/demo/props/enquiry-form.ts.
import { EnquiryFormArgs } from "@/components/ds-preview/demo/props/enquiry-form";
import { mountSystemPage, type BundleWindow, type SystemPrepare } from "../component-parity.ts";

/**
 * The site's one change to the original's <form> element: it posts. The original's form names no method, so a submit
 * made before the page's scripts run, or without them, would send the visitor's name, email and phone as a query: into
 * the address bar, the history and the server's access log. Posted, they go in the request body, and the page answers
 * as it would a visit. Every comparison with the original's form adds it to the original's side.
 */
export const SITE_FORM_METHOD = "post";

/** An enquiry action as the original's templates write it: its request type, the product it attaches, its showroom. */
export interface SystemEnquiryAction {
  readonly type: string;
  readonly context?: string;
  readonly showroom?: string;
}

/** One thing a visitor does to the original's form, in the order a test does it to the React form. */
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

/** The original's form after the steps, and the element that has focus then ("" for none). */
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
 * tpl.enquiryForm(options) mounted with the original's behaviour, after the steps and then `waitMs` of real time (the
 * demonstration waits 700 ms before it says what would have been sent). An enquiry action reads the page's language
 * from the nearest data-lang, which the page sets.
 */
export async function systemEnquiry(args: readonly unknown[], steps: readonly SystemStep[], waitMs = 0): Promise<SystemEnquiry> {
  const [options] = EnquiryFormArgs.parse(args);
  const page = mountSystemPage(options.lang, (render) => render("enquiryForm", options), withoutScrolling);
  try {
    const form = page.find("form");
    if (!(form instanceof page.window.HTMLFormElement)) throw new Error("tpl.enquiryForm rendered no form");
    form.setAttribute("method", SITE_FORM_METHOD);
    for (const step of steps) apply(form, page.root, step);
    if (waitMs > 0) await sleep(waitMs);
    const { activeElement, body } = page.window.document;
    return { form: form.outerHTML, focused: activeElement && activeElement !== body ? activeElement.outerHTML : "" };
  } finally {
    page.close();
  }
}
