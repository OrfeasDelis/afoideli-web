// Markup compared by structure, for the parity tests (SITE_PLAN.md 4.4, step 1.6). The system's template output and
// the React output are each parsed and printed in one canonical form, one node per line, so that a difference reads
// as a line diff. What does not count: comments, attribute order, class order and repeats, runs of whitespace,
// whitespace around the whole fragment, the spelling of boolean attributes and of character references.
// Everything a visitor or a browser would notice counts, including one space between inline elements and a
// non-breaking space. Options set aside more, each named by its caller: generated ids, attributes by name, and an
// <img>'s attributes in a canonical form (component-parity.ts uses all three for the ported components).
import { JSDOM } from "jsdom";

/** HTML's whitespace. U+00A0 is not in it: units keep their non-breaking space (CLAUDE.md, content rules). */
const HTML_WHITESPACE = /[\t\n\f\r ]+/g;
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const CDATA_SECTION_NODE = 4;
const DOCUMENT_FRAGMENT_NODE = 11;
const INDENT = "  ";
const DIFF_CONTEXT = 3;

/** HTML's boolean attributes: presence is the value, so hidden, hidden="" and hidden="hidden" are one. */
const BOOLEAN_ATTRIBUTES: ReadonlySet<string> = new Set([
  "allowfullscreen", "async", "autofocus", "autoplay", "checked", "controls", "default", "defer", "disabled",
  "formnovalidate", "hidden", "inert", "ismap", "itemscope", "loop", "multiple", "muted", "nomodule", "novalidate",
  "open", "playsinline", "readonly", "required", "reversed", "selected",
]);

const VOID_ELEMENTS: ReadonlySet<string> = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr",
]);

/** Attributes whose value names elements by id; href counts as one only in its #fragment form. */
const ID_REFERENCES: ReadonlySet<string> = new Set([
  "for", "form", "list", "headers", "aria-activedescendant", "aria-controls", "aria-describedby", "aria-details",
  "aria-errormessage", "aria-flowto", "aria-labelledby", "aria-owns",
  // The system's drawer openers name their drawer's id (components/bundle.js, tpl.header).
  "data-ad-open-drawer",
]);

/**
 * Ids that the system's uid() writes ("sw-3", "enq-4-title") and that React's useId() writes ("_R_1_", and its older
 * forms «r1» and :r1:), each with any suffix a template adds.
 */
export const GENERATED_IDS = /^(?:[a-z]+-\d+|_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:)(?:-[a-z0-9]+)*$/i;

/** One attribute of an element, as the normaliser reads it. */
export interface AttributeEntry {
  readonly name: string;
  readonly value: string;
}

export interface NormalizeOptions {
  /**
   * Ids that match this pattern, and every reference to them, are renamed id-1, id-2… in order of first appearance,
   * so that generated ids compare by what they link, not by their values. An id that does not match is never renamed.
   */
  readonly generatedIds?: RegExp;
  /** Attributes that do not count, on every element; component-parity.ts passes the system's behaviour hooks. */
  readonly ignoreAttribute?: (name: string) => boolean;
  /**
   * Puts the attributes of each HTML <img> in one canonical form before they are printed; images.ts compares the
   * <img> that next/image renders with the system's.
   */
  readonly image?: (attributes: readonly AttributeEntry[]) => readonly AttributeEntry[];
}

type Rename = (token: string) => string;
/** The state of one normalisation: the id renamer and the options. */
interface Printer {
  readonly rename: Rename;
  readonly options: NormalizeOptions;
}
type Item = { readonly text: string } | { readonly element: Element };
interface DiffLine {
  readonly mark: " " | "-" | "+";
  readonly line: string;
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const quote = (value: string): string => JSON.stringify(value).replace(/ /g, "\\u00a0");
const isElement = (node: Node): node is Element => node.nodeType === ELEMENT_NODE;

/** Renames generated ids consistently within one document; the map is the state of one normalisation. */
function idRenamer(pattern: RegExp | undefined): Rename {
  if (!pattern) return (token) => token;
  const matcher = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));
  const names = new Map<string, string>();
  return (token) => {
    if (!matcher.test(token)) return token;
    const name = names.get(token) ?? `id-${names.size + 1}`;
    names.set(token, name);
    return name;
  };
}

/** "margin-top : 24px" -> "margin-top:24px"; custom properties keep their case. */
function normalizeDeclaration(declaration: string): string {
  const colon = declaration.indexOf(":");
  if (colon < 0) return declaration.trim().replace(HTML_WHITESPACE, " ");
  const property = declaration.slice(0, colon).trim();
  const value = declaration.slice(colon + 1).trim().replace(HTML_WHITESPACE, " ");
  return `${property.startsWith("--") ? property : property.toLowerCase()}:${value}`;
}

/** One attribute in canonical form, with its leading space, or null when it carries nothing (an empty class). */
function normalizeAttribute(name: string, value: string, rename: Rename): string | null {
  if (name === "class") {
    const tokens = [...new Set(value.split(HTML_WHITESPACE).filter(Boolean))].sort(compare);
    return tokens.length ? ` class=${quote(tokens.join(" "))}` : null;
  }
  if (name === "style") {
    const declarations = value.split(";").map(normalizeDeclaration).filter(Boolean);
    return declarations.length ? ` style=${quote(declarations.join(";"))}` : null;
  }
  if (BOOLEAN_ATTRIBUTES.has(name)) return ` ${name}`;
  if (name === "id") return ` id=${quote(rename(value))}`;
  if (name === "href" && value.startsWith("#")) return ` href=${quote(`#${rename(value.slice(1))}`)}`;
  if (ID_REFERENCES.has(name)) {
    return ` ${name}=${quote(value.split(HTML_WHITESPACE).filter(Boolean).map(rename).join(" "))}`;
  }
  return ` ${name}=${quote(value)}`;
}

/** The attributes that count: without the ignored ones, and, on an HTML <img>, in the image option's canonical form. */
function countedAttributes(element: Element, { ignoreAttribute, image }: NormalizeOptions): readonly AttributeEntry[] {
  const all = [...element.attributes].map((attribute) => ({ name: attribute.name, value: attribute.value }));
  const counted = ignoreAttribute ? all.filter(({ name }) => !ignoreAttribute(name)) : all;
  const isImg = element.namespaceURI === HTML_NAMESPACE && element.localName === "img";
  return image && isImg ? image(counted) : counted;
}

/** An element's attributes sorted by name, so that ids are renamed in the same order on both sides. */
function printAttributes(element: Element, printer: Printer): string {
  return [...countedAttributes(element, printer.options)]
    .sort((a, b) => compare(a.name, b.name))
    .map(({ name, value }) => normalizeAttribute(name, value, printer.rename))
    .filter((text): text is string => text !== null)
    .join("");
}

/** A node's children without comments, adjacent text merged (React and jsdom may split it differently). */
function childItems(parent: Node): Item[] {
  return [...parent.childNodes].reduce<Item[]>((items, node) => {
    if (isElement(node)) return [...items, { element: node }];
    if (node.nodeType !== TEXT_NODE && node.nodeType !== CDATA_SECTION_NODE) return items;
    const last = items.at(-1);
    const text = node.textContent ?? "";
    return last && "text" in last ? [...items.slice(0, -1), { text: last.text + text }] : [...items, { text }];
  }, []);
}

function printText(text: string, depth: number, topLevel: boolean): string[] {
  const collapsed = text.replace(HTML_WHITESPACE, " ");
  const kept = topLevel ? collapsed.trim() : collapsed;
  return kept === "" ? [] : [`${INDENT.repeat(depth)}${quote(kept)}`];
}

function printElement(element: Element, depth: number, printer: Printer): string[] {
  const indent = INDENT.repeat(depth);
  const name = element.localName;
  const open = `${indent}<${name}${printAttributes(element, printer)}>`;
  if (element.namespaceURI === HTML_NAMESPACE && VOID_ELEMENTS.has(name)) return [open];
  const children = printChildren(element, depth + 1, printer);
  return children.length ? [open, ...children, `${indent}</${name}>`] : [`${open}</${name}>`];
}

function printChildren(parent: Node, depth: number, printer: Printer): string[] {
  const topLevel = parent.nodeType === DOCUMENT_FRAGMENT_NODE;
  return childItems(parent).flatMap((item) =>
    "text" in item ? printText(item.text, depth, topLevel) : printElement(item.element, depth, printer),
  );
}

/** Markup in one canonical form, one node per line: elements as tags with sorted attributes, text as quoted strings. */
export function normalizeHtml(html: string, options: NormalizeOptions = {}): string {
  return printChildren(JSDOM.fragment(html), 0, { rename: idRenamer(options.generatedIds), options }).join("\n");
}

/**
 * The markup with `edit` applied to a parsed copy of it, printed back; the string passed in is left as it is. This is
 * how the system's markup is read in the site's wording (wording.ts) or changed in a documented way (site-markup.ts)
 * before it is compared.
 */
export function editMarkup(html: string, edit: (fragment: DocumentFragment) => void): string {
  const fragment = JSDOM.fragment(html);
  edit(fragment);
  const template = fragment.ownerDocument.createElement("template");
  template.content.append(fragment);
  return template.innerHTML;
}

function commonPrefixLength(a: readonly string[], b: readonly string[]): number {
  let length = 0;
  while (length < a.length && length < b.length && a[length] === b[length]) length += 1;
  return length;
}

/** A longest-common-subsequence line diff of a against b. */
function lcsDiff(a: readonly string[], b: readonly string[]): DiffLine[] {
  // lengths[i][j]: the length of the longest common subsequence of a[i..] and b[j..].
  const lengths = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ mark: " ", line: a[i] });
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && lengths[i + 1][j] >= lengths[i][j + 1])) {
      lines.push({ mark: "-", line: a[i] });
      i += 1;
    } else {
      lines.push({ mark: "+", line: b[j] });
      j += 1;
    }
  }
  return lines;
}

function diffLines(a: readonly string[], b: readonly string[]): DiffLine[] {
  const head = commonPrefixLength(a, b);
  const tail = commonPrefixLength(a.slice(head).reverse(), b.slice(head).reverse());
  const same = (line: string): DiffLine => ({ mark: " ", line });
  return [
    ...a.slice(0, head).map(same),
    ...lcsDiff(a.slice(head, a.length - tail), b.slice(head, b.length - tail)),
    ...a.slice(a.length - tail).map(same),
  ];
}

/** The changed lines with a few lines of context around each; a skipped stretch shows as one "…". */
function formatDiff(lines: readonly DiffLine[]): string {
  const changed = lines.map((line) => line.mark !== " ");
  const near = (index: number): boolean =>
    changed.slice(Math.max(0, index - DIFF_CONTEXT), index + DIFF_CONTEXT + 1).some(Boolean);
  return lines
    .map((line, index) => (near(index) ? `${line.mark} ${line.line}` : null))
    .filter((text, index, all) => text !== null || all[index - 1] !== null)
    .map((text) => text ?? "  …")
    .join("\n");
}

/** Throws, with a line diff of the normalised markup, unless the React markup has the system's structure. */
export function expectParity(systemHtml: string, reactHtml: string, options: NormalizeOptions = {}): void {
  const system = normalizeHtml(systemHtml, options);
  const react = normalizeHtml(reactHtml, options);
  if (system === react) return;
  throw new Error(
    `The React markup differs from the system's template (normalised; "-" the system's line, "+" React's):\n` +
      formatDiff(diffLines(system.split("\n"), react.split("\n"))),
  );
}
