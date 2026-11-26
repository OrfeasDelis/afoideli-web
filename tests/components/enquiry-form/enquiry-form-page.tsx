// The enquiry form (components/ui/EnquiryForm) on a test page, for its behaviour tests. It is rendered as a page has
// it: the server's markup, then hydration, so the form starts with the attributes the server writes (a checked request
// type, a selected showroom), which a client-only render leaves to properties. Its parts are found by their ad-*
// classes, and each of a visitor's steps is done to it as systemEnquiry (tests/parity/props/enquiry-form.ts) does the
// same step to the original design package's form. In these names "port" is the React form and "system" the original's.
// Callers set `// @vitest-environment jsdom` and call unmountPages after each test.
import { act, fireEvent, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import type { ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { isEnquiryType, prefillEnquiry, type EnquiryType } from "@/components/ui/EnquiryForm";
import type { Lang } from "../../parity/component-parity.ts";
import type { SystemStep } from "../../parity/props/enquiry-form.ts";
import { TestIntlProvider } from "../../parity/render-react.tsx";

/** The tpl.enquiryForm fixtures the tests use (tests/parity/fixtures.ts). */
export const ATTACHED = "samples, two products attached, Kolonaki chosen";
export const NOTHING_ATTACHED = "information, nothing attached, the default title";

/** A valid enquiry, as the original's EnquiryForm preview fills one (design-system/vendor/components/EnquiryForm). */
export const VALID: readonly SystemStep[] = [
  { fill: "name", value: "Maria Papadopoulou" },
  { fill: "email", value: "maria@example.com" },
  { tick: true },
  { submit: true },
];

/** The pages rendered so far, which unmountPages removes. */
const pages: { readonly root: Root; readonly container: HTMLElement }[] = [];

/** Renders the element as a page has it: the server's markup in the page, then hydrated. */
export async function renderPage(element: ReactElement, lang: Lang = "el"): Promise<void> {
  const page = <TestIntlProvider locale={lang}>{element}</TestIntlProvider>;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  await act(async () => {
    pages.push({ root: hydrateRoot(container, page), container });
  });
}

export function unmountPages(): void {
  for (const { root, container } of pages.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
}

export function theForm(): HTMLFormElement {
  const form = document.querySelector("form");
  if (form === null) throw new Error("no form is rendered");
  return form;
}

export function part<T extends Element>(selector: string): T {
  const element = theForm().querySelector<T>(selector);
  if (element === null) throw new Error(`the form has no ${selector}`);
  return element;
}

export const named = (name: string): HTMLInputElement | HTMLTextAreaElement => part(`[name="${name}"]`);
export const submitButton = (): HTMLButtonElement => part('button[type="submit"]');
export const errorSummary = (): HTMLElement => part(".ad-notice--error");
export const demoResult = (): HTMLElement => part(".ad-notice--success");
export const attached = (): HTMLElement => part(".ad-chiprow");

/** The element that has focus, as markup, or "" when none has. */
export function focused(): string {
  const active = document.activeElement;
  return active === null || active === document.body ? "" : active.outerHTML;
}

/** The request type an enquiry action stands for, as the React form's prefillEnquiry takes it. */
function actionType(type: string): EnquiryType | undefined {
  return isEnquiryType(type) ? type : undefined;
}

/**
 * Does to the React form what the step does to the original's form. The submit is a click that moves no focus, as the
 * original's requestSubmit, and that runs no timer of its own, so that a test may hold the demonstration's wait on fake
 * timers.
 */
export async function portStep(user: UserEvent, step: SystemStep): Promise<void> {
  if ("fill" in step) {
    await user.clear(named(step.fill));
    await user.type(named(step.fill), step.value);
  } else if ("tick" in step) await user.click(named("consent"));
  else if ("leave" in step) fireEvent.focusOut(named(step.leave));
  else if ("choose" in step) await user.click(part(`input[name="type"][value="${step.choose}"]`));
  else if ("removeChip" in step) await user.click(within(attached()).getAllByRole("button")[step.removeChip]);
  else if ("enquire" in step) {
    const { type, context, showroom } = step.enquire;
    const items = context === undefined ? undefined : [{ id: context, label: context }];
    act(() => prefillEnquiry({ type: actionType(type), context: items, showroom, focus: true }));
  } else fireEvent.click(submitButton());
}

export async function applyToPort(user: UserEvent, steps: readonly SystemStep[]): Promise<void> {
  for (const step of steps) await portStep(user, step);
}
