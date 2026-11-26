// @vitest-environment jsdom
// The Not found page: one Greek h1, the page intro, a primary button to Home and a secondary one to the products, and
// the assist block of the listing pages. A page not yet built has no page of its own: nothing links to it, and its
// address answers Not found.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NotFoundView } from "@/components/pages/NotFoundView";
import { pageHref } from "@/components/pages/nav";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const assist = { title: "Χρειάζεστε βοήθεια;", body: "Επικοινωνήστε μαζί μας." };

describe("NotFoundView", () => {
  it("has one Greek h1 and the intro", () => {
    renderClient(<NotFoundView assist={assist} />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Η σελίδα δεν βρέθηκε");
    expect(screen.getByText("Η διεύθυνση δεν αντιστοιχεί σε σελίδα του ιστότοπου.")).toBeInTheDocument();
  });

  it("offers Αρχική to Home as the primary button and Προϊόντα to the categories as the secondary one", () => {
    renderClient(<NotFoundView assist={assist} />);
    const home = screen.getByRole("link", { name: "Αρχική" });
    const products = screen.getByRole("link", { name: "Προϊόντα" });
    expect(home).toHaveAttribute("href", pageHref("home", "el"));
    expect(home).toHaveClass("ad-btn--primary");
    expect(products).toHaveAttribute("href", pageHref("categories", "el"));
    expect(products).toHaveClass("ad-btn--secondary");
  });

  it("ends with the assist block", () => {
    const { container } = renderClient(<NotFoundView assist={assist} />);
    expect(container.querySelector(".ad-assist")).not.toBeNull();
    expect(screen.getByText(assist.title)).toBeInTheDocument();
  });
});

describe("in English (round 17)", () => {
  it("Not found has one English h1 and its buttons lead to the English Home and categories", () => {
    renderClient(<NotFoundView assist={assist} />, { locale: "en" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Page not found");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en");
    expect(screen.getByRole("link", { name: "Products" })).toHaveAttribute("href", "/en#categories");
  });
});
