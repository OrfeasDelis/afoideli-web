// The original design package's side of the range explorer: tpl.explorer mounted with its own behaviour, after a
// visitor's actions, to compare RangeExplorer with. The props adapter is
// components/ds-preview/demo/props/range-explorer.ts. No colour or font literal appears here: npm run verify scans
// tests too.
import { loadAfoiDeli } from "../component-parity.ts";

/** What a test does to the original's mounted explorer, through the DOM of the original's own window. */
export type ExplorerAction = (explorer: Element) => void;

/** The two radio groups: the colour swatches and the surface control. */
export type ExplorerGroup = "colour" | "surface";

const GROUP: Readonly<Record<ExplorerGroup, string>> = { colour: "[data-ad-swatches]", surface: "[data-ad-segmented]" };

function find<E extends Element>(root: Element, selector: string): E {
  const element = root.querySelector<E>(selector);
  if (element === null) throw new Error(`Nothing in the system's explorer matches ${selector}`);
  return element;
}

/**
 * Chooses an option of a group with a click, as bindRadios reads it. An arrow key chooses the radio it reaches the same
 * way (select()); bindRadios finds the radios by their layout, which jsdom does not compute, so tests click instead.
 */
export function choose(group: ExplorerGroup, value: string): ExplorerAction {
  return (explorer) => find<HTMLElement>(explorer, `${GROUP[group]} [data-value="${value}"]`).click();
}

/** Clicks the explorer's save button: the selection is saved, or removed again. */
export const save: ExplorerAction = (explorer) => find<HTMLElement>(explorer, "[data-ad-save]").click();

/** tpl.explorer(collection, options) mounted and initialised in a bundle.js window of its own, after the actions. */
export function mountedExplorer(args: readonly unknown[], actions: readonly ExplorerAction[] = []): string {
  const bundle = loadAfoiDeli();
  try {
    const html = bundle.api.tpl.explorer?.(...args);
    if (typeof html !== "string") throw new Error("AfoiDeli.tpl.explorer did not render markup");
    const host = bundle.document.createElement("div");
    bundle.document.body.append(host);
    bundle.api.mount(host, html);
    const explorer = find(host, ".ad-explorer");
    actions.forEach((act) => act(explorer));
    return explorer.outerHTML;
  } finally {
    bundle.close();
  }
}
