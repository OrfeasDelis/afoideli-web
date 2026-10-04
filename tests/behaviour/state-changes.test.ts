// @vitest-environment jsdom
// Step 1.9: the watch that the behaviour tests read state changes through (state-changes.ts). It reports an attribute
// whose value changed, was added or was removed anywhere under the watched element, including a change that is later
// undone; it does not report an attribute set again to the value it already had, as React sets an input's name and
// type again on every update (react-dom's updateInput), since nothing a visitor or bundle.css sees has changed. No
// colour or font literal appears here: npm run verify scans tests too.
import { afterEach, describe, expect, it } from "vitest";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

afterEach(() => {
  document.body.replaceChildren();
});

function page(): { readonly root: HTMLElement; readonly field: HTMLInputElement } {
  const root = document.createElement("div");
  const field = document.createElement("input");
  field.name = "email";
  field.type = "email";
  root.append(field);
  document.body.append(root);
  return { root, field };
}

describe("watchAttributes", () => {
  it("reports each attribute changed, added or removed under the element, sorted and once", () => {
    const { root, field } = page();
    const watch = watchAttributes(root);
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-invalid", "false");
    root.hidden = true;
    field.removeAttribute("name");
    expect(watch.changed()).toEqual(["aria-invalid", "hidden", "name"]);
    watch.disconnect();
  });

  it("reports a change that a later action undoes", async () => {
    const { root } = page();
    const watch = watchAttributes(root);
    root.setAttribute("aria-expanded", "true");
    await Promise.resolve();
    root.removeAttribute("aria-expanded");
    expect(watch.changed()).toEqual(["aria-expanded"]);
    watch.disconnect();
  });

  it("does not report an attribute set again to the value it has, as React rewrites an input's name and type", () => {
    const { root, field } = page();
    const watch = watchAttributes(root);
    field.setAttribute("name", "email");
    field.setAttribute("type", "email");
    expect(watch.changed()).toEqual([]);
    field.setAttribute("type", "text");
    expect(watch.changed()).toEqual(["type"]);
    watch.disconnect();
  });

  it("does not report a value that one update changes and restores, as React empties an input's name and sets it back", () => {
    const { root, field } = page();
    const watch = watchAttributes(root);
    field.name = "";
    field.name = "email";
    expect(watch.changed()).toEqual([]);
    watch.disconnect();
  });

  it("reads the changes made between two readings as well as those before the first", () => {
    const { root, field } = page();
    const watch = watchAttributes(root);
    field.setAttribute("aria-describedby", "email-error");
    expect(watch.changed()).toEqual(["aria-describedby"]);
    root.setAttribute("inert", "");
    expect(watch.changed()).toEqual(["aria-describedby", "inert"]);
    watch.disconnect();
  });
});

describe("isStateAttribute", () => {
  it("is true for hidden, aria-*, data-count and the hooks' tabindex and inert, and false otherwise", () => {
    expect(["hidden", "aria-pressed", "data-count", "tabindex", "inert"].every(isStateAttribute)).toBe(true);
    expect(["class", "style", "data-value", "name", "type", "src"].some(isStateAttribute)).toBe(false);
  });
});
