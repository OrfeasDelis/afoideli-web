// @vitest-environment jsdom
// Contact: the enquiry stands on the clay request band with the company's links and each showroom's phones; the showrooms
// section keeps one h2 and one card (with its photograph or placeholder) per showroom; the page has one h1.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ContactView } from "@/components/prototype/ContactView";
import type { ShowroomView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const room = (id: string, name: string, phone: string): ShowroomView =>
  ({ id, name, address: ["Οδός 1"], phones: [phone], email: "a@b.gr", maps: "https://maps.example/x", hours: [{ days: "Δευ", time: "9:00" }] }) as unknown as ShowroomView;

const rooms = [room("peristeri", "Περιστέρι", "210 1111111"), room("kolonaki", "Κολωνάκι", "210 2222222")];

describe("ContactView", () => {
  it("puts the enquiry on the studio band and lists each showroom's phone once there", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    const band = container.querySelector("#enquiry");
    expect(band).toHaveClass("contact-studio");
    expect(band?.querySelectorAll('a[href^="tel:"]')).toHaveLength(2);
    expect(band?.querySelector("form")).not.toBeNull();
  });

  it("has one h1, the breadcrumb Αρχική then Επικοινωνία, and the demonstration notice", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const crumb = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(crumb.querySelector('a[href="/"]')).toHaveTextContent("Αρχική");
    expect(crumb.querySelector('[aria-current="page"]')).toHaveTextContent("Επικοινωνία");
    expect(container).toHaveTextContent("δεν αποστέλλεται τίποτα");
  });

  it("lists each showroom with its address as a link to its own page, and embeds no map", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    const links = [...container.querySelectorAll("#showrooms a")].map((link) => link.getAttribute("href"));
    expect(links).toEqual(["/showrooms/peristeri", "/showrooms/kolonaki"]);
    expect(container.querySelector("iframe")).toBeNull();
  });
});
