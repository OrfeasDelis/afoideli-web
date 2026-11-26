// The consent line of the site's enquiry forms (components/pages/enquiry-consent.ts). The original design package's own
// line links the privacy page to "#": a form's fallback props keep its words and leave that link out
// (consentWithoutLinks). The site's line comes from content and links the Privacy page where its {privacy} marker
// stands, only once the page holds a section of the owner's notice; until then the marker is left out with its
// brackets, so nothing links to a page the site lacks.
import { describe, expect, it } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { consentParts, consentText, consentWithoutLinks, privacyLink, prototypeEnquiryFormProps } from "@/components/pages/enquiry-consent";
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
  it("keeps every prop of the original design package's call and replaces only the consent line, with words", () => {
    const args = [{ lang: "el", type: "info", context: ["Flow"], title: "Το αίτημά σας" }];

    const props = prototypeEnquiryFormProps(args);

    expect({ ...props, consent: undefined }).toEqual({ ...enquiryFormProps(args), consent: undefined });
    expect(props.consent.every((part) => typeof part === "string")).toBe(true);
    expect(props.consent.join("")).not.toContain("Πολιτική απορρήτου");
    expect(props.consent.join("")).toMatch(/αίτημα\.$/);
  });
});

describe("the site's consent line from content", () => {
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
