// @vitest-environment jsdom
// Round 11, task 3: the Showrooms index and a page for each showroom. The index has one h1 and no sentence, both showrooms
// with an arrow link to their page and a «Κλείστε ραντεβού» that leads to that page's form; the showroom page has the
// name as its one h1, the record's values on the card, its own form with the showroom and the request type preset, the
// other showroom, seed placeholders shown with their marker and no frame for the photograph set the record lacks.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ShowroomPageView, ShowroomsView } from "@/components/prototype/ShowroomViews";
import { pageHref, showroomHref } from "@/components/prototype/nav";
import type { ShowroomView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const room = (id: string, name: string, phone: string): ShowroomView =>
  ({
    id,
    slug: id,
    name,
    address: ["Οδός 1"],
    phones: [phone],
    email: "a@b.gr",
    maps: "https://maps.example/x",
    hours: [{ days: "Δευ", time: "9:00" }],
    intro: "[PLACEHOLDER] Εισαγωγή του showroom",
    description: ["[PLACEHOLDER] Περιγραφή 1", "[PLACEHOLDER] Περιγραφή 2"],
    media: {},
  }) as unknown as ShowroomView;

const peristeri = room("peristeri", "Περιστέρι", "210 1111111");
const kolonaki = room("kolonaki", "Κολωνάκι", "210 2222222");
const rooms = [peristeri, kolonaki];
const assist = { title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." };

const hrefs = (container: HTMLElement): (string | null)[] => [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

describe("nav addresses", () => {
  it("leads Showrooms to its index and each showroom to its page", () => {
    expect(pageHref("showrooms", "el")).toBe("/showrooms");
    expect(showroomHref("kolonaki", "el")).toBe("/showrooms/kolonaki");
    expect(pageHref("showrooms", "en")).toBe("/en/showrooms");
    expect(showroomHref("kolonaki", "en")).toBe("/en/showrooms/kolonaki");
  });
});

describe("ShowroomsView", () => {
  it("has one h1 «Showrooms», its breadcrumb and the real count", () => {
    const { container } = renderClient(<ShowroomsView showrooms={rooms} assist={assist} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Showrooms");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent("2 showrooms στην Αθήνα");
    expect(container.querySelector('.crumb a[href="/"]')).toHaveTextContent("Αρχική");
  });

  it("shows both showrooms with an arrow link to each page and a booking link to that page's form", () => {
    const { container } = renderClient(<ShowroomsView showrooms={rooms} assist={assist} />);
    expect(container.querySelectorAll(".site-showroom")).toHaveLength(2);
    const links = hrefs(container);
    expect(links).toContain("/showrooms/peristeri");
    expect(links).toContain("/showrooms/kolonaki");
    expect(screen.getByRole("link", { name: "Δείτε το showroom στο Κολωνάκι" })).toHaveAttribute("href", "/showrooms/kolonaki");
    expect(links).toContain("/showrooms/peristeri#enquiry");
    expect(links).toContain("/showrooms/kolonaki#enquiry");
  });

  it("has no dead link and ends with the assist block", () => {
    const { container } = renderClient(<ShowroomsView showrooms={rooms} assist={assist} />);
    expect(hrefs(container).filter((href) => href === "#" || href === "/soon")).toEqual([]);
    expect(screen.getByText("Χρειάζεστε βοήθεια;")).toBeInTheDocument();
  });
});

describe("ShowroomPageView", () => {
  const view = () => renderClient(<ShowroomPageView room={peristeri} other={kolonaki} showrooms={rooms} />);

  it("has the name as its one h1, a back link to Showrooms and the primary action to the form", () => {
    view();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Περιστέρι");
    expect(screen.getByRole("link", { name: /Showrooms/ })).toHaveAttribute("href", "/showrooms");
    expect(screen.getAllByRole("link", { name: "Κλείστε ραντεβού" }).some((link) => link.getAttribute("href") === "#enquiry")).toBe(true);
  });

  it("shows the record's values on the card and the seed placeholders with their marker", () => {
    const { container } = view();
    expect(container.querySelectorAll(".ad-showroom")).toHaveLength(2);
    expect(container.textContent).toContain("Οδός 1");
    expect(container.textContent).toContain("210 1111111");
    expect(container.textContent).toContain("[PLACEHOLDER] Εισαγωγή του showroom");
    expect(container.textContent).toContain("[PLACEHOLDER] Περιγραφή 1");
    expect(container.textContent).toContain("[PLACEHOLDER] Περιγραφή 2");
  });

  it("shows one pending frame for the photograph and none for the missing set", () => {
    const { container } = view();
    expect(container.querySelectorAll(".ad-media")).toHaveLength(1);
  });

  it("presets the form to this showroom and the showroom request type", () => {
    const { container } = view();
    expect(container.querySelector("#enquiry")).toHaveClass("site-section--request");
    expect(screen.getByText("Κλείστε ραντεβού στο Περιστέρι")).toBeInTheDocument();
    expect(container.querySelector<HTMLSelectElement>('select[name="showroom"]')?.value).toBe("peristeri");
    expect(container.querySelector<HTMLInputElement>('input[name="type"]:checked')?.value).toBe("showroom");
  });

  it("offers the other showroom under its own head with an arrow link to its page", () => {
    const { container } = view();
    expect(screen.getByRole("heading", { level: 2, name: "Επισκεφθείτε και το showroom στο Κολωνάκι" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Δείτε το showroom στο Κολωνάκι" })).toHaveAttribute("href", "/showrooms/kolonaki");
    expect(hrefs(container).filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});

describe("the showroom pages in English (round 17)", () => {
  it("word the index in English and lead to the English pages", () => {
    const { container } = renderClient(<ShowroomsView showrooms={rooms} assist={assist} />, { locale: "en" });
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent("2 showrooms in Athens");
    expect(container.querySelector('.crumb a[href="/en"]')).toHaveTextContent("Home");
    expect(screen.getByRole("link", { name: "See the showroom in Κολωνάκι" })).toHaveAttribute("href", "/en/showrooms/kolonaki");
    expect(hrefs(container)).toContain("/en/showrooms/peristeri#enquiry");
    expect(hrefs(container).filter((href) => href?.startsWith("/") && href !== "/en" && !/^\/en[/?#]/u.test(href))).toEqual([]);
  });

  it("word a showroom's page in English, its form preset as in Greek", () => {
    const { container } = renderClient(<ShowroomPageView room={peristeri} other={kolonaki} showrooms={rooms} />, { locale: "en" });
    expect(screen.getByRole("link", { name: /Showrooms/ })).toHaveAttribute("href", "/en/showrooms");
    expect(screen.getAllByRole("link", { name: "Book a visit" }).some((link) => link.getAttribute("href") === "#enquiry")).toBe(true);
    expect(screen.getByText("Book a visit in Περιστέρι")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Also visit the showroom in Κολωνάκι" })).toBeInTheDocument();
    expect(container.querySelector<HTMLSelectElement>('select[name="showroom"]')?.value).toBe("peristeri");
  });
});
