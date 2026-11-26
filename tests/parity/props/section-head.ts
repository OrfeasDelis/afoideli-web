// The original design package's section heads as SectionHead's props. The original has no template for the section
// head: its page recipes (AfoiDeli.pages.*) write it, through a private sectionHead(eyebrow, title, extra) for their
// sections and directly for their enquiry bands. Both are a stack holding the eyebrow, the h2.ad-h2 and what follows
// the heading. They are read here from the rendered recipes, in each language. The private helper is written out below
// as well, so that heads the recipes never render (the stress cases) can be compared; SectionHead.test.tsx checks it
// against every head the recipes do render.
import { JSDOM } from "jsdom";
import { createElement } from "react";
import type { SectionHeadProps } from "@/components/ui/SectionHead";
import { afoiDeli, renderTemplate, type Lang } from "../component-parity.ts";

/** The page recipes that hold section heads; the category recipe holds none. */
export const RECIPES = ["collection", "model", "kitchen"] as const;
export type Recipe = (typeof RECIPES)[number];

type PageRecipe = (options: { readonly lang: Lang }) => unknown;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function isPageRecipe(value: unknown): value is PageRecipe {
  return typeof value === "function";
}

/** A page recipe's markup in lang; throws when bundle.js lacks the recipe or it returns anything but markup. */
export function renderRecipe(recipe: Recipe, lang: Lang): string {
  const api: unknown = afoiDeli;
  const pages = isRecord(api) ? api.pages : undefined;
  const render = isRecord(pages) ? pages[recipe] : undefined;
  if (!isPageRecipe(render)) throw new Error(`AfoiDeli.pages.${recipe} is not defined by bundle.js`);
  const html = render({ lang });
  if (typeof html !== "string") throw new Error(`AfoiDeli.pages.${recipe} returned ${typeof html}, not markup`);
  return html;
}

/** A paragraph under the heading, as the recipes write it: its classes and its text. */
export interface Paragraph {
  readonly className: string;
  readonly text: string;
}

/** One section head as a recipe renders it. */
export interface SystemSectionHead {
  /** The stack's markup. */
  readonly html: string;
  /** Whether the stack carries the proof pages' inline spacing, as sectionHead() writes it; the enquiry bands' do not. */
  readonly spaced: boolean;
  readonly eyebrow: string;
  readonly title: string;
  /** What follows the heading. */
  readonly after: readonly Paragraph[];
  /** The same, as markup. */
  readonly afterHtml: string;
}

function paragraph(element: Element): Paragraph {
  if (element.localName !== "p" || element.children.length > 0) {
    throw new Error(`A section head holds more than plain paragraphs after its heading: ${element.outerHTML.slice(0, 120)}`);
  }
  return { className: element.className, text: element.textContent ?? "" };
}

/** Every section head in a recipe's markup: a stack whose first two children are the eyebrow and the h2.ad-h2. */
export function sectionHeads(html: string): readonly SystemSectionHead[] {
  return [...JSDOM.fragment(html).querySelectorAll("div.ad-stack")]
    .filter((stack) => stack.children[0]?.matches("p.ad-eyebrow") && stack.children[1]?.matches("h2.ad-h2"))
    .map((stack) => {
      const [eyebrow, title, ...after] = [...stack.children];
      return {
        html: stack.outerHTML,
        spaced: stack.hasAttribute("style"),
        eyebrow: eyebrow.textContent ?? "",
        title: title.textContent ?? "",
        after: after.map(paragraph),
        afterHtml: after.map((element) => element.outerHTML).join(""),
      };
    });
}

/** SectionHead's props for the same eyebrow, heading and paragraphs. */
export function sectionHeadProps(eyebrow: string, title: string, after: readonly Paragraph[] = []): SectionHeadProps {
  return {
    eyebrow,
    title,
    children: after.map(({ className, text }) => createElement("p", { key: text, className }, text)),
  };
}

/**
 * The page recipes' private sectionHead(eyebrow, title, extra), written out as bundle.js writes it, for heads the
 * recipes never render.
 */
export function systemSectionHead(eyebrow: string, title: string, extra = ""): string {
  return (
    '<div class="ad-stack" style="--ad-stack:12px;margin-bottom:32px">' +
    renderTemplate("eyebrow", eyebrow) +
    `<h2 class="ad-h2">${afoiDeli.esc(title)}</h2>${extra}</div>`
  );
}
