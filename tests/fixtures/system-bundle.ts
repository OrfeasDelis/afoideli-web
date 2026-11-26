// The original design package's templates, for tests: design-system/vendor/components/bundle.js, run in a jsdom window,
// gives its window.AfoiDeli namespace, once checked for the parts the tests call. The site never loads bundle.js: its
// components render their own markup, which the parity tests (tests/parity) compare with the templates'. It loads in
// plain Node and in Vitest, but not inside a Playwright worker on Node 22.18, so end-to-end tests run it in a child
// process (tests/fixtures/overlay-fixture.ts explains why).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";

export const BUNDLE_JS = join(VENDOR_DIR, "components", "bundle.js");

export type Lang = "el" | "en";

/** The options of the original's drawer templates, as its components/index.d.ts types them. */
export interface DrawerOptions {
  readonly lang?: Lang;
  readonly id?: string;
  readonly open?: boolean;
  readonly inline?: boolean;
}

/** The part of window.AfoiDeli the tests call; components/index.d.ts types the whole of it. */
export interface SystemApi {
  readonly tpl: {
    mobileNav(options?: DrawerOptions): string;
    shortlistDrawer(options?: DrawerOptions): string;
    toast(): string;
  };
  icon(name: string, className?: string): string;
  esc(text: string): string;
  readonly i18n: Readonly<Record<Lang, Readonly<Record<string, unknown>>>>;
}

export interface SystemBundle {
  readonly api: SystemApi;
  /** The jsdom document the bundle runs in, for changing its markup through the DOM rather than as text. */
  readonly document: Document;
  /** Closes the jsdom window and any timer the bundle started in it. */
  close(): void;
}

const REQUIRED_TEMPLATES = ["mobileNav", "shortlistDrawer", "toast"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSystemApi(value: unknown): value is SystemApi {
  if (!isRecord(value) || !isRecord(value.tpl) || !isRecord(value.i18n)) return false;
  const tpl = value.tpl;
  return (
    REQUIRED_TEMPLATES.every((name) => typeof tpl[name] === "function") &&
    typeof value.icon === "function" &&
    typeof value.esc === "function"
  );
}

/** Runs the vendored bundle.js in a new jsdom window; throws when it fails or defines less than SystemApi. */
export function loadSystemBundle(): SystemBundle {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { runScripts: "outside-only" });
  const close = (): void => dom.window.close();
  try {
    dom.window.eval(readFileSync(BUNDLE_JS, "utf8"));
  } catch (error) {
    close();
    throw new Error(`${BUNDLE_JS} failed to run in jsdom`, { cause: error });
  }
  const api: unknown = Reflect.get(dom.window, "AfoiDeli");
  if (!isSystemApi(api)) {
    close();
    throw new Error(`${BUNDLE_JS} did not define window.AfoiDeli with tpl.${REQUIRED_TEMPLATES.join(", tpl.")}, icon, esc and i18n`);
  }
  return { api, document: dom.window.document, close };
}
