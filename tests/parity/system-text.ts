// What the original design package shows, per language, so that messages/register.json can be checked against it: the
// text and attribute values of every template fixture, and what the bundle's behaviours write while the page is in use
// (the search hint, results and help, the form's messages, the gallery's announcement, the demo toast). Also the Greek
// strings written in the templates and behaviours, so that a string the register misses is found.
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { BUNDLE_JS } from "../fixtures/system-bundle.ts";
import { TEMPLATE_FIXTURES } from "./fixtures.ts";
import { loadAfoiDeli, renderTemplate, TEMPLATE_NAMES, type AfoiDeliApi, type Lang, type TemplateName } from "./harness.ts";

const GREEK = "\\u0370-\\u03ff\\u1f00-\\u1fff";
/** A run of text that starts with a Greek letter and stays inside one string literal (no quote, no tag). */
const GREEK_RUN = new RegExp(`[${GREEK}][${GREEK}\\w .,:;!?«»()\\u2013\\u2026%/\\u00b7-]*`, "g");
const GREEK_LETTER = new RegExp(`[${GREEK}]`);
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;
/** bundle.js marks its sections with banner comments such as "/* ====… TEMPLATES ====… *\/". */
const SECTIONS = ["TEMPLATES", "PAGE RECIPES", "BEHAVIOURS"] as const;

type ProbeWindow = NonNullable<Document["defaultView"]>;

interface Probe {
  readonly api: AfoiDeliApi;
  readonly document: Document;
  readonly window: ProbeWindow;
  /** Runs the timers the bundle has started, in order, as if their delays had passed. */
  flush(): void;
}

function required<T>(value: T | null | undefined, what: string): T {
  if (value == null) throw new Error(`The system's markup has no ${what}`);
  return value;
}

/** The text and the attribute values under a node: what a visitor reads and what assistive technology announces. */
function shownStrings(root: ParentNode & Node): string[] {
  const attributes = [...root.querySelectorAll("*")].flatMap((element) =>
    [...element.attributes].map((attribute) => attribute.value),
  );
  return [root.textContent ?? "", ...attributes];
}

/** Every template fixture of one language, as the original renders it. */
function renderedStrings(lang: Lang): string[] {
  return TEMPLATE_NAMES.flatMap((name) =>
    TEMPLATE_FIXTURES[name](lang).flatMap((call) => shownStrings(JSDOM.fragment(renderTemplate(name, ...call.args)))),
  );
}

/**
 * Runs a probe against bundle.js loaded in a jsdom window of its own, whose timers wait for flush() instead of real
 * time, then closes the window. The shared harness window is left untouched.
 */
function withProbe<T>(run: (probe: Probe) => T): T {
  const { api, document, close } = loadAfoiDeli();
  try {
    const window = required(document.defaultView, "jsdom window");
    const timers: (() => void)[] = [];
    Reflect.set(window, "setTimeout", (callback: () => void): number => timers.push(callback));
    Reflect.set(window, "clearTimeout", (): void => undefined);
    const flush = (): void => {
      for (let callback = timers.shift(); callback; callback = timers.shift()) callback();
    };
    return run({ api, document, window, flush });
  } finally {
    close();
  }
}

function render(probe: Probe, name: TemplateName, ...args: readonly unknown[]): string {
  const html = probe.api.tpl[name](...args);
  if (typeof html !== "string") throw new Error(`AfoiDeli.tpl.${name} returned ${typeof html}, not markup`);
  return html;
}

/** Puts markup alone on the probe's page and attaches the original's behaviour, as AfoiDeli.mount does in a preview. */
function mount(probe: Probe, html: string): HTMLElement {
  const host = probe.document.createElement("div");
  probe.document.body.replaceChildren(host);
  probe.api.mount(host, html);
  return host;
}

/** The search panel's hint, result groups, count, and the help shown when nothing matches. */
function searchStrings(probe: Probe, lang: Lang): string[] {
  const queries = ["", "kronos", lang === "en" ? "tiles" : "πλακακια", "Calacatta"];
  return queries.flatMap((query) => shownStrings(mount(probe, render(probe, "searchPanel", { lang, query }))));
}

/** The enquiry form's errors, its sending state and its demo results, with and without an attached product. */
function formStrings(probe: Probe, lang: Lang): string[] {
  const host = mount(probe, render(probe, "enquiryForm", { lang, type: "samples", context: ["Pierre Vive"] }));
  const form = required(host.querySelector("form"), "enquiry form");
  const input = (name: string): HTMLInputElement =>
    required(form.querySelector<HTMLInputElement>(`[name="${name}"]`), `field ${name}`);
  const submit = (): void => {
    form.dispatchEvent(new probe.window.Event("submit", { bubbles: true, cancelable: true }));
  };
  const steps: readonly (() => void)[] = [
    // The name is missing, the email malformed and the consent unticked: one message each.
    () => {
      input("email").value = "x@";
      submit();
    },
    // A valid submit: the button reads «Αποστολή…» until the bundle's timer runs.
    () => {
      input("name").value = "Probe";
      input("email").value = "probe@example.com";
      input("consent").checked = true;
      submit();
    },
    // The demo result, naming the attached product.
    () => probe.flush(),
    // The last attached product removed.
    () => required(host.querySelector<HTMLElement>("[data-ad-remove-context]"), "attached product").click(),
    // The demo result with nothing attached.
    () => {
      submit();
      probe.flush();
    },
  ];
  return steps.flatMap((step) => {
    step();
    return shownStrings(host);
  });
}

/** The gallery's announcement after stepping to the next image. */
function galleryStrings(probe: Probe, lang: Lang): string[] {
  const [call] = TEMPLATE_FIXTURES.gallery(lang);
  const host = mount(probe, render(probe, "gallery", ...call.args));
  required(host.querySelector<HTMLElement>("[data-ad-gallery-next]"), "next-image button").click();
  return shownStrings(host);
}

/** The toast that an enquiry action shows on a page without a form. */
function toastStrings(probe: Probe, lang: Lang): string[] {
  const [call] = TEMPLATE_FIXTURES.explorer(lang);
  const host = mount(probe, render(probe, "explorer", ...call.args) + render(probe, "toast"));
  required(host.querySelector<HTMLElement>("[data-ad-enquire]"), "enquiry action").click();
  return shownStrings(host);
}

function behaviourStrings(lang: Lang): string[] {
  return withProbe((probe) => [
    ...searchStrings(probe, lang),
    ...formStrings(probe, lang),
    ...galleryStrings(probe, lang),
    ...toastStrings(probe, lang),
  ]);
}

/** Everything the original shows in one language, from the template fixtures and from the behaviours, as one text. */
export function systemText(lang: Lang): string {
  return [...renderedStrings(lang), ...behaviourStrings(lang)].join("\n");
}

/**
 * The Greek strings written in the bundle's templates and behaviours, cut where the code inserts a number or a value
 * (%s). The dictionary, the demo data and the page recipes are left out: the dictionary is classified key by key, the
 * data is content, and the page recipes are the proof pages' own copy.
 */
export function greekStringsInTemplates(): string[] {
  const source = readFileSync(BUNDLE_JS, "utf8");
  const [templates, recipes, behaviours] = SECTIONS.map((name) => source.indexOf(`= ${name} =`));
  if (templates < 0 || recipes < templates || behaviours < recipes) {
    throw new Error(`${BUNDLE_JS}: the sections ${SECTIONS.join(", ")} were not found in that order`);
  }
  const code = (source.slice(templates, recipes) + source.slice(behaviours)).replace(BLOCK_COMMENT, "");
  const pieces = [...code.matchAll(GREEK_RUN)]
    .flatMap((match) => match[0].split(/\d+|%s/))
    .map((piece) => piece.trim())
    .filter((piece) => GREEK_LETTER.test(piece));
  return [...new Set(pieces)];
}
