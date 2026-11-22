// Round 17, wave 8b (RD-09): the reader and pruner behind npm run floor-bath:build. A stylesheet is read into its rules and
// at-rules with their places in the text; a selector needs the classes it names outside :not(), and one alternative of each
// :is(), :where(), :has() or :matches(); a rule stays when one of its selectors can match an element of the site, and the
// text of every rule that stays is kept as it was, in its order, the at-rules left empty dropped with the rules they held.
import { describe, expect, it } from "vitest";
import { parseCss, pruneCss, selectorCanMatch, splitSelectors, type ClassNames } from "../../scripts/lib/css-rules.ts";

const classes = (names: readonly string[], prefixes: readonly string[] = []): ClassNames => ({ names: new Set(names), prefixes });
const live = classes(["header", "menu-panel", "open", "logo", "crumb"], ["fb-tile--"]);

describe("splitSelectors", () => {
  it("splits a list at its own commas, not at those inside a function or an attribute", () => {
    expect(splitSelectors(".a, .b:is(.c, .d) > p,[data-x=\"1,2\"] .e")).toEqual([".a", ".b:is(.c, .d) > p", "[data-x=\"1,2\"] .e"]);
  });
});

describe("selectorCanMatch", () => {
  it("needs every class a selector names, its states and pseudo-elements set aside", () => {
    expect(selectorCanMatch(".header .logo:hover::after", live)).toBe(true);
    expect(selectorCanMatch(".header .journal", live)).toBe(false);
    expect(selectorCanMatch("body", live)).toBe(true);
    expect(selectorCanMatch("a[href^=\"tel:\"]", live)).toBe(true);
  });

  it("does not need what :not() names, and needs one alternative of :is(), :where() and :has()", () => {
    expect(selectorCanMatch(".header:not(.journal)", live)).toBe(true);
    expect(selectorCanMatch(".header :is(.journal, .crumb)", live)).toBe(true);
    expect(selectorCanMatch(".header :where(.journal, .stepper)", live)).toBe(false);
    expect(selectorCanMatch(".menu-panel:has(> .journal)", live)).toBe(false);
    expect(selectorCanMatch(".menu-panel.open:has(.logo)", live)).toBe(true);
  });

  it("counts a class a template builds from a prefix the code writes", () => {
    expect(selectorCanMatch(".fb-tile--documented", live)).toBe(true);
    expect(selectorCanMatch(".fb-tile", live)).toBe(false);
  });

  it("reads escaped characters in a class name", () => {
    expect(selectorCanMatch(".md\\:open", classes(["md:open"]))).toBe(true);
  });
});

describe("parseCss", () => {
  it("reads rules and at-rules with their places, past comments and strings that hold braces", () => {
    const css = `/* a { } */\n.a{content:"}"}\n@media (max-width:760px){.b{x:1}.c{y:2}}\n@import url(x.css);\n:root{--x:1}`;
    const nodes = parseCss(css);
    expect(nodes.map((node) => (node.kind === "rule" ? node.selector : node.prelude))).toEqual([".a", "@media (max-width:760px)", ":root"]);
    const media = nodes[1];
    expect(media?.kind === "at" ? media.children.map((child) => (child.kind === "rule" ? child.selector : "")) : []).toEqual([".b", ".c"]);
    const first = nodes[0];
    expect(first === undefined ? "" : css.slice(first.start, first.end)).toBe(`.a{content:"}"}`);
  });
});

describe("pruneCss", () => {
  it("leaves out the rules no element of the site can carry, keeping every other rule as written, in its order", () => {
    const css = ".header{a:1}\n.journal{b:2}\n.logo,.stepper{c:3}\n.crumb{d:4}\n";
    const { css: out, removed, kept } = pruneCss(css, live);
    expect(out).toBe(".header{a:1}\n.logo,.stepper{c:3}\n.crumb{d:4}\n");
    expect([removed, kept]).toEqual([1, 3]);
  });

  it("drops an at-rule left empty, and keeps one that still holds a rule, with the rules it keeps", () => {
    const css = "@media (max-width:760px){.journal{a:1}.stepper{b:2}}@media (max-width:1050px){.journal{a:1}.header{b:2}}";
    expect(pruneCss(css, live).css).toBe("@media (max-width:1050px){.header{b:2}}");
  });

  it("keeps :root, element rules, keyframes and every other at-rule that holds no rules, and every comment", () => {
    const css = "/* tokens */:root{--x:1}body{margin:0}@keyframes fade{from{opacity:0}to{opacity:1}}@page{margin:0}.journal{a:1}/* end */";
    expect(pruneCss(css, live).css).toBe("/* tokens */:root{--x:1}body{margin:0}@keyframes fade{from{opacity:0}to{opacity:1}}@page{margin:0}/* end */");
  });

  it("takes out the line of a rule that stood on a line of its own", () => {
    expect(pruneCss("  .header{a:1}\n  .journal {\n    b: 2;\n  }\n  .logo{c:3}\n", live).css).toBe("  .header{a:1}\n  .logo{c:3}\n");
  });
});
