// Round 17, wave 8b (Weight): the phone and email links of the site's views (Contact, the showroom pages and cards, the
// enquiry's contacts, the error page shown without the frame) have their home outside the design system's demo adapters,
// which go at launch; the adapters take them from here, so both write a phone and an address the same way.
import { describe, expect, it } from "vitest";
import { emailLink, phoneLink } from "@/components/site/contact-links";

describe("phoneLink", () => {
  it("keeps the phone as written and calls +30 and its digits, as the system's templates do", () => {
    expect(phoneLink("210 5746 000")).toEqual({ href: "tel:+302105746000", label: "210 5746 000" });
  });

  it("takes out every kind of space, the non-breaking one too", () => {
    expect(phoneLink("210 5746\t000").href).toBe("tel:+302105746000");
  });
});

describe("emailLink", () => {
  it("writes the address as its own label and its mailto: address", () => {
    expect(emailLink("info@example.gr")).toEqual({ href: "mailto:info@example.gr", label: "info@example.gr" });
  });
});
