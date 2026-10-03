// The markup for step 1.5's fixed-overlay test (SITE_PLAN.md 3.9): the system's mobile navigation and saved list,
// open, and its toast as shown, all rendered by the vendored bundle.js in jsdom.
// Run it as its own process, `node tests/fixtures/overlay-fixture.ts`, which prints the markup.
// tests/e2e/global-styles.spec.ts does exactly that, because jsdom cannot be loaded inside a Playwright worker on
// Node 22.18: Playwright installs module.registerHooks, and with any such hooks Node fails jsdom's require() of an
// ES module ("request for './fallback/encoding.js' is not in cache").
import { pathToFileURL } from "node:url";
import { loadSystemBundle } from "./system-bundle.ts";

export function renderOverlayFixture(): string {
  const bundle = loadSystemBundle();
  try {
    const { api, document } = bundle;
    const message = api.i18n.el.addedToast;
    if (typeof message !== "string") throw new Error("AfoiDeli.i18n.el.addedToast is not a string");
    const holder = document.createElement("div");
    holder.innerHTML = api.tpl.toast();
    const toast = holder.querySelector<HTMLElement>("[data-ad-toast]");
    if (!toast) throw new Error("AfoiDeli.tpl.toast() rendered no [data-ad-toast] element");
    // tpl.toast() renders the toast empty and hidden; the system's toast(message) behaviour shows it like this.
    toast.innerHTML = `${api.icon("check")}<span>${api.esc(message)}</span>`;
    toast.hidden = false;
    return [
      api.tpl.mobileNav({ lang: "el", open: true }),
      api.tpl.shortlistDrawer({ lang: "el", open: true }),
      toast.outerHTML,
    ].join("");
  } finally {
    bundle.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(renderOverlayFixture());
}
