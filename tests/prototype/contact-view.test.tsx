// @vitest-environment jsdom
// Contact: the enquiry stands on the clay request band with the company's links and each showroom once, its name, address
// and phones (A-27); the form is the site's, which says that nothing is sent where the site has no mail settings; the page
// has one h1.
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

  it("has one h1, the breadcrumb Αρχική then Επικοινωνία, and the form's note that nothing is sent without mail settings", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const crumb = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(crumb.querySelector('a[href="/"]')).toHaveTextContent("Αρχική");
    expect(crumb.querySelector('[aria-current="page"]')).toHaveTextContent("Επικοινωνία");
    expect(container).toHaveTextContent("δεν αποστέλλεται τίποτα");
  });

  it("lists each showroom once (A-27): its name as the link to its page, then its address and its phones, and embeds no map", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    const blocks = [...container.querySelectorAll("#showrooms .site-contactgroup")];
    expect(blocks.map((block) => block.querySelector("h3 a")?.getAttribute("href"))).toEqual(["/showrooms/peristeri", "/showrooms/kolonaki"]);
    // The name, then the site's one mark for a link that leads elsewhere (A-23: the Go piece, its glyph from --fb-go-mark).
    expect(blocks.map((block) => block.querySelector("h3")?.textContent?.trim())).toEqual(["Περιστέρι", "Κολωνάκι"]);
    for (const block of blocks) expect(block.querySelector("h3 a .fb-go[aria-hidden='true']")).not.toBeNull();
    expect(blocks.map((block) => block.querySelector("address")?.textContent)).toEqual(["Οδός 1", "Οδός 1"]);
    expect(blocks.map((block) => [...block.querySelectorAll('a[href^="tel:"]')].map((link) => link.textContent))).toEqual([["210 1111111"], ["210 2222222"]]);
    const aside = container.querySelector("#enquiry aside");
    expect(aside?.textContent?.split("Περιστέρι")).toHaveLength(2);
    expect(container.querySelector(".contact-location-list")).toBeNull();
    expect(container.querySelector("iframe")).toBeNull();
  });
});
