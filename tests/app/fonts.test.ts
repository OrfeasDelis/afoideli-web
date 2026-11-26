// app/fonts.ts is the single next/font/local definition, and its variable is set on <html>. next/font/local is mocked
// to capture the options app/fonts.ts passes it; the expectations read the original design package's tokens.json
// (design-system/vendor/tokens.json, which lists the vendored font files) and the site's styles/tokens.css themselves,
// so they do not reuse the code they check.
// No colour or font literal appears here: npm run verify scans this file too.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type localFont from "next/font/local";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import LocaleLayout from "../../app/[locale]/layout.tsx";
import { manrope } from "../../app/fonts.ts";
import { routing } from "../../i18n/routing.ts";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";

type LocalFontOptions = Parameters<typeof localFont>[0];
type SrcEntry = Exclude<LocalFontOptions["src"], string>[number];

/** One entry of tokens.json type.fonts, as far as next/font needs it. */
interface TokenFontFile {
  readonly file: string;
  readonly weight: string;
  readonly style: string;
}

const mocked = vi.hoisted(() => ({
  calls: [] as unknown[],
  className: "font-class-under-test",
  variableClass: "font-variable-class-under-test",
}));

// Captures the options app/fonts.ts passes, and returns a stand-in for the object next/font returns.
vi.mock("next/font/local", () => ({
  default: (options: unknown) => {
    mocked.calls.push(options);
    return { className: mocked.className, variable: mocked.variableClass };
  },
}));
// setRequestLocale needs a React Server Components request; the layout's use of it is not under test here.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
// The layout reads the error page's contact through the content layer, which is server-only.
vi.mock("server-only", () => ({}));

const ROOT = join(import.meta.dirname, "..", "..");
const TOKENS_PATH = join(VENDOR_DIR, "tokens.json");
const APP_DIR = join(ROOT, "app");
const tokenFonts = (JSON.parse(readFileSync(TOKENS_PATH, "utf8")) as { type: { fonts: TokenFontFile[] } }).type.fonts;

/** The one call app/fonts.ts makes to next/font/local. */
function fontOptions(): LocalFontOptions {
  expect(mocked.calls).toHaveLength(1);
  return mocked.calls[0] as LocalFontOptions;
}

function srcEntries(options: LocalFontOptions): readonly SrcEntry[] {
  if (typeof options.src === "string") throw new Error("app/fonts.ts: src must list one entry per file");
  return options.src;
}

/** The variable --font-sans reads first, in the :root rule of tokens.css: "var(--x, …), …" -> "--x". */
function firstVariableOfFontSans(css: string): string | undefined {
  const root = /^:root\s*\{([\s\S]*?)^\}/m.exec(css.replace(/\/\*[\s\S]*?\*\//g, ""))?.[1] ?? "";
  const value = /^\s*--font-sans\s*:\s*([^;]+);/m.exec(root)?.[1] ?? "";
  return /^var\(\s*(--[\w-]+)\s*[,)]/.exec(value.trim())?.[1];
}

describe("app/fonts.ts, the single next/font/local definition", () => {
  it("calls next/font/local once and exports its result as manrope", () => {
    expect(mocked.calls).toHaveLength(1);
    expect(manrope.variable).toBe(mocked.variableClass);
  });

  it("loads the vendored files tokens.json lists, with their weights and styles, in its order", () => {
    expect(tokenFonts).toHaveLength(5);
    const entries = srcEntries(fontOptions());
    expect(entries.map((entry) => ({ file: resolve(APP_DIR, entry.path), weight: entry.weight, style: entry.style }))).toEqual(
      tokenFonts.map((face) => ({ file: join(VENDOR_DIR, face.file), weight: face.weight, style: face.style })),
    );
    for (const entry of entries) expect(existsSync(resolve(APP_DIR, entry.path)), entry.path).toBe(true);
  });

  it("names the variable that --font-sans in styles/tokens.css reads first", () => {
    const variable = firstVariableOfFontSans(readFileSync(join(ROOT, "styles", "tokens.css"), "utf8"));
    expect(variable).toMatch(/^--[\w-]+$/);
    expect(fontOptions().variable).toBe(variable);
  });

  it("displays with swap, keeps next/font's metric-matched fallback and preload, and lists no fallback family", () => {
    const options = fontOptions();
    expect(options.display).toBe("swap");
    expect(options.fallback).toBeUndefined();
    expect(options.adjustFontFallback).toBeUndefined();
    expect(options.preload).toBeUndefined();
    expect(options.declarations).toBeUndefined();
  });
});

describe("the locale layout", () => {
  // --font-sans is declared on :root and reads the variable there, so the variable must be set on <html> itself:
  // set any lower, :root would resolve --font-sans to its fallback and every element would inherit that.
  it("puts the font variable class on <html>, in both languages", async () => {
    for (const locale of routing.locales) {
      const html = (await LocaleLayout({ children: null, params: Promise.resolve({ locale }) })) as ReactElement<{
        lang?: string;
        className?: string;
      }>;
      expect(html.type).toBe("html");
      expect(html.props.lang).toBe(locale);
      expect((html.props.className ?? "").split(/\s+/)).toContain(mocked.variableClass);
    }
  });
});
