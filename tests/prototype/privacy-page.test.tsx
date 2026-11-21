// @vitest-environment jsdom
// Round 17 (R-35): the Privacy page is the owner's notice from its content record. Until the record holds a section the
// route answers Not found, the footer has no link to it and the forms' consent line links nothing; once it holds one, the
// page shows each section in the page's language, the footer's contact column ends with its link and the consent line
// links it where the sentence's {privacy} marker stands. The content layer reads the test fixtures through the memory
// adapter, as tests/prototype/collection-routing.test.tsx does.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
vi.mock("@/lib/content/sources/json", async () => {
  const { createMemorySource } = await import("@/lib/content/sources/memory");
  const { contentFiles } = await import("../content/fixtures");
  return { createJsonSource: () => createMemorySource(contentFiles()) };
});

import PrivacyRoute, { generateMetadata } from "@/app/[locale]/(site)/privacy/page";
import { footerColumns, type ShellLabels } from "@/components/prototype/shell-data";
import { categoryNavLinks } from "@/components/prototype/nav";

afterEach(cleanup);

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe("the Privacy page", () => {
  it("answers Not found while content holds no notice", async () => {
    await expect(PrivacyRoute(params("el"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(await generateMetadata(params("el"))).toEqual({});
  });
});

describe("the footer's contact column", () => {
  const labels = { products: "Προϊόντα", library: "Βιβλιοθήκη", visit: "Επίσκεψη", contact: "Επικοινωνία" } as unknown as ShellLabels;

  it("ends with the Privacy page's link once the page exists, and has none before", () => {
    const without = footerColumns(labels, categoryNavLinks("el"), [], "afoideli.example", "el");
    const withPage = footerColumns(labels, categoryNavLinks("el"), [], "afoideli.example", "el", { href: "/privacy", label: "Πολιτική απορρήτου" });
    expect(without.at(-1)?.links.map((link) => link.href)).not.toContain("/privacy");
    expect(withPage.at(-1)?.links.at(-1)).toEqual({ href: "/privacy", label: "Πολιτική απορρήτου" });
  });
});
