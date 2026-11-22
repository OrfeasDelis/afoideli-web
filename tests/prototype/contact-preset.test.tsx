// @vitest-environment jsdom
// Contact opened at an address that presets its form (D-07; contactPath): the request type, the showroom and the category
// the request is about, each taken only when the site offers it. The category's words are the taxonomy's, never the
// address's; the form shows it as a removable chip and sends its id.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contactPreset } from "@/components/prototype/contact-preset";
import { ContactView } from "@/components/prototype/ContactView";
import { enquiryCategory, enquiryCategoryNames } from "@/components/prototype/enquiry-category";
import type { ShowroomView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const room = (id: string, name: string): ShowroomView =>
  ({ id, name, address: ["Οδός 1"], phones: ["210 1111111"], email: "a@b.gr", maps: "https://maps.example/x", hours: [] }) as unknown as ShowroomView;
const rooms = [room("peristeri", "Περιστέρι"), room("kolonaki", "Κολωνάκι")];
const IDS = rooms.map((one) => one.id);

describe("enquiryCategory", () => {
  it("names a category of the list by the taxonomy's label, in the page's language", () => {
    expect(enquiryCategory("mirrors", "el")).toEqual({ id: "mirrors", label: "Καθρέπτες" });
    expect(enquiryCategory("mirrors", "en")).toEqual({ id: "mirrors", label: "Mirrors" });
    expect(enquiryCategory("natural-materials", "en")).toEqual({ id: "natural-materials", label: "Natural materials" });
  });

  // Wave 6: Terrazzo is no longer an entry of the list (the owner moved it under Natural materials), so its id names nothing.
  it("names nothing for an id the list does not hold", () => {
    for (const id of ["garden", "Καθρέπτες", "__proto__", "constructor", "mirrors ", "", "tiles/terrazzo", "terrazzo", "natural-terrazzo"]) expect(enquiryCategory(id, "el"), id).toBeNull();
  });

  it("gives the email each category's Greek label", () => {
    const names = enquiryCategoryNames();
    expect(names.get("mirrors")).toBe("Καθρέπτες");
    expect(names.get("natural-materials")).toBe("Φυσικά υλικά");
    expect(names.has("terrazzo")).toBe(false);
    expect(names.has("__proto__")).toBe(false);
  });
});

describe("contactPreset", () => {
  it("takes the request type, a showroom of content and a category of the list", () => {
    expect(contactPreset({ type: "info", category: "mirrors" }, IDS, "el")).toEqual({ type: "info", category: { id: "mirrors", label: "Καθρέπτες" } });
    expect(contactPreset({ type: "showroom", showroom: "kolonaki" }, IDS, "en")).toEqual({ type: "showroom", showroom: "kolonaki" });
  });

  it("ignores what the site does not offer, and a value given twice", () => {
    expect(contactPreset({ type: "price", showroom: "athens", category: "garden" }, IDS, "el")).toEqual({});
    expect(contactPreset({ type: ["info", "samples"], category: ["mirrors", "parquet"] }, IDS, "el")).toEqual({});
  });
});

describe("Contact with a preset", () => {
  it("chooses the request type, shows the category as a removable chip and sends its id", () => {
    const preset = contactPreset({ type: "samples", category: "mirrors" }, IDS, "el");
    const { container } = renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} preset={preset} />);
    expect(screen.getByRole("radio", { name: /Δείγματα/u })).toBeChecked();
    const chip = screen.getByRole("button", { name: "Αφαίρεση Καθρέπτες" });
    expect(chip).toHaveTextContent("Καθρέπτες");
    expect(container.querySelector('input[type="hidden"][name="category"]')).toHaveValue("mirrors");
    expect(container.querySelector('input[type="hidden"][name="item"]')).toBeNull();
    fireEvent.click(chip);
    expect(container.querySelector('input[name="category"]')).toBeNull();
  });

  it("chooses the showroom a booking link names", () => {
    const preset = contactPreset({ type: "showroom", showroom: "kolonaki" }, IDS, "el");
    renderClient(<ContactView showrooms={rooms} company={{ email: "a@b.gr", web: "example.gr" }} preset={preset} />);
    expect(screen.getByRole("radio", { name: /Ραντεβού showroom/u })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Showroom" })).toHaveValue("kolonaki");
  });
});
