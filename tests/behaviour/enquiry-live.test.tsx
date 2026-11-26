// @vitest-environment jsdom
// The site's enquiry form, which sends (components/ui/EnquiryForm/LiveEnquiryForm.tsx): an enquiry goes to the owner's
// inbox as an email, and the site keeps nothing. It is rendered as a page has it (the server's markup, then
// hydration), with a fake Server Action that records the form data it was given and answers as the test says. What it
// carries beside the fields (the page's language, the token, the attached items, a honeypot no person reaches); the
// browser's checks with the server's rules; the wait for the form's minimum time before the action is called; each
// answer: sent (the form empties), named fields (the summary, which takes focus), not sent (the notice, with the
// phones and the email address, the visitor's words kept), a new token, no mail settings; a call that fails on the
// way; and a call the server does not recognise, from a page opened before the site was updated.
import "@testing-library/jest-dom/vitest";
import { act, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
// What Next.js's client throws when the server does not recognise the action a page holds (server-action-reducer.js).
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { EnquiryForm, EnquirySiteProvider, prefillEnquiry, type EnquiryLive, type EnquirySite } from "@/components/ui/EnquiryForm";
import type { EnquiryResult } from "@/lib/mail/result";
import { MIN_FILL_MS } from "@/lib/mail/rules";
import { named, part, renderPage, submitButton, theForm, unmountPages } from "../components/enquiry-form/enquiry-form-page.tsx";
import { MESSAGES } from "../parity/component-parity.ts";
import { TestIntlProvider } from "../parity/render-react.tsx";

/** The path the router renders the page at: on the server, the one next-intl rewrote a Greek page to. */
const router = vi.hoisted(() => ({ pathname: "/el/collections/kronos-kore" as string | null }));
// The router's path is the test's; everything else of next/navigation is Next.js's own (unstable_isUnrecognizedActionError).
vi.mock("next/navigation", async (importOriginal) => ({ ...(await importOriginal<typeof import("next/navigation")>()), usePathname: () => router.pathname }));

const SITE: EnquirySite = {
  contacts: {
    showrooms: [
      { showroom: "Περιστέρι", phones: [{ href: "tel:+302100000001", label: "210 0000001" }] },
      { showroom: "Κολωνάκι", phones: [{ href: "tel:+302100000002", label: "210 0000002" }, { href: "tel:+302100000003", label: "210 0000003" }] },
    ],
    email: { href: "mailto:info@afoideli.test", label: "info@afoideli.test" },
  },
  consent: null,
};

interface Calls {
  readonly data: FormData[];
}

function fakeAction(answers: readonly (EnquiryResult | Error)[], calls: Calls): EnquiryLive["action"] {
  let next = 0;
  return async (_previous, data) => {
    calls.data.push(data);
    const answer = answers[Math.min(next, answers.length - 1)] ?? { outcome: "sent" };
    next += 1;
    if (answer instanceof Error) throw answer;
    return answer;
  };
}

function liveForm(action: EnquiryLive["action"], options: { readonly sending?: boolean; readonly lang?: "el" | "en" } = {}): ReactElement {
  const lang = options.lang ?? "el";
  const props = enquiryFormProps([{ lang, type: "info", context: ["Kronos Kore"], title: "[Test copy] Your enquiry" }]);
  const live: EnquiryLive = { action, token: "token-1", sending: options.sending ?? true, lang };
  return (
    <EnquirySiteProvider value={SITE}>
      <EnquiryForm {...props} live={live} />
    </EnquirySiteProvider>
  );
}

const notice = (): HTMLElement => part(".ad-notice[role='status']");
const summary = (): HTMLElement => part(".ad-notice--error:not([role])");

async function fillValid(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(named("name"), "Ελένη Παπαδοπούλου");
  await user.type(named("email"), "eleni@example.com");
  await user.type(named("message"), "Γεια σας");
  await user.click(named("consent"));
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  router.pathname = "/el/collections/kronos-kore";
  window.history.replaceState(null, "", "/collections/kronos-kore");
});

afterEach(() => {
  unmountPages();
  vi.useRealTimers();
});

describe("the site's form carries", () => {
  it("the page's language, the token, each attached item and a honeypot no person reaches", async () => {
    await renderPage(liveForm(fakeAction([], { data: [] })));
    const form = theForm();

    expect(form.querySelector('input[type="hidden"][name="lang"]')).toHaveValue("el");
    expect(form.querySelector('input[type="hidden"][name="token"]')).toHaveValue("token-1");
    expect([...form.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="item"]')].map((input) => JSON.parse(input.value))).toEqual([{ kind: "page" }]);
    const trap = form.querySelector<HTMLInputElement>('input[name="website"]');
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap).toHaveAttribute("autocomplete", "off");
    expect(trap?.closest("[aria-hidden='true']")).toHaveClass("ad-sr");
  });

  it("the page's own address in the server's markup, as visitors write it, so that a form sent without scripts or a Referer names its page (follow-up 1)", () => {
    const html = renderToString(<TestIntlProvider locale="el">{liveForm(fakeAction([], { data: [] }))}</TestIntlProvider>);
    expect(html).toContain('<input type="hidden" name="page" value="/collections/kronos-kore"/>');
    router.pathname = "/en/collections/kronos-kore";
    const english = renderToString(<TestIntlProvider locale="en">{liveForm(fakeAction([], { data: [] }), { lang: "en" })}</TestIntlProvider>);
    expect(english).toContain('<input type="hidden" name="page" value="/en/collections/kronos-kore"/>');
  });

  it("no page address where the router names none, rather than one the server would refuse", async () => {
    router.pathname = null;
    await renderPage(liveForm(fakeAction([], { data: [] })));
    expect(theForm().querySelector('input[name="page"]')).toBeNull();
  });

  it("each field's longest length, the roles' ids as values, and no caption beside the button while it sends", async () => {
    await renderPage(liveForm(fakeAction([], { data: [] })));
    expect(named("name")).toHaveAttribute("maxlength", "120");
    expect(named("email")).toHaveAttribute("maxlength", "254");
    expect(named("phone")).toHaveAttribute("maxlength", "40");
    expect(named("area")).toHaveAttribute("maxlength", "120");
    expect(named("message")).toHaveAttribute("maxlength", "5000");
    expect([...part<HTMLSelectElement>('select[name="role"]').options].map((option) => option.value)).toEqual(["homeowner", "designer", "engineer", "hotel", "other"]);
    expect(theForm().querySelector(".ad-btnrow .ad-caption")).toBeNull();
    expect(theForm()).not.toHaveTextContent(MESSAGES.el.tpl.enquiryForm.demoNote);
  });

  it("says beside its button that nothing is sent where the site has no mail settings", async () => {
    await renderPage(liveForm(fakeAction([], { data: [] }), { sending: false }));
    expect(part(".ad-btnrow .ad-caption")).toHaveTextContent(MESSAGES.el.site.enquiry.offNote);
  });
});

describe("a submit", () => {
  it("is checked in the browser first: the summary takes focus and nothing is sent", async () => {
    const calls: Calls = { data: [] };
    await renderPage(liveForm(fakeAction([], calls)));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    fireEvent.change(named("message"), { target: { value: "γεια\u0007σας" } });
    await user.click(submitButton());

    expect(summary()).toBeVisible();
    expect(summary()).toHaveFocus();
    const form = MESSAGES.el.tpl.enquiryForm;
    expect(within(summary()).getAllByRole("link").map((link) => link.textContent)).toEqual([
      form.errorRequired.replace("{field}", form.name.toLocaleLowerCase("el")),
      form.errorRequired.replace("{field}", form.email.toLocaleLowerCase("el")),
      MESSAGES.el.site.enquiry.errorCharacters.replace("{field}", form.message),
      form.errorConsent,
    ]);
    expect(named("message")).toHaveAttribute("aria-invalid", "true");
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS * 2));
    expect(calls.data).toEqual([]);
  });

  it("waits out the form's minimum time, then sends the fields, the page's address and what the form carries", async () => {
    const calls: Calls = { data: [] };
    await renderPage(liveForm(fakeAction([{ outcome: "sent", sent: { type: "info", items: ["Kronos Kore"] } }], calls)));
    // The address the form sends is the one in its markup, not the browser's address bar.
    window.history.replaceState(null, "", "/somewhere/else");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());

    expect(submitButton()).toHaveAttribute("aria-busy", "true");
    expect(calls.data).toHaveLength(0);
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));
    expect(calls.data).toHaveLength(1);
    const [data] = calls.data;
    expect(Object.fromEntries([...(data?.entries() ?? [])].filter(([key]) => !key.startsWith("$")))).toEqual({
      type: "info",
      showroom: "any",
      role: "homeowner",
      name: "Ελένη Παπαδοπούλου",
      email: "eleni@example.com",
      phone: "",
      area: "",
      message: "Γεια σας",
      consent: "on",
      lang: "el",
      token: "token-1",
      item: JSON.stringify({ kind: "page" }),
      website: "",
      page: "/collections/kronos-kore",
    });
  });

  it("says it was sent once the action says so, empties the form and moves focus to the notice", async () => {
    await renderPage(liveForm(fakeAction([{ outcome: "sent", sent: { type: "samples", items: ["Kronos Kore"] } }], { data: [] })));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(part('input[name="type"][value="samples"]'));
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(notice()).toBeVisible();
    expect(notice()).toHaveClass("ad-notice--success");
    expect(notice()).toHaveTextContent(MESSAGES.el.site.enquiry.sentTitle);
    expect(notice()).toHaveTextContent("«Δείγματα» για Kronos Kore");
    expect(notice()).toHaveFocus();
    expect(named("name")).toHaveValue("");
    expect(named("consent")).not.toBeChecked();
    expect(part<HTMLInputElement>('input[name="type"][value="info"]')).toBeChecked();
    expect(submitButton()).not.toHaveAttribute("aria-busy", "true");
  });

  it("marks the fields the server refused, fills the summary and moves focus to it", async () => {
    const answer: EnquiryResult = { outcome: "invalid", problems: [{ field: "email", problem: "email" }], values: {} as never };
    await renderPage(liveForm(fakeAction([answer], { data: [] })));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(summary()).toHaveFocus();
    expect(within(summary()).getByRole("link")).toHaveTextContent(MESSAGES.el.tpl.enquiryForm.errorEmail);
    expect(named("email")).toHaveAttribute("aria-invalid", "true");
    expect(notice()).not.toBeVisible();
  });

  it.each([
    ["failed", MESSAGES.el.site.enquiry.failed],
    ["refused", MESSAGES.el.site.enquiry.refused],
    ["limited", MESSAGES.el.site.enquiry.limited],
    ["busy", MESSAGES.el.site.enquiry.busy],
    ["unconfigured", MESSAGES.el.site.enquiry.unconfigured],
  ] as const)("says plainly that it was not sent when the action answers %s, with the phones and the email address", async (outcome, words) => {
    await renderPage(liveForm(fakeAction([{ outcome }], { data: [] })));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(notice()).toHaveFocus();
    expect(notice()).toHaveTextContent(MESSAGES.el.site.enquiry.notSentTitle);
    expect(notice()).toHaveTextContent(words);
    const links = within(notice()).getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toEqual(["tel:+302100000001", "tel:+302100000002", "tel:+302100000003", "mailto:info@afoideli.test"]);
    // What the visitor wrote stays, to send again or to copy.
    expect(named("name")).toHaveValue("Ελένη Παπαδοπούλου");
    expect(named("message")).toHaveValue("Γεια σας");
  });

  it("reads a call that fails on the way as not sent, and keeps the visitor's words", async () => {
    await renderPage(liveForm(fakeAction([new TypeError("Failed to fetch")], { data: [] })));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(notice()).toHaveTextContent(MESSAGES.el.site.enquiry.failed);
    expect(named("email")).toHaveValue("eleni@example.com");
  });

  // The page was opened before the site was updated, so the server does not recognise the action it holds. A notice
  // of its own, as the owner asked, says so and nothing else: not the mail server's fault, and no phones, since copying
  // the message and reloading the page sends it.
  it.each(["el", "en"] as const)("reads a call the site no longer recognises as a page opened before an update, in its own notice (%s)", async (lang) => {
    const words = MESSAGES[lang].site.enquiry;
    const stale = new UnrecognizedActionError('Server Action "ff00" was not found on the server.');
    await renderPage(liveForm(fakeAction([stale], { data: [] }), { lang }), lang);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(notice()).toBeVisible();
    expect(notice()).toHaveFocus();
    expect(notice()).toHaveClass("ad-notice--error");
    expect([...notice().querySelectorAll("p")].map((line) => line.textContent)).toEqual([words.notSentTitle, words.changed]);
    expect(within(notice()).queryAllByRole("link")).toEqual([]);
    // What the visitor wrote stays, to be copied before the reload.
    expect(named("message")).toHaveValue("Γεια σας");
    expect(named("email")).toHaveValue("eleni@example.com");
  });

  it("says the page has changed in the owner's words, exactly, in Greek and in English", () => {
    expect(MESSAGES.el.site.enquiry.changed).toBe("Η σελίδα άλλαξε από τότε που την ανοίξατε. Αντιγράψτε το μήνυμά σας, ανανεώστε τη σελίδα και στείλτε το ξανά.");
    expect(MESSAGES.en.site.enquiry.changed).toBe("The page has changed since you opened it. Copy your message, reload the page and send it again.");
    expect(MESSAGES.el.site.enquiry.notSentTitle).toBe("Το αίτημα δεν στάλθηκε.");
    expect(MESSAGES.en.site.enquiry.notSentTitle).toBe("Your enquiry was not sent.");
  });

  it("takes the new token an expired form is answered with, and waits again before it sends with it", async () => {
    const calls: Calls = { data: [] };
    await renderPage(liveForm(fakeAction([{ outcome: "expired", token: "token-2" }, { outcome: "sent" }], calls)));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(notice()).toHaveTextContent(MESSAGES.el.site.enquiry.expired.replace("{submit}", MESSAGES.el.tpl.enquiryForm.submit));
    expect(theForm().querySelector('input[name="token"]')).toHaveValue("token-2");
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS - 100));
    expect(calls.data).toHaveLength(1);
    await act(async () => vi.advanceTimersByTime(100));
    expect(calls.data[1]?.get("token")).toBe("token-2");
    expect(notice()).toHaveTextContent(MESSAGES.el.site.enquiry.sentTitle);
  });

  it("attaches what an enquiry action carries as a choice made on the page, and sends it", async () => {
    const calls: Calls = { data: [] };
    await renderPage(liveForm(fakeAction([{ outcome: "sent" }], calls)));
    act(() => prefillEnquiry({ type: "info", context: [{ id: "octo", label: "Octo X · ZOX379 · Chrome", href: "/collections/zucchetti-octo-x?fn=basin&g=a&m=ZOX379&f=chrome" }], focus: true }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(calls.data[0]?.getAll("item").map((value) => JSON.parse(String(value)))).toEqual([
      // What it is and its address, never its words: the server names it from content, so that no visitor writes lines
      // the email presents as the site's own.
      { kind: "page" },
      { kind: "choice", href: "/collections/zucchetti-octo-x?fn=basin&g=a&m=ZOX379&f=chrome" },
    ]);
  });

  it("says that a request may have been sent when the mail server never confirmed it (note 10 of the review)", async () => {
    await renderPage(liveForm(fakeAction([{ outcome: "uncertain" }], { data: [] })));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));
    expect(notice()).toHaveTextContent(`${MESSAGES.el.site.enquiry.uncertainTitle}${MESSAGES.el.site.enquiry.uncertain}`);
    expect(notice()).not.toHaveTextContent(MESSAGES.el.site.enquiry.notSentTitle);
  });

  it("speaks English on an English page", async () => {
    await renderPage(liveForm(fakeAction([{ outcome: "failed" }], { data: [] }), { lang: "en" }), "en");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(submitButton());
    expect(within(summary()).getAllByRole("link")[0]).toHaveTextContent(MESSAGES.en.tpl.enquiryForm.errorRequired.replace("{field}", "full name"));
    await fillValid(user);
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));
    expect(notice()).toHaveTextContent(`${MESSAGES.en.site.enquiry.notSentTitle}${MESSAGES.en.site.enquiry.failed}`);
    expect(theForm().querySelector('input[name="lang"]')).toHaveValue("en");
  });
});

describe("the consent line", () => {
  it("is the site's from content, linking the Privacy page where its sentence says, and replaces the props' line", async () => {
    const props = enquiryFormProps([{ lang: "el", type: "info" }]);
    const site: EnquirySite = { contacts: null, consent: ["[Δοκιμή] Συμφωνώ (", { href: "/privacy", label: "Πολιτική απορρήτου" }, ")."] };
    await renderPage(
      <EnquirySiteProvider value={site}>
        <EnquiryForm {...props} live={{ action: async () => ({ outcome: "sent" }), token: "t", sending: true, lang: "el" }} />
      </EnquirySiteProvider>,
    );
    const line = part<HTMLElement>(".ad-consent span");
    expect(line).toHaveTextContent("[Δοκιμή] Συμφωνώ (Πολιτική απορρήτου).");
    expect(within(line).getByRole("link", { name: "Πολιτική απορρήτου" })).toHaveAttribute("href", "/privacy");
  });
});
