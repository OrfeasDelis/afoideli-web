// The password page's route, app/[locale]/login/page.tsx: /login and /en/login exist only while SITE_PASSWORD is set,
// read from the server's environment as the proxy reads it; otherwise, and for a language the site does not have, they
// answer Not found. The page reads where the visitor was going and what went wrong from its address, each checked as
// the gate checks it, and is never indexed; its tab reads «page name · company», as every tab of the site. notFound()
// and setRequestLocale need a Next.js request; they are mocked, notFound throwing as it does. The password is an
// obviously fake one of this test's own.
import { isValidElement, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

import LoginPage, { generateMetadata } from "@/app/[locale]/login/page";
import { LoginView, type LoginViewProps } from "@/components/pages/LoginView";
import { getSite } from "@/lib/content";

type Query = Readonly<Record<string, string | string[] | undefined>>;

const props = (locale: string, query: Query = {}) => ({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(query) });

afterEach(() => {
  vi.unstubAllEnvs();
  navigation.notFound.mockClear();
});

async function viewProps(locale: string, query: Query = {}): Promise<LoginViewProps> {
  const element = (await LoginPage(props(locale, query))) as ReactElement<LoginViewProps>;
  expect(isValidElement(element)).toBe(true);
  expect(element.type).toBe(LoginView);
  return element.props;
}

describe("the password page's route", () => {
  it("answers Not found while SITE_PASSWORD is not set", async () => {
    vi.stubEnv("SITE_PASSWORD", "");
    await expect(LoginPage(props("el"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", "a".repeat(64));
    await expect(LoginPage(props("en"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("answers Not found for a language the site does not have", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    await expect(LoginPage(props("de"))).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("shows the password page with SITE_PASSWORD set, with where the visitor was going and what went wrong", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    expect(await viewProps("el")).toEqual({ locale: "el", next: null, problem: null });
    expect(await viewProps("en", { next: "/en/contact", error: "locked" })).toEqual({ locale: "en", next: "/en/contact", problem: { kind: "locked" } });
    expect(await viewProps("el", { next: ["/contact", "/brands"], error: ["password", "empty"] })).toEqual({ locale: "el", next: "/contact", problem: { kind: "password" } });
  });

  it("drops a next that leads elsewhere, and a marker it does not know", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    expect(await viewProps("el", { next: "https://evil.example/", error: "other" })).toEqual({ locale: "el", next: null, problem: null });
    expect(await viewProps("el", { next: "//evil.example", error: "lock" })).toEqual({ locale: "el", next: null, problem: null });
  });

  it.each(["/.//evil.example", "/..//evil.example", "/%2e//evil.example", "/%2E%2E//evil.example", "/a/../..//evil.example"])(
    "drops a next whose dot segments would parse to another site's address, %s, so neither its form nor its language links carry it",
    async (next) => {
      vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
      expect((await viewProps("en", { next })).next).toBeNull();
    },
  );

  it("fails closed when the password's setting cannot be read", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake");
    await expect(LoginPage(props("el"))).rejects.toThrow(/SITE_PASSWORD: must be at least 12 characters/u);
  });
});

describe("the password page's metadata", () => {
  it.each(["el", "en"] as const)("is Not found's without SITE_PASSWORD, as at any address the site does not serve (%s)", async (locale) => {
    vi.stubEnv("SITE_PASSWORD", "");
    const metadata = await generateMetadata(props(locale));
    const name = locale === "el" ? "Η σελίδα δεν βρέθηκε" : "Page not found";
    // Written whole: the layout's title template applies to child segments only, and the page shares its segment.
    expect(metadata).toEqual({ title: { absolute: `${name} · ${(await getSite(locale)).company.name}` } });
  });

  it.each(["el", "en"] as const)("names the page and the company in %s, and is never indexed or followed", async (locale) => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    const metadata = await generateMetadata(props(locale));
    const name = locale === "el" ? "Είσοδος" : "Sign in";
    expect(metadata.title).toEqual({ absolute: `${name} · ${(await getSite(locale)).company.name}` });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
