// The password page's addresses without SITE_PASSWORD (app/[locale]/login/layout.tsx and not-found.tsx): /login and
// /en/login are then addresses the site does not serve, and answer as every such address does, with the site's own Not
// found page inside the site's frame and with the site's metadata, as they did before the password page existed. With
// SITE_PASSWORD set, neither adds anything: the layout gives the page alone, and the Not found, which Next.js renders
// into every answer of the segment though the page never throws notFound() then, renders nothing, so the password
// page carries no part of the site's Not found view. setRequestLocale and getLocale need a Next.js request and are
// mocked. The password is an obviously fake one of this test's own.
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getLocale: vi.fn(async () => "en") }));

import LoginLayout, { generateMetadata } from "@/app/[locale]/login/layout";
import LoginNotFound, { generateMetadata as loginNotFoundMetadata } from "@/app/[locale]/login/not-found";
import SiteLayout, { generateMetadata as siteMetadata } from "@/app/[locale]/(site)/layout";
import SiteNotFound, { generateMetadata as siteNotFoundMetadata } from "@/app/[locale]/(site)/not-found";

const CHILD = <p>the page</p>;
const props = (locale: string) => ({ children: CHILD as ReactNode, params: Promise.resolve({ locale }) });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the password page's layout", () => {
  it("adds nothing while SITE_PASSWORD is set: the page stands alone, with metadata of its own", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    expect(await LoginLayout(props("el"))).toBe(CHILD);
    expect(await generateMetadata({ params: Promise.resolve({ locale: "el" }) })).toEqual({});
  });

  it.each(["el", "en"])("puts the page in the site's frame, with the site's metadata, without SITE_PASSWORD (%s)", async (locale) => {
    vi.stubEnv("SITE_PASSWORD", "");
    const element = (await LoginLayout(props(locale))) as ReactElement<{ readonly children: ReactNode; readonly params: Promise<{ locale: string }> }>;
    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(SiteLayout);
    expect(element.props.children).toBe(CHILD);
    expect(await element.props.params).toEqual({ locale });
    expect(await generateMetadata({ params: Promise.resolve({ locale }) })).toEqual(await siteMetadata({ params: Promise.resolve({ locale }) }));
  });
});

describe("the password page's Not found", () => {
  it("renders nothing while SITE_PASSWORD is set, and has no metadata of its own", async () => {
    vi.stubEnv("SITE_PASSWORD", "fake-password-of-this-test");
    expect(await LoginNotFound()).toBeNull();
    expect(await loginNotFoundMetadata()).toEqual({});
  });

  it("is the site's own without SITE_PASSWORD, in the frame the layout gives it", async () => {
    vi.stubEnv("SITE_PASSWORD", "");
    const element = (await LoginNotFound()) as ReactElement;
    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(SiteNotFound);
    expect(await loginNotFoundMetadata()).toEqual(await siteNotFoundMetadata());
  });
});
