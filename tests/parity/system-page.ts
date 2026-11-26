// The original design package's markup with its own behaviour, for comparing a React component's markup after a click,
// a key, a typed query or a prefill with the original's after the same action ("system" in these names is the
// original). A page is a window of its own with the original's bundle.js (loadAfoiDeli): the markup is mounted with
// AfoiDeli.mount inside an element that carries the page's language, as the proof pages set it (data-lang); the test
// acts on it as a visitor would and reads it back as markup; then the window is closed, with its timers and its saved
// list. bundle.js asks the layout which controls are drawn (visible(): offsetWidth, offsetHeight, getClientRects),
// which jsdom does not lay out, so the page draws every element except those under [hidden], as the original's
// stylesheet draws them inside .ad-page ([hidden] { display: none !important }).
import { loadAfoiDeli, type AfoiDeliApi, type Lang, type TemplateName } from "./harness.ts";

export type BundleWindow = Window & typeof globalThis;

/** Renders one of the original's templates in the page's own window, so that the ids it generates are the page's. */
export type SystemRender = (template: TemplateName, ...args: readonly unknown[]) => string;

/** What a page mounts: markup, or what a function renders in the page's own window with its AfoiDeli. */
export type SystemMarkup = string | ((render: SystemRender, api: AfoiDeliApi) => string);

/** Prepares the page's window before the markup is mounted: what its store holds, what jsdom does not implement. */
export type SystemPrepare = (api: AfoiDeliApi, window: BundleWindow) => void;

export interface SystemPage {
  readonly api: AfoiDeliApi;
  readonly window: BundleWindow;
  /** The element that holds the mounted markup. */
  readonly root: HTMLElement;
  /** The one element of the mounted markup that the selector finds; throws unless there is exactly one. */
  find(selector: string): HTMLElement;
  /** Clicks the one element the selector finds. */
  click(selector: string): void;
  /** Presses a key where focus is: a keydown that bubbles and can be cancelled, as a browser dispatches it. */
  press(key: string): void;
  /** The markup of the one element the selector finds, or, without a selector, of everything mounted. */
  markup(selector?: string): string;
  /** Closes the window, with its timers and its saved list. */
  close(): void;
}

/** Draws every element but those under [hidden]: one client rect each, so that bundle.js's visible() can read it. */
function drawUnlessHidden(window: BundleWindow): void {
  Object.defineProperty(window.Element.prototype, "getClientRects", {
    configurable: true,
    value(this: Element): readonly object[] {
      return this.closest("[hidden]") === null ? [{}] : [];
    },
  });
}

function windowOf(document: Document): BundleWindow {
  const window = document.defaultView;
  if (window === null) throw new Error("The bundle's document has no window");
  return window;
}

function pageIn(api: AfoiDeliApi, window: BundleWindow, root: HTMLElement, close: () => void): SystemPage {
  const find = (selector: string): HTMLElement => {
    const found = [...root.querySelectorAll(selector)];
    const [first] = found;
    if (found.length !== 1 || !(first instanceof window.HTMLElement)) {
      throw new Error(`${found.length} elements of the system's markup match ${selector}, not one`);
    }
    return first;
  };
  return {
    api,
    window,
    root,
    find,
    click: (selector) => find(selector).click(),
    press: (key) => {
      const target = window.document.activeElement ?? root;
      target.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    },
    markup: (selector) => (selector === undefined ? root.innerHTML : find(selector).outerHTML),
    close,
  };
}

/** The markup mounted with the original's behaviour in a new page whose language is lang. */
export function mountSystemPage(lang: Lang, markup: SystemMarkup, prepare?: SystemPrepare): SystemPage {
  const { api, document, close } = loadAfoiDeli();
  try {
    const window = windowOf(document);
    drawUnlessHidden(window);
    prepare?.(api, window);
    const render: SystemRender = (template, ...args) => {
      const html: unknown = api.tpl[template]?.(...args);
      if (typeof html !== "string") throw new Error(`AfoiDeli.tpl.${template} rendered no markup`);
      return html;
    };
    const root = document.createElement("div");
    root.setAttribute("data-lang", lang);
    document.body.append(root);
    api.mount(root, typeof markup === "string" ? markup : markup(render, api));
    return pageIn(api, window, root, close);
  } catch (error) {
    close();
    throw error;
  }
}

/** The original's markup after `act`, read from everything mounted; the page is closed before this returns. */
export function systemAfter(markup: SystemMarkup, lang: Lang, act: (page: SystemPage) => void): string {
  const page = mountSystemPage(lang, markup);
  try {
    act(page);
    return page.markup();
  } finally {
    page.close();
  }
}
