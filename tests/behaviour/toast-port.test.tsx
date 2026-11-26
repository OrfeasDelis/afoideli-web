// @vitest-environment jsdom
// The page's toast (components/ui/Toast) and the save toggle that raises it. Once a message arrives, the toast has the
// original design package's markup after the same click on the same item: tpl.toast filled by bundle.js's toast()
// with the check icon and «Προστέθηκε στη λίστα επιλογών: <name>» or «Αφαιρέθηκε…», inside the live region the site
// keeps on a wrapper that is always rendered (withToastRegion), since a region that appears together with its text is
// not reliably announced. It shows for 2.6 s, the region stays, and only `hidden` changes on the original's elements.
// No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { savedList, showToast, TOAST_DURATION_MS, toastStore, type SavedItem } from "@/components/ui/behaviour";
import { SaveToggle } from "@/components/ui/SaveButton";
import { Toast } from "@/components/ui/Toast";
import { expectComponentParity, LANGS, MESSAGES, systemSaveClick, withToastRegion } from "../parity/component-parity.ts";
import { renderClient } from "./render-client.tsx";
import { watchAttributes } from "./state-changes.ts";

const KORE: SavedItem = { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" };

function region(): HTMLElement {
  return screen.getByRole("status");
}

function toast(): HTMLElement {
  const element = region().querySelector<HTMLElement>(".ad-toast");
  if (element === null) throw new Error("the live region holds no .ad-toast");
  return element;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  act(() => {
    toastStore.hide();
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
  });
  vi.useRealTimers();
});

describe.each(LANGS)("the toast in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("shows the original design package's markup and words once an item is saved, as the package's own click leaves its toast", async () => {
    renderClient(
      <>
        <SaveToggle item={KORE} />
        <Toast />
      </>,
      { locale: lang },
    );
    await userEvent.click(screen.getByRole("button", { name: `${ds.save}: ${KORE.name}` }));
    expect(region()).toHaveTextContent(`${ds.addedToast}: ${KORE.name}`);
    expectComponentParity(withToastRegion(systemSaveClick(KORE, lang).toast), region().outerHTML);
  });

  it("says the item was removed after a second click, in the original design package's markup", async () => {
    renderClient(
      <>
        <SaveToggle item={KORE} />
        <Toast />
      </>,
      { locale: lang },
    );
    const toggle = screen.getByRole("button", { name: `${ds.save}: ${KORE.name}` });
    await userEvent.click(toggle);
    await userEvent.click(toggle);
    expect(region()).toHaveTextContent(`${ds.removedToast}: ${KORE.name}`);
    expect(region()).not.toHaveTextContent(ds.addedToast);
    expectComponentParity(withToastRegion(systemSaveClick(KORE, lang, 2).toast), region().outerHTML);
  });
});

describe("the page's toast", () => {
  it("keeps one polite live region, the same element before and after a message", () => {
    renderClient(<Toast />);
    const before = region();
    expect(before).toHaveAttribute("aria-live", "polite");
    act(() => showToast("[Test copy] message"));
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(region()).toBe(before);
  });

  it("shows a message for 2.6 s, then hides it through `hidden` alone, and the region stays", () => {
    vi.useFakeTimers();
    renderClient(<Toast />);
    const watch = watchAttributes(region());
    act(() => showToast("[Test copy] message"));
    expect(toast()).not.toHaveAttribute("hidden");
    expect(region()).toHaveTextContent("[Test copy] message");
    // Read once shown and once hidden: the fake clock runs both in one task, with no update between them.
    expect(watch.changed()).toEqual(["hidden"]);

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(toast()).not.toHaveAttribute("hidden");
    act(() => vi.advanceTimersByTime(1));
    expect(toast()).toHaveAttribute("hidden");
    expect(region()).not.toHaveAttribute("hidden");
    expect(watch.changed()).toEqual(["hidden"]);
  });

  it("writes each message as a new addition, so the same words twice are announced twice", () => {
    renderClient(<Toast />);
    act(() => showToast("[Test copy] same"));
    const first = toast().querySelector("span");
    act(() => showToast("[Test copy] same"));
    expect(toast().querySelector("span")).not.toBe(first);
    expect(toast().querySelectorAll("span")).toHaveLength(1);
  });
});
