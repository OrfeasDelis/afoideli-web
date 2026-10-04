// How a control of the preview route says that it does nothing on its page (step 1.10; CLAUDE.md, section 4: every
// control works or states its limitation next to it; SITE_PLAN.md 4.7). A sentence in the part of the page that holds
// the control, or in the part right after it, quotes one of the control's names in guillemets, «name», and ends "so
// here it does nothing." or "so here they do nothing.", as the Downloads caption says it. A part is a child of <main>,
// or, outside <main>, a child of the page's .ad-page (the overlays fixture's header and drawers). A control's names are
// what a caption may quote it by: its aria-label; the text it shows, without what is only read aloud (.ad-sr), whole
// and one text at a time (a swatch shows its name, then its note); and the same of a native checkbox's or radio's
// label. controlStatement holds everything it uses, so that the end-to-end test can run it in the browser, where
// Playwright serialises it (tests/e2e/ds-preview-controls.spec.ts), and the unit test in jsdom
// (tests/app/ds-preview-captions.test.tsx). No colour or font literal appears here: npm run verify scans this file too.

export interface ControlStatement {
  /** What a caption may quote the control by, each once: its aria-label, then what it and its label show. */
  readonly names: readonly string[];
  /** The names that a sentence next to the control quotes while saying that here it does nothing. */
  readonly quoted: readonly string[];
}

/** What a caption may quote the control by, and which of those names a sentence next to it says do nothing here. */
export function controlStatement(control: Element): ControlStatement {
  const ELEMENT_NODE = 1;
  const TEXT_NODE = 3;
  const DOES_NOTHING = /\bso here (?:it does|they do) nothing\.$/;
  const collapsed = (text: string): string => text.replace(/[ \t\r\n]+/g, " ").trim();

  /** The node's shown text, without .ad-sr; the text of each of its text nodes is added to `texts`. */
  function shown(node: Node, texts: string[]): string {
    if (node.nodeType === TEXT_NODE) {
      const text = node.textContent ?? "";
      texts.push(text);
      return text;
    }
    if (node.nodeType !== ELEMENT_NODE || (node as Element).classList.contains("ad-sr")) return "";
    return [...node.childNodes].map((child) => shown(child, texts)).join("");
  }

  /** What an element shows: its whole text, then each of its texts. */
  function shownNames(element: Element): readonly string[] {
    const texts: string[] = [];
    const whole = shown(element, texts);
    return [whole, ...texts];
  }

  /** The part of the page that holds an element: the child of <main>, or of the page's .ad-page, it sits in. */
  function partOf(element: Element): Element {
    const parent = element.parentElement;
    if (parent === null || parent.tagName === "MAIN" || parent.parentElement?.tagName === "BODY") return element;
    return partOf(parent);
  }

  /** The sentences of the paragraphs in a part of the page. */
  function sentencesIn(part: Element): readonly string[] {
    const paragraphs = part.tagName === "P" ? [part] : [...part.querySelectorAll("p")];
    return paragraphs.flatMap((paragraph) => collapsed(paragraph.textContent ?? "").split(/(?<=\.) +/));
  }

  const labels = control.tagName === "INPUT" ? [...((control as HTMLInputElement).labels ?? [])] : [];
  const names = [control.getAttribute("aria-label") ?? "", ...shownNames(control), ...labels.flatMap(shownNames)]
    .map(collapsed)
    .filter((name, index, all) => name !== "" && all.indexOf(name) === index);
  const part = partOf(control);
  const next = part.nextElementSibling;
  const sentences = [part, ...(next === null ? [] : [next])].flatMap(sentencesIn).filter((sentence) => DOES_NOTHING.test(sentence));
  return { names, quoted: names.filter((name) => sentences.some((sentence) => sentence.includes(`«${name}»`))) };
}
