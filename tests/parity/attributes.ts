// Which attributes of the original design package's markup a React component may leave out. The original's templates
// write data-* attributes for its bundle.js to find elements and read data (data-ad-save, data-id, data-sort-name,
// data-label-on…); the React components carry state in React instead and never load bundle.js. HTML reserves data-*
// attributes for a page's own scripts, so one that the original's stylesheet never selects on changes nothing a
// visitor sees. The list is derived from that stylesheet itself (design-system/vendor/components/bundle.css), not
// written out: every attribute its selectors name keeps counting, data-count among them.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";

export const BUNDLE_CSS = join(VENDOR_DIR, "components", "bundle.css");

const COMMENT = /\/\*[\s\S]*?\*\//g;
/** The text before each "{": a rule's selector list, or an at-rule's prelude. */
const PRELUDE = /([^{}]+)\{/g;
const ATTRIBUTE_SELECTOR = /\[\s*([a-zA-Z_][\w-]*)/g;

/** The attribute names a stylesheet's selectors test, as in [hidden] or [aria-expanded="true"], lowercased. */
export function selectedAttributes(css: string): ReadonlySet<string> {
  const selectors = [...css.replace(COMMENT, "").matchAll(PRELUDE)]
    .map((match) => match[1].trim())
    .filter((prelude) => !prelude.startsWith("@"));
  return new Set(selectors.flatMap((selector) => [...selector.matchAll(ATTRIBUTE_SELECTOR)].map((m) => m[1].toLowerCase())));
}

/** Every attribute name the original's stylesheet selects on. */
export const CSS_SELECTED_ATTRIBUTES: ReadonlySet<string> = selectedAttributes(readFileSync(BUNDLE_CSS, "utf8"));

/**
 * True for a behaviour hook: a data-* attribute that the original's stylesheet never selects on. Parity leaves these
 * out on both sides; next/image's data-nimg marker is one too.
 */
export function isBehaviourHook(name: string): boolean {
  return name.startsWith("data-") && !CSS_SELECTED_ATTRIBUTES.has(name);
}
