// Round 17 (R-34, R-35): the enquiry forms' consent sentence is content, in both languages, with {privacy} written once
// where the Privacy page's link goes; the Privacy page is an optional page record that makes a page, and a route in the
// list, only once it holds a section of the owner's notice.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { checkContent } from "@/lib/content/sources/load";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, setIn, withFile, type Files } from "./fixtures";

const PRIVACY = {
  key: "privacy",
  status: "review",
  sources: [],
  title: { el: "Πολιτική απορρήτου", en: "Privacy policy" },
  seo: { title: { el: "Πολιτική απορρήτου", en: "Privacy policy" }, description: { el: "[Δοκιμή] Περιγραφή", en: "[Test copy] Description" } },
  sections: [] as unknown[],
};

const SECTION = {
  title: { el: "[Δοκιμή] Ποιος επεξεργάζεται τα στοιχεία", en: "[Test copy] Who processes the details" },
  paragraphs: [{ el: "[Δοκιμή] Πρώτη παράγραφος.", en: "[Test copy] First paragraph." }],
};

const api = (files: Files) => createContentApi(createMemorySource(files), { stage: "review" });

describe("the consent sentence", () => {
  it("is the site's, in the page's language, with its marker where the link goes", async () => {
    expect((await api(contentFiles()).getSite("el")).enquiry.consent).toBe("[PLACEHOLDER] Consent ({privacy})");
    expect((await api(contentFiles()).getSite("en")).enquiry.consent).toBe("[PLACEHOLDER] Consent ({privacy})");
  });

  it.each([
    ["no marker", { el: "Συμφωνώ.", en: "I agree ({privacy})." }],
    ["two markers", { el: "Συμφωνώ ({privacy}) ({privacy}).", en: "I agree ({privacy})." }],
    ["an empty language", { el: "({privacy})", en: " " }],
  ])("is refused with %s", (_label, consent) => {
    const files = setIn(contentFiles(), "site/settings.json", ["enquiry", "consent"], consent);
    expect(checkContent(files).problems.map((problem) => [problem.file, problem.path])).toContainEqual(["site/settings.json", "enquiry.consent"]);
  });
});

describe("the Privacy page", () => {
  it("may be left out of content", async () => {
    expect(checkContent(contentFiles()).problems).toEqual([]);
    expect(await api(contentFiles()).getPage("el", "privacy")).toBeNull();
  });

  it("is listed among the routes only once it holds a section", async () => {
    const empty = withFile(contentFiles(), "pages/privacy.json", PRIVACY);
    expect(checkContent(empty).problems).toEqual([]);
    expect((await api(empty).listRoutes()).some((route) => route.key === "privacy")).toBe(false);
    expect((await api(empty).getPage("el", "privacy"))?.sections).toEqual([]);

    const written = withFile(contentFiles(), "pages/privacy.json", { ...PRIVACY, sections: [SECTION] });
    const route = (await api(written).listRoutes()).find((entry) => entry.key === "privacy");
    expect(route?.alternates).toEqual({ el: "/privacy", en: "/en/privacy", "x-default": "/privacy" });
    expect(await api(written).getPage("en", "privacy")).toMatchObject({
      href: "/en/privacy",
      title: "Privacy policy",
      sections: [{ title: "[Test copy] Who processes the details", paragraphs: ["[Test copy] First paragraph."] }],
    });
  });

  it("refuses a section without a paragraph", () => {
    const files = withFile(contentFiles(), "pages/privacy.json", { ...PRIVACY, sections: [{ ...SECTION, paragraphs: [] }] });
    expect(checkContent(files).problems.map((problem) => problem.file)).toContain("pages/privacy.json");
  });
});
