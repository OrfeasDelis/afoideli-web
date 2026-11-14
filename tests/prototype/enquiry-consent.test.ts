// The consent line of the prototype's enquiry forms: the system's own line links the privacy page to "#", and the prototype
// has no such page (SITE_PLAN.md 3.6 item 4: those links are left out), so the label stays as words and nothing links.
import { describe, expect, it } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { consentWithoutLinks, prototypeEnquiryFormProps } from "@/components/prototype/enquiry-consent";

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
