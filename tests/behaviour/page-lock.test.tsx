// @vitest-environment jsdom
// What a modal drawer does to the page behind it (components/ui/behaviour/page-lock.ts): it becomes inert and does not
// scroll. Live regions stay out of it, so that the toast and the filter count are still announced while a drawer is
// open; nothing outside .ad-page is touched; whatever was inert before stays inert. No colour or font literal appears
// here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { inertOutside, lockScroll } from "@/components/ui/behaviour/page-lock";

const PAGE = `
  <div class="ad-page" id="page">
    <header id="header">
      <a id="skip" href="#main">[test] skip</a>
      <button id="opener" type="button">[test] menu</button>
      <div id="drawer" role="dialog" aria-modal="true"><button id="inside" type="button">[test] close</button></div>
    </header>
    <main id="main">
      <div id="listhead">
        <p id="count" role="status" aria-live="polite"></p>
        <button id="chip" type="button">[test] chip</button>
      </div>
      <a id="link" href="/collections">[test] link</a>
      <section id="already" inert><a href="/brands">[test] inert before</a></section>
    </main>
    <div id="toast-region" role="status" aria-live="polite"><div class="ad-toast" hidden></div></div>
  </div>
  <div id="outside">[test] outside the page</div>`;

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`no #${id}`);
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
});

describe("inertOutside", () => {
  it("makes the page inert around the layer, but not the layer, its ancestors or live regions", () => {
    document.body.innerHTML = PAGE;
    const restore = inertOutside(byId("drawer"));

    for (const id of ["skip", "opener", "chip", "link", "already"]) expect(byId(id)).toHaveAttribute("inert");
    for (const id of ["page", "header", "drawer", "inside", "main", "listhead", "count", "toast-region", "outside"]) {
      expect(byId(id)).not.toHaveAttribute("inert");
    }

    restore();
    for (const id of ["skip", "opener", "chip", "link"]) expect(byId(id)).not.toHaveAttribute("inert");
    expect(byId("already")).toHaveAttribute("inert");
  });

  it("restores only once, however often it is asked", () => {
    document.body.innerHTML = PAGE;
    const restore = inertOutside(byId("drawer"));
    restore();
    byId("link").setAttribute("inert", "");
    restore();
    expect(byId("link")).toHaveAttribute("inert");
  });
});

describe("lockScroll", () => {
  it("stops the page scrolling while any lock is held, then restores the page's own setting", () => {
    document.documentElement.style.overflow = "auto";
    const first = lockScroll();
    const second = lockScroll();
    expect(document.documentElement.style.overflow).toBe("hidden");

    first();
    first();
    expect(document.documentElement.style.overflow).toBe("hidden");
    second();
    expect(document.documentElement.style.overflow).toBe("auto");
  });
});
