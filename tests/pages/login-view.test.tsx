// @vitest-environment jsdom
// The password page's view (components/pages/LoginView.tsx), as the server renders it and as it behaves in the browser.
// Inside the page's margin, from the site's own classes and components: the supplied logo of the page's language, named
// by its lockup's text since it links nowhere; one h1; one line of what to do; a plain form that posts to the page's own
// address, carrying where the visitor was going; the password field with its visible label and
// autocomplete="current-password"; the one filled button; and EL and EN between the two password pages. No header,
// menu, footer or search, and no link but the two languages'. After a refused password, the error summary of the
// accessibility rules: it says how to put it right, takes focus as the page loads (with scripts off too, by autofocus),
// links to the field, which carries aria-invalid and names its error. Every word is the site's messages'.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LoginView, loginMessage, type LoginViewProps } from "@/components/pages/LoginView";
import type { Translate } from "@/components/site/i18n";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import { renderClient } from "../behaviour/render-client.tsx";
import { renderReact } from "../parity/render-react.tsx";

afterEach(cleanup);

const WORDS = { el, en } as const;

/** The view as the server renders it, read back as a document. */
function served(props: LoginViewProps): Document {
  return new DOMParser().parseFromString(renderReact(<LoginView {...props} />, { locale: props.locale }), "text/html");
}

describe.each(["el", "en"] as const)("the password page in %s", (locale) => {
  const words = WORDS[locale];
  const login = locale === "el" ? "/login" : "/en/login";

  it("stands in the page's margin, opens with the logo of its language named by its text, and has one h1 and one line", () => {
    const page = served({ locale, next: null, problem: null });
    const main = page.querySelector("main#main.site-main") as HTMLElement;
    expect(main.querySelector(":scope > .ad-wrap.ad-stack")).not.toBeNull();
    const logo = main.querySelector("img") as HTMLImageElement;
    expect(logo.getAttribute("alt")).toBe(words.tpl.footer.logoAlt);
    expect(logo.getAttribute("src")).toContain(locale === "el" ? "afoideli-logo-gr-ink" : "afoideli-logo-en-ink");
    expect(logo.closest("a")).toBeNull();
    // The logo's own class draws it at the header's width (styles/components/logo.css), as no placing component does here.
    expect(logo.className).toBe("ad-logo");
    const headings = main.querySelectorAll("h1");
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe(words.site.login.title);
    expect(headings[0]?.className).toBe("ad-h1");
    expect(main.querySelector("p.ad-body-lg.ad-measure")?.textContent).toBe(words.site.login.lead);
  });

  it("posts a plain form to its own address, with where the visitor was going, labelled by the page's name", () => {
    const form = served({ locale, next: "/collections/kronos-kore", problem: null }).querySelector("form") as HTMLFormElement;
    expect(form.getAttribute("method")).toBe("post");
    expect(form.getAttribute("action")).toBe(`${login}?next=%2Fcollections%2Fkronos-kore`);
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(form.getAttribute("aria-labelledby")).toBe("login-title");
    expect(form.className).toBe("ad-form ad-measure");
    expect(served({ locale, next: null, problem: null }).querySelector("form")?.getAttribute("action")).toBe(login);
  });

  it("asks for the password in one field with a visible label, and sends it with the one filled button", () => {
    const page = served({ locale, next: null, problem: null });
    const field = page.querySelector("input") as HTMLInputElement;
    expect(page.querySelectorAll("input")).toHaveLength(1);
    expect([field.type, field.name, field.getAttribute("autocomplete"), field.className]).toEqual(["password", "password", "current-password", "ad-input"]);
    expect(page.querySelector(`label[for="${field.id}"]`)?.textContent).toBe(words.site.login.password);
    expect(field.hasAttribute("aria-invalid")).toBe(false);
    expect(field.hasAttribute("aria-describedby")).toBe(false);
    const buttons = page.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.getAttribute("type")).toBe("submit");
    expect(buttons[0]?.className).toContain("ad-btn--primary");
    expect(buttons[0]?.textContent).toBe(words.site.login.submit);
    expect(page.querySelector(".ad-notice")).toBeNull();
  });

  it("offers EL and EN between the two password pages, carrying where the visitor was going, and no other link", () => {
    const page = served({ locale, next: "/contact", problem: null });
    const links = [...page.querySelectorAll("a")];
    expect(links.map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")])).toEqual([
      ["EL", "/login?next=%2Fcontact", locale === "el" ? "true" : null],
      ["EN", "/en/login?next=%2Fcontact", locale === "en" ? "true" : null],
    ]);
    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual([words.tpl.header.langNameEl, words.tpl.header.langNameEn]);
    expect(links[0]?.parentElement?.className).toBe("ad-lang");
    expect(page.querySelector("header, footer, nav, [role='search'], [role='dialog']")).toBeNull();
  });

  it("after a refused password, gives the summary the focus as it loads and links it to the field, which names its error", () => {
    const page = served({ locale, next: null, problem: { kind: "password" } });
    const summary = page.querySelector(".ad-notice--error") as HTMLElement;
    expect(summary.hasAttribute("autofocus")).toBe(true);
    expect(summary.getAttribute("tabindex")).toBe("-1");
    expect(summary.querySelector(".ad-notice__title")?.textContent).toBe(words.tpl.enquiryForm.errorSummaryTitle);
    const link = summary.querySelector("a") as HTMLAnchorElement;
    expect([link.getAttribute("href"), link.textContent]).toEqual(["#login-password", words.site.login.errorPassword]);
    const field = page.querySelector("#login-password") as HTMLInputElement;
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.getAttribute("aria-describedby")).toBe("login-password-error");
    const error = page.querySelector("#login-password-error") as HTMLElement;
    expect(error.hasAttribute("hidden")).toBe(false);
    expect(error.textContent).toBe(words.site.login.errorPassword);
    expect(summary.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("moves focus to the field when the summary's link is followed", () => {
    renderClient(<LoginView locale={locale} next={null} problem={{ kind: "empty" }} />, { locale });
    fireEvent.click(screen.getByRole("link", { name: words.site.login.errorEmpty }));
    expect(document.activeElement).toBe(document.getElementById("login-password"));
  });
});

describe("what the password page says", () => {
  const say = (locale: "el" | "en"): Translate => (key, values) => {
    const message = (WORDS[locale].site.login as Record<string, string>)[key] ?? key;
    return values === undefined ? message : `${message} ${JSON.stringify(values)}`;
  };

  it("names an empty password and a wrong one", () => {
    expect(loginMessage(say("el"), { kind: "empty" })).toBe(el.site.login.errorEmpty);
    expect(loginMessage(say("en"), { kind: "password" })).toBe(en.site.login.errorPassword);
  });

  it("says plainly what a lock-out means: the password was wrong, many have been tried lately, and the right one is accepted", () => {
    expect(loginMessage(say("en"), { kind: "locked" })).toBe(en.site.login.errorLocked);
    const greek = served({ locale: "el", next: null, problem: { kind: "locked" } });
    expect(greek.querySelector("#login-password-error")?.textContent).toBe(
      "Ο κωδικός δεν είναι σωστός, και τελευταία έχουν δοκιμαστεί πολλοί λανθασμένοι κωδικοί. Ελέγξτε τον κωδικό και πληκτρολογήστε τον ξανά: ο σωστός γίνεται δεκτός.",
    );
    const english = served({ locale: "en", next: null, problem: { kind: "locked" } });
    expect(english.querySelector("#login-password-error")?.textContent).toBe(
      "The password is not right, and many wrong passwords have been tried lately. Check the password and type it again: the right one is accepted.",
    );
  });

  it("names nobody's attempts in a lock-out: during the guard's alert a visitor's first wrong password reads it too", () => {
    expect(el.site.login.errorLocked).not.toMatch(/σύνδεση|διεύθυνση|σας/u);
    expect(en.site.login.errorLocked).not.toMatch(/connection|address|your/iu);
  });

  it("names no time to wait, in either language", () => {
    for (const words of [el, en]) expect(JSON.stringify(words.site.login)).not.toMatch(/\{(?:minutes|hours)\b/u);
  });
});
