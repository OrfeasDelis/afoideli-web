// Step 1.9: the preview route, app/[locale]/ds-preview/[component]/page.tsx (SITE_PLAN.md 4.2 and 4.3; step 1.10
// completes it). It lists the previews that exist for the build while DS_PREVIEW is on, is never indexed or followed,
// answers Not found when previews are off, for a component it has no preview of and for a language the site does not
// have, and otherwise renders the preview's page in the page's language. notFound() and setRequestLocale need a
// Next.js request; they are mocked, notFound throwing as it does. No colour or font literal appears here: npm run
// verify scans this file too.
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DsPreviewPage, { generateMetadata, generateStaticParams } from "../../app/[locale]/ds-preview/[component]/page.tsx";
import { findPreview, PREVIEWS } from "../../components/ds-preview/registry.ts";

const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

function props(locale: string, component: string): { readonly params: Promise<{ locale: string; component: string }> } {
  return { params: Promise.resolve({ locale, component }) };
}

/** A review build with previews on, whatever the shell running the tests sets. */
function previewsOn(): void {
  vi.stubEnv("SITE_STAGE", "review");
  vi.stubEnv("DS_PREVIEW", "true");
}

const OFF = [
  ["DS_PREVIEW", "false"],
  ["SITE_STAGE", "production"],
] as const;

afterEach(() => {
  vi.unstubAllEnvs();
  navigation.notFound.mockClear();
});

describe("the preview route", () => {
  it("names each page once, in an address's form", () => {
    const names = PREVIEWS.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it("lists every preview while previews are on, the overlays page among them", () => {
    previewsOn();
    expect(generateStaticParams()).toEqual(PREVIEWS.map(({ name }) => ({ component: name })));
    expect(generateStaticParams()).toContainEqual({ component: "overlays" });
  });

  it.each(OFF)("lists none when %s is %s", (name, value) => {
    previewsOn();
    vi.stubEnv(name, value);
    expect(generateStaticParams()).toEqual([]);
  });

  it("is never indexed or followed, and is titled by its preview", async () => {
    previewsOn();
    const metadata = await generateMetadata(props("el", "overlays"));
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.title).toBe(findPreview("overlays")?.title);
  });

  it.each(OFF)("answers Not found when %s is %s", async (name, value) => {
    previewsOn();
    vi.stubEnv(name, value);
    await expect(DsPreviewPage(props("el", "overlays"))).rejects.toThrow("404");
    expect(navigation.notFound).toHaveBeenCalledTimes(1);
  });

  it("answers Not found for a component it has no preview of, and for a language the site does not have", async () => {
    previewsOn();
    await expect(DsPreviewPage(props("el", "[test]-none"))).rejects.toThrow("404");
    await expect(DsPreviewPage(props("de", "overlays"))).rejects.toThrow("404");
    expect(navigation.notFound).toHaveBeenCalledTimes(2);
  });

  it("renders the preview's page in the page's language", async () => {
    previewsOn();
    const element: ReactElement<{ readonly locale: string }> = await DsPreviewPage(props("en", "overlays"));
    expect(element.type).toBe(findPreview("overlays")?.Page);
    expect(element.props.locale).toBe("en");
    expect(navigation.notFound).not.toHaveBeenCalled();
  });
});
