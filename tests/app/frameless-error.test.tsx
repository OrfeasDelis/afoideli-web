// @vitest-environment jsdom
// Round 17, wave 8 (BR-14; the owner's answer of 22 November, "Fix all three": the error page with the logo, the page's
// margin, both showrooms' phones and the email). When the site's frame itself fails (app/[locale]/error.tsx: the content
// fails its check, so every page of the site shows this one), the error page stands in the page's margin (the system's
// .ad-wrap: the site's own stylesheets do not load without the frame), opens with the supplied logo leading home, keeps its
// title, its sentence and its two buttons, and offers the showrooms' phones and the company's email from the records, which
// the locale layout reads for it (lib/content, getErrorContact) and gives through ErrorContactProvider. Without records to
// read it offers none. Every word is the site's messages': nothing new is written. Greek and English.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LocaleError from "@/app/[locale]/error";
import { ErrorContactProvider } from "@/components/site/ErrorContact";
import type { ErrorContact } from "@/lib/content";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const WORDS = { el, en } as const;
const CONTACT: ErrorContact = {
  email: "shop@example.test",
  showrooms: [
    { name: "Πρώτο", phones: ["210 1111111", "210 2222222"] },
    { name: "Δεύτερο", phones: ["210 3333333"] },
  ],
};

function renderError(locale: "el" | "en", contact: ErrorContact | null, retry = vi.fn()) {
  return renderClient(
    <ErrorContactProvider contact={contact}>
      <LocaleError error={new Error("boom")} retry={retry} reset={vi.fn()} />
    </ErrorContactProvider>,
    { locale },
  );
}

describe.each(["el", "en"] as const)("the site-wide error page (%s)", (locale) => {
  const words = WORDS[locale];
  const home = locale === "el" ? "/" : "/en";

  it("stands in the page's margin and opens with the logo, which leads home", () => {
    const { container } = renderError(locale, CONTACT);
    const main = container.querySelector("main#main") as HTMLElement;
    expect(main.querySelector(":scope > .ad-wrap")).not.toBeNull();
    const logo = within(main).getByRole("link", { name: words.tpl.header.logoLabel });
    expect(logo).toHaveAttribute("href", home);
    expect(logo.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("keeps its title, its sentence and its two buttons, and shows no detail of the error", () => {
    const retry = vi.fn();
    renderError(locale, CONTACT, retry);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(words.site.error.title);
    expect(screen.getByText(words.site.error.deck)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: words.site.error.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: words.site.common.home })).toHaveAttribute("href", home);
    expect(screen.queryByText("boom")).toBeNull();
  });

  it("offers each showroom's phones and the company's email, as links that call and write", () => {
    renderError(locale, CONTACT);
    expect(screen.getByText(words.site.enquiry.contactUs)).toBeInTheDocument();
    for (const room of CONTACT.showrooms) {
      const line = screen.getByText(new RegExp(`^${room.name}`, "u")).closest("li") as HTMLElement;
      for (const phone of room.phones) expect(within(line).getByRole("link", { name: phone })).toHaveAttribute("href", `tel:+30${phone.replace(/\s/gu, "")}`);
    }
    expect(screen.getByRole("link", { name: CONTACT.email ?? "" })).toHaveAttribute("href", `mailto:${CONTACT.email}`);
  });

  it("offers no contact when no record can give one", () => {
    const { container } = renderError(locale, null);
    expect(screen.queryByText(words.site.enquiry.contactUs)).toBeNull();
    expect(container.querySelector("a[href^='tel:'], a[href^='mailto:']")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(words.site.error.title);
  });

  it("leaves out the email when only the showrooms can be read", () => {
    const { container } = renderError(locale, { email: null, showrooms: CONTACT.showrooms });
    expect(container.querySelectorAll("a[href^='tel:']")).toHaveLength(3);
    expect(container.querySelector("a[href^='mailto:']")).toBeNull();
  });
});
