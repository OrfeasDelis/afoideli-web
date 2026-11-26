// @vitest-environment jsdom
// The page Next.js shows when the root layout itself fails (app/global-error.tsx), such as a server whose stage is not
// its build's (lib/stage-guard.ts): its own document, in Greek with the English beside it, since it renders outside the
// messages provider and cannot know the address's language. Its words are the error page's (messages, site.error).
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// next/font/local runs in Next.js's compiler only; the stand-in gives the class app/fonts.ts would.
vi.mock("next/font/local", () => ({ default: () => ({ variable: "manrope-variable", className: "manrope" }) }));

import GlobalError from "@/app/global-error";
import { GLOBAL_ERROR_COPY, GlobalErrorView } from "@/components/pages/GlobalErrorView";
import el from "@/messages/el.json";
import en from "@/messages/en.json";

afterEach(cleanup);

describe("the global error page", () => {
  it("uses the error page's words in both languages, kept equal to the messages", () => {
    expect(GLOBAL_ERROR_COPY).toEqual({ el: el.site.error, en: en.site.error });
  });

  it("is its own Greek document, inside .ad-page, with the site's font", () => {
    const markup = renderToStaticMarkup(<GlobalError error={new Error("boom")} retry={vi.fn()} reset={vi.fn()} />);
    expect(markup.startsWith('<html lang="el" class="manrope-variable">')).toBe(true);
    expect(markup).toContain('<body><div class="ad-page">');
    expect(markup).toContain(`<title>${el.site.error.title}</title>`);
    expect(markup).not.toContain("boom");
  });

  it("has one Greek h1, the Greek and the English intro, and one button that tries again", () => {
    const retry = vi.fn();
    render(<GlobalErrorView retry={retry} />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(el.site.error.title);
    expect(screen.getByText(el.site.error.deck)).toBeInTheDocument();
    expect(screen.getByText(en.site.error.title).closest("[lang]")).toHaveAttribute("lang", "en");
    expect(screen.getByText(en.site.error.deck)).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveClass("ad-btn--primary");
    expect(buttons[0]).toHaveTextContent(el.site.error.retry);
    expect(buttons[0]).toHaveTextContent(en.site.error.retry);
    fireEvent.click(buttons[0] as HTMLElement);
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
