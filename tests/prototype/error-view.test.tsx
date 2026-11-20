// @vitest-environment jsdom
// The error page (SITE_PLAN.md 3.6 item 7; round 17, R-22): the Not found page's intro and button row with its own words
// and without the assist block, in the page's language. Its primary button tries the page again; its secondary one leads
// to Home. app/[locale]/(site)/error.tsx shows it inside the site's frame, app/[locale]/error.tsx when the frame itself
// failed.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LocaleError from "@/app/[locale]/error";
import SiteError from "@/app/[locale]/(site)/error";
import { ErrorView } from "@/components/prototype/ErrorView";
import el from "@/messages/el.json";
import en from "@/messages/en.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("ErrorView", () => {
  it("has one Greek h1, its own intro and no assist block", () => {
    const { container } = renderClient(<ErrorView retry={vi.fn()} />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(el.site.error.title);
    expect(screen.getByText(el.site.error.deck)).toBeInTheDocument();
    expect(container.querySelector(".ad-assist")).toBeNull();
    expect(container.querySelector("main#main")).not.toBeNull();
  });

  it("tries the page again from its primary button and leads to Home from its secondary one", () => {
    const retry = vi.fn();
    renderClient(<ErrorView retry={retry} />);
    const again = screen.getByRole("button", { name: el.site.error.retry });
    expect(again).toHaveClass("ad-btn--primary");
    fireEvent.click(again);
    expect(retry).toHaveBeenCalledTimes(1);
    const home = screen.getByRole("link", { name: "Αρχική" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveClass("ad-btn--secondary");
  });

  it("speaks English under /en, its Home button leading to the English Home", () => {
    renderClient(<ErrorView retry={vi.fn()} />, { locale: "en" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(en.site.error.title);
    expect(screen.getByText(en.site.error.deck)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.site.error.retry })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en");
  });
});

describe("the error boundaries of the site's pages", () => {
  it.each([
    ["inside the site's frame", SiteError],
    ["when the frame itself failed", LocaleError],
  ])("show the error page %s, retrying through Next.js's retry", (_where, Boundary) => {
    const retry = vi.fn();
    renderClient(<Boundary error={new Error("boom")} retry={retry} reset={vi.fn()} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(el.site.error.title);
    expect(screen.queryByText("boom")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: el.site.error.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
