// @vitest-environment jsdom
// Step 1.8: which controls a modal layer's focus trap counts (components/ui/behaviour/focus.ts). Tab reaches a
// control that can take focus, has no negative tabindex and is drawn: not disabled, not under [hidden] or [inert], and
// not visibility: hidden or collapse, set on it or inherited. A control that sets visibility: visible inside a hidden
// part is drawn, as in CSS. No colour or font literal appears here: npm run verify scans tests too.
import { afterEach, describe, expect, it } from "vitest";
import { isRendered, tabbables } from "@/components/ui/behaviour/focus";

const LAYER = `
  <div id="layer">
    <button id="scrim" type="button" tabindex="-1">[test] scrim</button>
    <button id="close" type="button">[test] close</button>
    <a id="link" href="/brands">[test] link</a>
    <a id="no-href">[test] anchor without an address</a>
    <input id="field" type="search">
    <input id="hidden-input" type="hidden">
    <button id="disabled" type="button" disabled>[test] disabled</button>
    <div id="region" tabindex="0">[test] focusable region</div>
    <div hidden><button id="in-hidden" type="button">[test] in a hidden part</button></div>
    <div inert><button id="in-inert" type="button">[test] in an inert part</button></div>
    <button id="invisible" type="button" style="visibility: hidden">[test] invisible</button>
    <button id="collapsed" type="button" style="visibility: collapse">[test] collapsed</button>
    <div style="visibility: hidden">
      <a id="inherits-hidden" href="/collections">[test] inherits hidden</a>
      <a id="visible-again" href="/products" style="visibility: visible">[test] visible again</a>
    </div>
  </div>`;

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`no #${id}`);
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("tabbables", () => {
  it("counts, in document order, only the controls Tab reaches and the visitor can see", () => {
    document.body.innerHTML = LAYER;
    expect(tabbables(byId("layer")).map((element) => element.id)).toEqual([
      "close",
      "link",
      "field",
      "region",
      "visible-again",
    ]);
  });
});

describe("isRendered", () => {
  it("is false for visibility: hidden or collapse, on the element or inherited, and true where it is visible", () => {
    document.body.innerHTML = LAYER;
    expect(isRendered(byId("invisible"))).toBe(false);
    expect(isRendered(byId("collapsed"))).toBe(false);
    expect(isRendered(byId("inherits-hidden"))).toBe(false);
    expect(isRendered(byId("visible-again"))).toBe(true);
    expect(isRendered(byId("close"))).toBe(true);
  });
});
