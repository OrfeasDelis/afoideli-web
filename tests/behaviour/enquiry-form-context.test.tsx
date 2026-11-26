// @vitest-environment jsdom
// What the enquiry form (components/ui/EnquiryForm) is about, as the original design package's EnquiryForm README
// (Anatomy and Context) and its accessibility document's keyboard table describe it. The attached products are chips
// the visitor removes, which leave the original's short hint; an enquiry action's prefill chooses the request type,
// attaches the product once and the showroom, and moves focus to the form's title, as bundle.js's [data-ad-enquire]
// click does; a prefill reaches only a form that is on the page. After each action the form has the original's markup
// after the same action (tests/parity/props/enquiry-form.ts, systemEnquiry). The site's difference is named where it
// is made: removing an attached product keeps focus in the form, where the original's chip leaves the page with focus
// on it. From the keyboard, Tab enters the request types at the chosen one and arrow keys choose. No colour or font
// literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { EnquiryForm, isEnquiryType, prefillEnquiry } from "@/components/ui/EnquiryForm";
import { expectComponentParity, fixtureArgs, LANGS, MESSAGES, templateWording } from "../parity/component-parity.ts";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { systemEnquiry, type SystemStep } from "../parity/props/enquiry-form.ts";
import {
  applyToPort,
  ATTACHED,
  attached,
  focused,
  named,
  NOTHING_ATTACHED,
  part,
  portStep,
  renderPage,
  theForm,
  unmountPages,
} from "../components/enquiry-form/enquiry-form-page.tsx";

afterEach(() => {
  cleanup();
  unmountPages();
});

describe.each(LANGS)("attached products in %s", (lang) => {
  const form = MESSAGES[lang].tpl.enquiryForm;

  it("are removed by their buttons, leaving the original design package's short hint, and focus stays in the form", async () => {
    const args = fixtureArgs("enquiryForm", lang, ATTACHED);
    const steps: readonly SystemStep[] = [{ removeChip: 0 }, { removeChip: 0 }];
    const system = await systemEnquiry(args, steps);
    const user = userEvent.setup();
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />, lang);

    await portStep(user, steps[0]);
    const [rest] = within(attached()).getAllByRole("button");
    expect(rest).toHaveAccessibleName(form.removeItem.replace("{item}", "Dave Cabinet Highline"));
    // The original's chip leaves the page with focus on it; the React form moves focus to the product left, then on.
    expect(rest).toHaveFocus();
    await portStep(user, steps[1]);
    expect(screen.getByRole("combobox", { name: form.showroom })).toHaveFocus();
    expect(attached()).toHaveTextContent(form.noContextShort);
    expectComponentParity(system.form, theForm().outerHTML, templateWording(lang));
  });
});

describe.each(LANGS)("an enquiry action's prefill in %s", (lang) => {
  it("chooses the request type, attaches the product once and the showroom, and moves focus to the title", async () => {
    const args = fixtureArgs("enquiryForm", lang, NOTHING_ATTACHED);
    const action: SystemStep = { enquire: { type: "samples", context: "Pierre Vive Loire Noble", showroom: "kolonaki" } };
    const system = await systemEnquiry(args, [action, action]);
    await renderPage(<EnquiryForm {...enquiryFormProps(args)} />, lang);

    await applyToPort(userEvent.setup(), [action, action]);
    expect(part<HTMLInputElement>('input[value="samples"]')).toBeChecked();
    expect(named("showroom")).toHaveValue("kolonaki");
    expect(within(attached()).getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    expectComponentParity(system.form, theForm().outerHTML, templateWording(lang));
    expectComponentParity(system.focused, focused(), templateWording(lang));
  });
});

describe("the prefill", () => {
  it("ignores a showroom the form does not offer, and leaves focus where it is unless asked to move it", async () => {
    await renderPage(<EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "el", ATTACHED))} />);
    act(() => prefillEnquiry({ showroom: "[test] no-such-showroom", context: [{ id: "kore", label: "Kore" }] }));
    expect(named("showroom")).toHaveValue("kolonaki");
    expect(within(attached()).getAllByRole("button")).toHaveLength(3);
    expect(document.body).toHaveFocus();
  });

  it("reaches only a form on the page: one sent before the form is there is not kept for it", async () => {
    prefillEnquiry({ type: "project", context: [{ id: "kore", label: "Kore" }] });
    await renderPage(<EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "el", NOTHING_ATTACHED))} />);
    expect(part<HTMLInputElement>('input[value="info"]')).toBeChecked();
    expect(attached()).toHaveTextContent(MESSAGES.el.tpl.enquiryForm.noContext);
  });

  it("accepts only the four request types", () => {
    expect(["info", "samples", "project", "showroom"].every(isEnquiryType)).toBe(true);
    expect(["list", "document", "", "Info"].some(isEnquiryType)).toBe(false);
  });
});

describe("the form from the keyboard", () => {
  it("is entered at the chosen request type, whose arrow keys choose, then reaches each attached product", async () => {
    const user = userEvent.setup();
    await renderPage(
      <>
        <a href="#before">[Test copy] before</a>
        <EnquiryForm {...enquiryFormProps(fixtureArgs("enquiryForm", "el", ATTACHED))} />
      </>,
    );
    await user.tab();
    await user.tab();
    expect(part('input[value="samples"]')).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(part('input[value="project"]')).toHaveFocus();
    expect(part<HTMLInputElement>('input[value="project"]')).toBeChecked();

    await user.tab();
    const [first, second] = within(attached()).getAllByRole("button");
    expect(first).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(second).toHaveFocus();
    expect(within(attached()).getAllByRole("button")).toHaveLength(1);
  });
});
