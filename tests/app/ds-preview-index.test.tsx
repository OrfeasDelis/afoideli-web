// Step 1.10: the preview route's index, app/[locale]/ds-preview/page.tsx (SITE_PLAN.md 4.2 and 4.3). While DS_PREVIEW is
// on it lists every preview of the catalogue in the page's language, grouped as the system's preview cards are, each
// linked at its address (Greek unprefixed, English under /en), and links the index in the other language; it is never
// indexed or followed; it answers Not found when previews are off and for a language the site does not have.
// notFound() and setRequestLocale need a Next.js request; they are mocked, notFound throwing as it does. No colour or
// font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DsPreviewIndexPage, { generateMetadata } from "../../app/[locale]/ds-preview/page.tsx";
import { PREVIEW_CATALOGUE, PREVIEW_GROUPS, PreviewIndex } from "../../components/ds-preview/index.ts";
import { routing } from "../../i18n/routing.ts";
import { renderReact } from "../parity/render-react.tsx";

const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

function props(locale: string): { readonly params: Promise<{ locale: string }> } {
  return { params: Promise.resolve({ locale }) };
}

function previewsOn(): void {
  vi.stubEnv("SITE_STAGE", "review");
  vi.stubEnv("DS_PREVIEW", "true");
}

afterEach(() => {
  vi.unstubAllEnvs();
  navigation.notFound.mockClear();
});

describe("the preview index route", () => {
  it("is never indexed or followed", async () => {
    previewsOn();
    expect((await generateMetadata()).robots).toEqual({ index: false, follow: false });
  });

  it.each([
    ["DS_PREVIEW", "false"],
    ["SITE_STAGE", "production"],
  ])("answers Not found when %s is %s", async (name, value) => {
    previewsOn();
    vi.stubEnv(name, value);
    await expect(DsPreviewIndexPage(props("el"))).rejects.toThrow("404");
    expect(navigation.notFound).toHaveBeenCalledTimes(1);
  });

  it("answers Not found for a language the site does not have", async () => {
    previewsOn();
    await expect(DsPreviewIndexPage(props("de"))).rejects.toThrow("404");
  });

  it("renders the index in the page's language", async () => {
    previewsOn();
    const element: ReactElement<{ readonly locale: string }> = await DsPreviewIndexPage(props("en"));
    expect(element.type).toBe(PreviewIndex);
    expect(element.props.locale).toBe("en");
  });
});

describe.each(routing.locales)("the preview index in %s", (locale) => {
  const page = (): DocumentFragment => JSDOM.fragment(renderReact(<PreviewIndex locale={locale} />, { locale }));
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;

  it("links every preview of the catalogue once, at its address in the page's language", () => {
    const links = [...page().querySelectorAll("section a")].map((link) => link.getAttribute("href"));
    expect([...links].sort()).toEqual(PREVIEW_CATALOGUE.map(({ name }) => `${prefix}/ds-preview/${name}`).sort());
  });

  it("groups them as the system's preview cards are grouped, one heading per group, under one h1", () => {
    const fragment = page();
    expect(fragment.querySelectorAll("h1")).toHaveLength(1);
    expect([...fragment.querySelectorAll("section > h2")].map((heading) => heading.textContent)).toEqual([...PREVIEW_GROUPS]);
  });

  it("links the index in the other language", () => {
    const other = routing.locales.find((candidate) => candidate !== locale);
    const otherPrefix = other === routing.defaultLocale ? "" : `/${other}`;
    const link = page().querySelector(`a[hreflang="${other}"]`);
    expect(link?.getAttribute("href")).toBe(`${otherPrefix}/ds-preview`);
  });
});
