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
  it("puts the enquiry on the request band and lists each showroom's phone once there", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    const band = container.querySelector("#enquiry");
    expect(band).toHaveClass("ad-section", "site-section--request");
    expect(band?.querySelectorAll('a[href^="tel:"]')).toHaveLength(2);
    expect(band?.querySelector(".ad-enquiry")).not.toBeNull();
  });

  it("has one h1 and a showrooms section with a card for each showroom", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll("#showrooms .site-showroom")).toHaveLength(2);
    expect(container.querySelectorAll("#showrooms h2")).toHaveLength(1);
  });

  it("leads each showroom card on to its own page with an arrow link, and keeps the card's booking on this page's form", () => {
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} />);
    expect(screen.getByRole("link", { name: "Δείτε το showroom στο Περιστέρι" })).toHaveAttribute("href", "/showrooms/peristeri");
    expect(container.querySelectorAll('#showrooms a[href="#enquiry"]')).toHaveLength(2);
  });
});
