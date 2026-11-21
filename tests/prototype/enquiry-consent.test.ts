// The consent line of the prototype's enquiry forms: the system's own line links the privacy page to "#", and the prototype
// has no such page (SITE_PLAN.md 3.6 item 4: those links are left out), so the label stays as words and nothing links.
import { describe, expect, it } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { consentParts, consentText, consentWithoutLinks, privacyLink, prototypeEnquiryFormProps } from "@/components/prototype/enquiry-consent";
import type { PrivacyPageView } from "@/lib/content";

describe("consentWithoutLinks", () => {
  it("leaves a link part out with the parentheses around it and joins the words into one sentence", () => {
    const consent = consentWithoutLinks(["Συμφωνώ (", { href: "#", label: "Πολιτική απορρήτου" }, ")."]);

    expect(consent).toEqual(["Συμφωνώ."]);
  });

  it("leaves a link part out of running words without doubling the space", () => {
    const consent = consentWithoutLinks(["Διάβασα την ", { href: "#", label: "Πολιτική απορρήτου" }, " και συμφωνώ."]);

    expect(consent).toEqual(["Διάβασα την και συμφωνώ."]);
  });

  it("leaves a line that has no link as it is", () => {
    expect(consentWithoutLinks(["Μόνο λέξεις."])).toEqual(["Μόνο λέξεις."]);
  });
});

describe("prototypeEnquiryFormProps", () => {
  it("keeps every prop of the system's call and replaces only the consent line, with words", () => {
    const args = [{ lang: "el", type: "info", context: ["Flow"], title: "Το αίτημά σας" }];

    const props = prototypeEnquiryFormProps(args);

    expect({ ...props, consent: undefined }).toEqual({ ...enquiryFormProps(args), consent: undefined });
    expect(props.consent.every((part) => typeof part === "string")).toBe(true);
    expect(props.consent.join("")).not.toContain("Πολιτική απορρήτου");
    expect(props.consent.join("")).toMatch(/αίτημα\.$/);
  });
});

describe("the site's consent line from content (round 17, R-34)", () => {
  const SENTENCE = "[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου ({privacy}).";
  const PRIVACY = { href: "/privacy", label: "Πολιτική απορρήτου" };

  it("links the Privacy page where the marker stands, once the page exists", () => {
    expect(consentParts(SENTENCE, PRIVACY)).toEqual(["[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου (", PRIVACY, ")."]);
    expect(consentText(SENTENCE, PRIVACY)).toBe("[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου (Πολιτική απορρήτου).");
  });

  it("leaves the marker out with its brackets while no Privacy page exists", () => {
    expect(consentParts(SENTENCE, null)).toEqual(["[Δοκιμή] Συμφωνώ να χρησιμοποιηθούν τα στοιχεία μου."]);
    expect(consentText("Διάβασα την {privacy} και συμφωνώ.", null)).toBe("Διάβασα την και συμφωνώ.");
  });

  it("links the page only once it holds a section of the owner's notice", () => {
    const page = { href: "/en/privacy", sections: [] } as unknown as PrivacyPageView;
    expect(privacyLink(null, "Privacy policy")).toBeNull();
    expect(privacyLink(page, "Privacy policy")).toBeNull();
    expect(privacyLink({ ...page, sections: [{ title: "t", paragraphs: ["p"] }] }, "Privacy policy")).toEqual({ href: "/en/privacy", label: "Privacy policy" });
  });
});
