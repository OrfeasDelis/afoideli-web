// @vitest-environment jsdom
// The enquiry band of a record's page, compact so that it does not take a third of the page before a visitor chooses
// to make a request. It starts with what the request is about, then the four request types, none chosen,
// and every field in one group after them, which styles/components/enquiry-form.css shows once a type is chosen (from
// the checked radio, so without scripts too: tests/e2e/enquiry.spec.ts sees it in the browser). Choosing a type moves
// no focus (WCAG 3.2.2); following the page's own #enquiry link chooses the page's type and moves focus to it; a page
// opened at #enquiry opens the band; an enquiry action's prefill focuses the chosen type; a sent request closes it.
import "@testing-library/jest-dom/vitest";
import { act, fireEvent } from "@testing-library/react";
import Link from "next/link";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { EnquiryForm, prefillEnquiry, type EnquiryLive } from "@/components/ui/EnquiryForm";
import { MIN_FILL_MS } from "@/lib/mail/rules";
import { named, part, renderPage, submitButton, theForm, unmountPages } from "../components/enquiry-form/enquiry-form-page.tsx";

const live: EnquiryLive = { action: async () => ({ outcome: "sent" }), token: "t", sending: true, lang: "el", compact: true };

function band(type: "info" | "samples" = "samples") {
  return (
    <>
      <a href="#enquiry">[Test copy] Ζητήστε δείγματα</a>
      <Link href="/collections/other#enquiry">[Test copy] another page</Link>
      <EnquiryForm {...enquiryFormProps([{ lang: "el", type, context: ["Kore"], title: "[Test copy] Το αίτημά σας" }])} live={live} />
    </>
  );
}

const checkedType = (): string | null => theForm().querySelector<HTMLInputElement>('input[name="type"]:checked')?.value ?? null;

beforeEach(() => {
  window.history.replaceState(null, "", "/collections/kronos-kore");
});

afterEach(() => {
  unmountPages();
  vi.useRealTimers();
});

describe("the compact band", () => {
  it("starts with what it is about, then the types, none chosen, and the fields in one group after them", async () => {
    await renderPage(band());
    const form = theForm();
    expect(form).toHaveClass("site-enquiry--compact");
    expect(checkedType()).toBeNull();
    const order = [...form.children].map((child) => child.className || child.tagName.toLowerCase());
    expect(order.indexOf("ad-field site-enquiry__about")).toBeLessThan(order.indexOf("ad-fieldset"));
    expect(order.indexOf("ad-fieldset")).toBeLessThan(order.indexOf("site-enquiry__fields"));
    expect(part(".site-enquiry__fields")).toContainElement(named("name"));
    expect(part(".site-enquiry__fields")).toContainElement(submitButton());
    // The band's heading stands beside the form; the form's own title stays for assistive technology.
    expect(form.querySelector("h2")).toHaveClass("ad-sr");
  });

  it("opens on the type chosen without moving focus away from the types", async () => {
    await renderPage(band());
    const user = userEvent.setup();
    const info = part<HTMLInputElement>('input[name="type"][value="info"]');
    await user.click(info.closest("label") as HTMLElement);
    expect(checkedType()).toBe("info");
    expect(info).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(checkedType()).toBe("samples");
    expect(part('input[name="type"][value="samples"]')).toHaveFocus();
  });

  it("lands open, with the page's type chosen and focus on it, when the page's own enquiry link is followed", async () => {
    await renderPage(band("samples"));
    await act(async () => {
      fireEvent.click(document.querySelector('a[href="#enquiry"]') as HTMLElement);
    });
    expect(checkedType()).toBe("samples");
    expect(part('input[name="type"][value="samples"]')).toHaveFocus();
  });

  it("keeps a type already chosen when the link is followed, and ignores a link to another page's form", async () => {
    await renderPage(band("samples"));
    await act(async () => {
      fireEvent.click(document.querySelector('a[href="/collections/other#enquiry"]') as HTMLElement);
    });
    expect(checkedType()).toBeNull();
    fireEvent.click(part('input[name="type"][value="project"]'));
    await act(async () => {
      fireEvent.click(document.querySelector('a[href="#enquiry"]') as HTMLElement);
    });
    expect(checkedType()).toBe("project");
  });

  it("opens with the page's type on a page opened at #enquiry", async () => {
    window.history.replaceState(null, "", "/collections/kronos-kore#enquiry");
    await renderPage(band("samples"));
    expect(checkedType()).toBe("samples");
  });

  it("moves focus to the chosen type when an enquiry action attaches a choice", async () => {
    await renderPage(band());
    act(() => prefillEnquiry({ type: "info", context: [{ id: "octo", label: "Octo X · ZOX379" }], focus: true }));
    await act(async () => undefined);
    expect(part('input[name="type"][value="info"]')).toHaveFocus();
  });

  it("closes again once a request is sent", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await renderPage(band());
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(part<HTMLInputElement>('input[name="type"][value="info"]').closest("label") as HTMLElement);
    await user.type(named("name"), "Ελένη");
    await user.type(named("email"), "eleni@example.com");
    await user.click(named("consent"));
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));
    expect(checkedType()).toBeNull();
    expect(part(".ad-notice[role='status']")).toHaveFocus();
  });
});
