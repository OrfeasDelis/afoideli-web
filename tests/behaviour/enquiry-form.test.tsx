// @vitest-environment jsdom
// The enquiry form's validation and demonstration (components/ui/EnquiryForm), as the original design package's
// EnquiryForm README (Validation and Demo behaviour) and its accessibility document (the keyboard table and Forms)
// describe them. The form is rendered as a page has it (tests/components/enquiry-form/enquiry-form-page.tsx) and,
// after each of a visitor's actions, has the original's markup after the same actions, run by bundle.js itself
// (tests/parity/props/enquiry-form.ts, systemEnquiry): a failed submit shows the error summary, which takes focus and
// links to each field; each field says how to fix it and carries aria-invalid and aria-describedby; an error clears as
// the visitor types and is checked again when the field is left; a valid submit waits, then says plainly that nothing
// was sent and what would have been, and takes focus. Nothing is sent. The site's difference is named where it is
// made: the submit button waits marked aria-disabled where the original disables it, so that focus stays on it. Only
// hidden, aria-* and the result's tabindex change. Attached products, the prefill and the keyboard are in
// enquiry-form-context.test.tsx. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JSDOM } from "jsdom";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_SEND_DELAY_MS, EnquiryForm } from "@/components/ui/EnquiryForm";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  previewWording,
  renderPreview,
  templateWording,
  withWaitMarkedAria,
} from "../parity/component-parity.ts";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { SITE_FORM_METHOD, systemEnquiry, type SystemStep } from "../parity/props/enquiry-form.ts";
import { TestIntlProvider } from "../parity/render-react.tsx";
import {
  applyToPort,
  ATTACHED,
  demoResult,
  errorSummary,
  focused,
  named,
  NOTHING_ATTACHED,
  portStep,
  renderPage,
  submitButton,
  theForm,
  unmountPages,
  VALID,
} from "../components/enquiry-form/enquiry-form-page.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** Real time the original's demonstration is given past its 700 ms, so that its timer has surely run. */
const SYSTEM_SLACK_MS = 100;

afterEach(() => {
  cleanup();
  unmountPages();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe.each(LANGS)("a failed submit in %s", (lang) => {
  const form = MESSAGES[lang].tpl.enquiryForm;
  const required = (label: string): string => form.errorRequired.replace("{field}", label.toLocaleLowerCase(lang));

  it("shows the error summary, which takes focus and links to each field, as the original design package's form does", async () => {
    const args = fixtureArgs("enquiryForm", lang, NOTHING_ATTACHED);
    const system = await systemEnquiry(args, [{ submit: true }]);
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />, lang);

    await applyToPort(userEvent.setup(), [{ submit: true }]);
    expect(errorSummary()).toBeVisible();
    expect(errorSummary()).toHaveFocus();
    const links = within(errorSummary()).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([required(form.name), required(form.email), form.errorConsent]);
    expect(named("name")).toHaveAttribute("aria-invalid", "true");
    expect(named("email")).toHaveAccessibleDescription(`${form.emailHint} ${required(form.email)}`);
    expectComponentParity(system.form, theForm().outerHTML, templateWording(lang));
    expectComponentParity(system.focused, focused(), templateWording(lang));
  });

  it("clears an error as the visitor types, checks it again when the field is left, as the original design package's form does", async () => {
    const args = fixtureArgs("enquiryForm", lang, ATTACHED);
    const typed: readonly SystemStep[] = [
      { submit: true },
      { fill: "name", value: "Maria Papadopoulou" },
      { fill: "email", value: "maria@" },
      { leave: "email" },
    ];
    const fixed: readonly SystemStep[] = [{ fill: "email", value: "maria@example.com" }, { tick: true }];
    const [afterLeaving, afterFixing] = [await systemEnquiry(args, typed), await systemEnquiry(args, [...typed, ...fixed])];
    const user = userEvent.setup();
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />, lang);

    await applyToPort(user, typed);
    expect(named("name")).not.toHaveAttribute("aria-invalid");
    expect(named("name")).not.toHaveAttribute("aria-describedby");
    expect(named("email")).toHaveAccessibleDescription(`${form.emailHint} ${form.errorEmail}`);
    expectComponentParity(afterLeaving.form, theForm().outerHTML, templateWording(lang));

    await applyToPort(user, fixed);
    expect(named("email")).toHaveAccessibleDescription(form.emailHint);
    expect(named("consent")).not.toHaveAttribute("aria-invalid");
    expectComponentParity(afterFixing.form, theForm().outerHTML, templateWording(lang));
  });
});

describe("leaving a field", () => {
  it("checks it only when it already shows an error, so passing through the form marks nothing", async () => {
    const args = fixtureArgs("enquiryForm", "el", NOTHING_ATTACHED);
    const system = await systemEnquiry(args, [{ leave: "name" }, { leave: "email" }, { leave: "consent" }]);
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />);

    await applyToPort(userEvent.setup(), [{ leave: "name" }, { leave: "email" }, { leave: "consent" }]);
    expect(named("name")).not.toHaveAttribute("aria-invalid");
    expect(named("consent")).toHaveAttribute("aria-describedby", `${named("consent").id}-error`);
    expectComponentParity(system.form, theForm().outerHTML, templateWording("el"));
  });
});

describe("the EnquiryForm preview", () => {
  it("has its error state: an empty name, an email without a domain and no consent", async () => {
    const preview = JSDOM.fragment(renderPreview("EnquiryForm")).querySelector("#err form");
    expect(preview).not.toBeNull();
    preview?.setAttribute("method", SITE_FORM_METHOD);
    await renderPage(<EnquiryForm {...enquiryFormProps([{ lang: "el", type: "info", title: "Αίτημα" }])} />);

    await applyToPort(userEvent.setup(), [{ fill: "email", value: "orfeas@" }, { submit: true }]);
    expectComponentParity(preview?.outerHTML ?? "", theForm().outerHTML, previewWording("el"));
  });
});

describe("the form's method", () => {
  it("is post, so that a submit made before the page's scripts run never writes the visitor's details into the address", async () => {
    await renderPage(<EnquiryForm {...enquiryFormProps([{ lang: "el", type: "info" }])} />);
    expect(theForm()).toHaveAttribute("method", "post");
  });
});

describe("the error summary", () => {
  it("moves focus to a field from its link, and leaves the page's address as it is", async () => {
    const user = userEvent.setup();
    await renderPage(<EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "el", NOTHING_ATTACHED))} />);
    await applyToPort(user, [{ submit: true }]);
    const address = window.location.href;
    const [name, email, consent] = within(errorSummary()).getAllByRole("link");

    await user.click(email);
    expect(named("email")).toHaveFocus();
    await user.click(consent);
    expect(named("consent")).toHaveFocus();
    await user.click(name);
    expect(named("name")).toHaveFocus();
    expect(window.location.href).toBe(address);
  });
});

describe.each(LANGS)("a valid submit in %s", (lang) => {
  const form = MESSAGES[lang].tpl.enquiryForm;

  it("waits, then says that nothing was sent and what would have been, as the original design package's form does, and sends nothing", async () => {
    const args = fixtureArgs("enquiryForm", lang, ATTACHED);
    const labels = (enquiryFormProps(args).context ?? []).map((item) => item.label);
    const wouldSend = form.demoSummaryAbout.replace("{type}", form.typeSamples).replace("{items}", labels.join(", "));
    const waiting = await systemEnquiry(args, VALID);
    const done = await systemEnquiry(args, VALID, DEMO_SEND_DELAY_MS + SYSTEM_SLACK_MS);
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const send = vi.spyOn(XMLHttpRequest.prototype, "send");
    const submits: boolean[] = [];
    const onSubmit = (event: Event): void => {
      submits.push(event.defaultPrevented);
    };
    document.addEventListener("submit", onSubmit);
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />, lang);

    await applyToPort(userEvent.setup(), VALID.slice(0, -1));
    vi.useFakeTimers();
    await applyToPort(userEvent.setup(), VALID.slice(-1));
    expect(submitButton()).toHaveAttribute("aria-busy", "true");
    expect(submitButton()).toHaveAttribute("aria-disabled", "true");
    expect(submitButton()).toHaveTextContent(form.sending);
    expectComponentParity(withWaitMarkedAria(waiting.form), theForm().outerHTML, templateWording(lang));

    act(() => vi.advanceTimersByTime(DEMO_SEND_DELAY_MS));
    expect(demoResult()).toBeVisible();
    expect(demoResult()).toHaveFocus();
    expect([...demoResult().querySelectorAll("p")].map((line) => line.textContent)).toEqual([form.demoResult, wouldSend]);
    expect(submitButton()).not.toHaveAttribute("aria-busy");
    expectComponentParity(done.form, theForm().outerHTML, templateWording(lang));
    expectComponentParity(done.focused, focused(), templateWording(lang));

    document.removeEventListener("submit", onSubmit);
    expect(submits).toEqual([true]);
    expect(fetch).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});

describe("the submit button while the demonstration waits", () => {
  it("ignores a second submit", async () => {
    await renderPage(<EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "el", NOTHING_ATTACHED))} />);
    await applyToPort(userEvent.setup(), VALID.slice(0, -1));
    vi.useFakeTimers();
    fireEvent.click(submitButton());
    const watch = watchAttributes(theForm());

    fireEvent.click(submitButton());
    expect(watch.changed()).toEqual([]);
    act(() => vi.advanceTimersByTime(DEMO_SEND_DELAY_MS));
    expect(demoResult()).toBeVisible();
    expect(submitButton()).not.toHaveAttribute("aria-disabled");
  });
});

describe("what the form's behaviour changes", () => {
  it("is hidden, aria-* and the result's tabindex only", async () => {
    await renderPage(<EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "en", ATTACHED))} />, "en");
    const user = userEvent.setup();
    const watch = watchAttributes(theForm());
    const steps: readonly SystemStep[] = [
      { submit: true },
      { fill: "email", value: "maria@" },
      { leave: "email" },
      { choose: "project" },
      { removeChip: 0 },
      ...VALID.slice(0, -1),
    ];
    for (const step of steps) await portStep(user, step);
    vi.useFakeTimers();
    await portStep(user, { submit: true });
    act(() => vi.advanceTimersByTime(DEMO_SEND_DELAY_MS));
    const changed = watch.changed();
    expect(changed.filter((name) => !isStateAttribute(name))).toEqual([]);
    expect(changed).toEqual(["aria-busy", "aria-describedby", "aria-disabled", "aria-invalid", "hidden", "tabindex"]);
  });
});

describe("a page load", () => {
  it("hydrates the server's form without a mismatch, and the form then works", async () => {
    const props = enquiryFormProps(fixtureArgs("enquiryForm", "el", ATTACHED));
    const page = (
      <TestIntlProvider locale="el">
        <EnquiryForm {...props} />
      </TestIntlProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(recoverable).not.toHaveBeenCalled();

    fireEvent.click(submitButton());
    expect(errorSummary()).toHaveFocus();
    act(() => root?.unmount());
    container.remove();
  });
});
