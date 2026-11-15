// @vitest-environment jsdom
// The Not found page and the «not built yet» page: one Greek h1 each, the page intro, a primary button to Home and a
// secondary one to the products, and (Not found) the assist block of the listing pages.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NotFoundView } from "@/components/prototype/NotFoundView";
import { NotYetView } from "@/components/prototype/NotYetView";
import { HREF } from "@/components/prototype/nav";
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
    expect(home).toHaveAttribute("href", HREF.home);
    expect(home).toHaveClass("ad-btn--primary");
    expect(products).toHaveAttribute("href", HREF.categories);
    expect(products).toHaveClass("ad-btn--secondary");
  });

  it("ends with the assist block", () => {
    const { container } = renderClient(<NotFoundView assist={assist} />);
    expect(container.querySelector(".ad-assist")).not.toBeNull();
    expect(screen.getByText(assist.title)).toBeInTheDocument();
  });
});

describe("NotYetView", () => {
  it("has one Greek h1 and keeps its intro", () => {
    renderClient(<NotYetView />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Η σελίδα ετοιμάζεται");
    expect(screen.getByText("Αυτή η σελίδα δεν είναι ακόμη στο πρωτότυπο.")).toBeInTheDocument();
  });

  it("leads its secondary button to the categories, as Not found does", () => {
    renderClient(<NotYetView />);
    expect(screen.getByRole("link", { name: "Προϊόντα" })).toHaveAttribute("href", HREF.categories);
    expect(screen.getAllByRole("link", { name: "Αρχική" }).every((link) => link.getAttribute("href") === HREF.home)).toBe(true);
  });

  it("opens with the breadcrumb Αρχική, then the page as text", () => {
    renderClient(<NotYetView />);
    const crumb = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(crumb.querySelector('a[href="/"]')).not.toBeNull();
    expect(crumb.querySelector('[aria-current="page"]')).toHaveTextContent("Η σελίδα ετοιμάζεται");
  });
});
