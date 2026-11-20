// @vitest-environment jsdom
// Round 17 (R-35): once the Privacy page's record holds the owner's notice, the route shows each section in the page's
// language, titled by the record. The content layer reads the fixtures plus a written notice through the memory adapter.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles, withFile } = await import("../content/fixtures");
  const notice = {
    key: "privacy",
    status: "review",
    sources: [],
    title: { el: "Πολιτική απορρήτου", en: "Privacy policy" },
    intro: { el: "[Δοκιμή] Πώς χρησιμοποιούμε τα στοιχεία σας.", en: "[Test copy] How we use your details." },
    seo: { title: { el: "Πολιτική απορρήτου", en: "Privacy policy" }, description: { el: "[Δοκιμή] Περιγραφή", en: "[Test copy] Description" } },
    sections: [
      { title: { el: "[Δοκιμή] Υπεύθυνος", en: "[Test copy] Controller" }, paragraphs: [{ el: "[Δοκιμή] Πρώτη.", en: "[Test copy] First." }, { el: "[Δοκιμή] Δεύτερη.", en: "[Test copy] Second." }] },
    ],
  };
  return { createJsonSource: () => createMemorySource(withFile(contentFiles(), "pages/privacy.json", notice)) };
});

import PrivacyRoute, { generateMetadata } from "@/app/[locale]/(site)/privacy/page";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("the Privacy page with the owner's notice", () => {
  it("shows each section, titled by the record, in the page's language", async () => {
    const page = (await PrivacyRoute({ params: Promise.resolve({ locale: "en" }) })) as ReactElement;
    renderClient(page, { locale: "en" });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Privacy policy");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("[Test copy] Controller");
    expect(screen.getByText("[Test copy] Second.")).toBeVisible();
    expect((await generateMetadata({ params: Promise.resolve({ locale: "en" }) })).title).toBe("Privacy policy");
  });
});
