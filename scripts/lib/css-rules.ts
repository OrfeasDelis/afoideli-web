// A stylesheet's rules, read with their places in its text, and the rules no element of the site can carry left out (round
// 17, wave 8b, RD-09: npm run floor-bath:build emits only the Floor + Bath rules the site can use). Pure, no dependency.
//
// A selector needs the classes it names outside :not(), and one alternative of each :is(), :where(), :has() and
// :matches(); its states (:hover, :focus-visible, [open], …), elements, ids and attributes need nothing, so a rule that
// waits for a state the page reaches later stays. A rule stays when one of its selectors can match; every rule that stays
// is kept as it is written, in its order, so the cascade among them is the one the vendored files give. An at-rule that
// holds rules (@media, @supports, @container, @layer) is kept with the rules it keeps and dropped when it keeps none; every
// other at-rule (@keyframes, @page, @import, …), every :root block and every comment is kept whole.

/** The class names the site can write: whole names, and prefixes a template completes (`fb-tile-slab--${status}`). */
export interface ClassNames {
  readonly names: ReadonlySet<string>;
  readonly prefixes: readonly string[];
}

export interface RuleNode {
  readonly kind: "rule";
  readonly selector: string;
  /** Where the rule's text starts and ends (exclusive), from its selector to its closing brace. */
  readonly start: number;
  readonly end: number;
}

export interface AtNode {
  readonly kind: "at";
  /** The at-rule's name and condition, `@media (max-width:760px)`. */
  readonly prelude: string;
  /** The rules inside an at-rule that holds rules; none for any other at-rule, which is kept whole. */
  readonly children: readonly CssNode[];
  readonly holdsRules: boolean;
  readonly start: number;
  readonly end: number;
}

export type CssNode = RuleNode | AtNode;

/** The at-rules whose block holds style rules, which the pruner reads into. */
const RULE_HOLDERS: ReadonlySet<string> = new Set(["@media", "@supports", "@container", "@layer", "@document"]);
/** The functional pseudo-classes that need one of their alternatives. */
const ANY_OF: ReadonlySet<string> = new Set(["is", "where", "has", "matches", "-webkit-any"]);

/** The text with each comment replaced by as many spaces (its line breaks kept), so that every place stays where it was. */
function blankComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//gu, (comment) => comment.replace(/[^\n]/gu, " "));
}

/** The index of the first `{` or `;` at depth 0 from `from`, outside strings and brackets; `end` when there is none. */
function preludeEnd(css: string, from: number, end: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let at = from; at < end; at += 1) {
    const ch = css[at];
    if (quote !== null) {
      if (ch === "\\") at += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (depth === 0 && (ch === "{" || ch === ";")) return at;
  }
  return end;
}

/** The index just after the `}` that closes the block opened at `open`. */
function blockEnd(css: string, open: number, end: number): number {
  let depth = 1;
  let quote: string | null = null;
  let at = open + 1;
  for (; at < end && depth > 0; at += 1) {
    const ch = css[at];
    if (quote !== null) {
      if (ch === "\\") at += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
  }
  return at;
}

function readNodes(css: string, from: number, end: number): readonly CssNode[] {
  const nodes: CssNode[] = [];
  let at = from;
  while (at < end) {
    while (at < end && /[\s;]/u.test(css[at] ?? "")) at += 1;
    if (at >= end) break;
    const stop = preludeEnd(css, at, end);
    const prelude = css.slice(at, stop).trim();
    if (stop >= end || css[stop] === ";") {
      // A statement (@import, @charset) or a stray declaration: not a rule, nothing to prune.
      at = stop + 1;
      continue;
    }
    const close = blockEnd(css, stop, end);
    if (prelude.startsWith("@")) {
      const name = (prelude.split(/[\s(]/u)[0] ?? "").toLowerCase();
      const holdsRules = RULE_HOLDERS.has(name);
      nodes.push({ kind: "at", prelude, children: holdsRules ? readNodes(css, stop + 1, close - 1) : [], holdsRules, start: at, end: close });
    } else {
      nodes.push({ kind: "rule", selector: prelude, start: at, end: close });
    }
    at = close;
  }
  return nodes;
}

/** A stylesheet's rules and at-rules, in order, with their places in its text; comments are read past. */
export function parseCss(css: string): readonly CssNode[] {
  return readNodes(blankComments(css), 0, css.length);
}

/** A selector list's selectors: split at its own commas, never at one inside a function, an attribute or a string. */
export function splitSelectors(list: string): readonly string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (const ch of list) {
    if (quote !== null) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter((part) => part !== "");
}

/** The classes a selector needs outside any function, and the alternatives of each function that needs one of them. */
function needs(selector: string): { readonly classes: readonly string[]; readonly groups: readonly (readonly string[])[] } {
  const classes: string[] = [];
  const groups: (readonly string[])[] = [];
  let at = 0;
  while (at < selector.length) {
    const ch = selector[at];
    if (ch === "[") {
      const close = selector.indexOf("]", at);
      at = close === -1 ? selector.length : close + 1;
    } else if (ch === '"' || ch === "'") {
      const close = selector.indexOf(ch, at + 1);
      at = close === -1 ? selector.length : close + 1;
    } else if (ch === ".") {
      const name = /^\.((?:\\.|[-_a-zA-Z0-9])+)/u.exec(selector.slice(at));
      if (name === null) at += 1;
      else {
        classes.push((name[1] ?? "").replace(/\\(.)/gu, "$1"));
        at += name[0].length;
      }
    } else if (ch === ":") {
      const pseudo = /^::?([-a-zA-Z]+)/u.exec(selector.slice(at));
      const name = (pseudo?.[1] ?? "").toLowerCase();
      at += pseudo === null ? 1 : pseudo[0].length;
      if (selector[at] === "(") {
        let depth = 1;
        let close = at + 1;
        for (; close < selector.length && depth > 0; close += 1) {
          if (selector[close] === "(") depth += 1;
          else if (selector[close] === ")") depth -= 1;
        }
        if (ANY_OF.has(name)) groups.push(splitSelectors(selector.slice(at + 1, close - 1)));
        at = close;
      }
    } else at += 1;
  }
  return { classes, groups };
}

const isWritten = (name: string, classes: ClassNames): boolean => classes.names.has(name) || classes.prefixes.some((prefix) => name.startsWith(prefix));

/** Whether an element the site writes can match the selector: every class it needs is one the site can write. */
export function selectorCanMatch(selector: string, classes: ClassNames): boolean {
  const { classes: needed, groups } = needs(selector);
  return needed.every((name) => isWritten(name, classes)) && groups.every((group) => group.some((alternative) => selectorCanMatch(alternative.replace(/^[\s>+~]+/u, ""), classes)));
}

interface Cut {
  readonly start: number;
  readonly end: number;
}

/** The places to cut: each rule no selector of which can match, and each rule-holding at-rule left with none. */
function cuts(nodes: readonly CssNode[], classes: ClassNames, tally: { removed: number; kept: number }): { readonly cuts: readonly Cut[]; readonly kept: number } {
  const out: Cut[] = [];
  let keptHere = 0;
  for (const node of nodes) {
    if (node.kind === "rule") {
      if (splitSelectors(node.selector).some((selector) => selectorCanMatch(selector, classes))) {
        tally.kept += 1;
        keptHere += 1;
      } else {
        tally.removed += 1;
        out.push({ start: node.start, end: node.end });
      }
    } else if (node.holdsRules) {
      const inner = cuts(node.children, classes, tally);
      if (inner.kept === 0) out.push({ start: node.start, end: node.end });
      else {
        out.push(...inner.cuts);
        keptHere += 1;
      }
    } else keptHere += 1;
  }
  return { cuts: out, kept: keptHere };
}

export interface Pruned {
  readonly css: string;
  /** The style rules left out, and those kept (at-rules not counted). */
  readonly removed: number;
  readonly kept: number;
}

/**
 * The stylesheet without the rules no element of the site can carry. A rule that stood on lines of its own takes them with
 * it (the indentation before it and the line break after it); a rule beside others on one line leaves them as they were.
 */
export function pruneCss(css: string, classes: ClassNames): Pruned {
  const tally = { removed: 0, kept: 0 };
  const places = [...cuts(parseCss(css), classes, tally).cuts].sort((a, b) => b.start - a.start);
  let out = css;
  for (const place of places) {
    let { start, end } = place;
    const lineStart = out.lastIndexOf("\n", start - 1) + 1;
    if (out.slice(lineStart, start).trim() === "" && (end === out.length || out[end] === "\n")) {
      start = lineStart;
      if (out[end] === "\n") end += 1;
    }
    out = out.slice(0, start) + out.slice(end);
  }
  return { css: out, removed: tally.removed, kept: tally.kept };
}
