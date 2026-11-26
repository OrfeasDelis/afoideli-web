// The original design package's component previews as markup. Some components have no template (Button, Logo) or
// document states no template call shows (Feedback's notices); their preview.html is then the reference. A preview is
// a page whose one inline script writes into #root with window.AfoiDeli, so it runs here as in the original: in its
// own jsdom window, after the package's bundle.js. The previews are written in Greek only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";
import { BUNDLE_JS } from "../fixtures/system-bundle.ts";

/** One state a preview documents: a .ad-state cell. */
export interface PreviewCell {
  /** The text of the nearest .ad-demo-title before the cell (the row), or "" when the preview has none. */
  readonly title: string;
  /** The cell's .ad-state__label. */
  readonly label: string;
  /** The cell's markup without its label. */
  readonly html: string;
}

const RENDERED = new Map<string, string>();

function previewFile(component: string): string {
  return join(VENDOR_DIR, "components", component, "preview.html");
}

function runPreview(component: string): string {
  const file = previewFile(component);
  const dom = new JSDOM(readFileSync(file, "utf8"), { runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.eval(readFileSync(BUNDLE_JS, "utf8"));
    for (const script of window.document.querySelectorAll("script:not([src])")) window.eval(script.textContent ?? "");
    const root = window.document.getElementById("root");
    if (!root) throw new Error(`${file} wrote no #root`);
    return root.innerHTML;
  } finally {
    dom.window.close();
  }
}

/** The markup a component's preview.html writes into #root, run once per component. */
export function renderPreview(component: string): string {
  const known = RENDERED.get(component);
  if (known !== undefined) return known;
  const html = runPreview(component);
  RENDERED.set(component, html);
  return html;
}

const ELEMENT_NODE = 1;
const textOf = (element: Element | null): string => (element?.textContent ?? "").trim();
const isElement = (node: Node): node is Element => node.nodeType === ELEMENT_NODE;

/** A cell as a PreviewCell: a copy of it without its label, so that the preview's own markup is left as it is. */
function cellOf(state: Element, title: string): PreviewCell {
  const copy = state.cloneNode(true);
  if (!isElement(copy)) throw new Error("A .ad-state cell did not copy as an element");
  const label = copy.querySelector(":scope > .ad-state__label");
  label?.remove();
  return { title, label: textOf(label), html: copy.innerHTML };
}

/** Every .ad-state cell of a component's preview, in order, with the row it sits in. */
export function previewCells(component: string): readonly PreviewCell[] {
  const nodes = [...JSDOM.fragment(renderPreview(component)).querySelectorAll(".ad-demo-title, .ad-state")];
  return nodes.reduce<{ readonly title: string; readonly cells: readonly PreviewCell[] }>(
    ({ title, cells }, node) =>
      node.classList.contains("ad-demo-title")
        ? { title: textOf(node), cells }
        : { title, cells: [...cells, cellOf(node, title)] },
    { title: "", cells: [] },
  ).cells;
}

/** The one cell with this label, in the row whose title starts with `row` when given; throws unless exactly one. */
export function previewCell(cells: readonly PreviewCell[], label: string, row = ""): PreviewCell {
  const found = cells.filter((cell) => cell.label === label && cell.title.startsWith(row));
  if (found.length !== 1) throw new Error(`${found.length} cells are labelled "${label}"${row ? ` in the row "${row}…"` : ""}`);
  return found[0];
}
