// @vitest-environment jsdom
// Step 1.10: what the previews' scripts do as they load (components/ds-preview/PreviewScripts.tsx), done once the page
// has mounted. PreviewClick clicks one control open, as the SiteHeader and FilterBar previews' scripts open the products
// panel and the «Χρήση» popover; PreviewSaved puts items in the saved list, as the CollectionCard and Shortlist
// previews' A.store.add calls do (SITE_PLAN.md 4.7, Throughout). The system's page starts each preview with an empty
// list; the site's list lasts while a visit moves between previews by their links, so each item takes the place of one
// saved under its id before (the explorer's «Loire · Noble» before the Shortlist's own «Loire · Noble · 120×280 cm …»),
// and what else was saved stays. next.config.ts turns React's Strict Mode on, so in
// development (next dev, where the route is on) React runs each effect a second time as the page mounts, before the
// first click's update has applied: the control must still be clicked once, or the second click closes what the first
// opened, and each item saved once. Every case runs as a production build mounts the page and as next dev does, under
// Strict Mode. No colour or font literal appears here: npm run verify scans this file too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAVED_LIST_KEY, savedList, useDisclosure, type SavedItem } from "@/components/ds/behaviour";
import { PreviewClick, PreviewSaved } from "@/components/ds-preview/PreviewScripts";
import { Boundary } from "../behaviour/error-boundary.tsx";

/** The two ways a page mounts: as a production build mounts it, and as next dev does, under Strict Mode. */
const MOUNTS = [
  ["a production build", (element: ReactElement): ReactElement => element],
  ["next dev, under Strict Mode", (element: ReactElement): ReactElement => <StrictMode>{element}</StrictMode>],
] as const;

/** The control the tests click, in the system's accordion markup. */
const CONTROL = ".ad-accordion__btn";

/** A disclosure (the system's accordion, on the 1.8 hook) that reports every click its button receives. */
function Accordion({ onClick, defaultOpen }: { readonly onClick: () => void; readonly defaultOpen?: boolean }): ReactElement {
  const { buttonProps, panelProps } = useDisclosure({ defaultOpen });
  const click = (): void => {
    onClick();
    buttonProps.onClick();
  };
  return (
    <div className="ad-accordion">
      <h3>
        <button type="button" className="ad-accordion__btn" {...buttonProps} onClick={click}>
          Χρήση
        </button>
      </h3>
      <div className="ad-accordion__panel" {...panelProps}>
        <p>[Test copy] Εξωτερικοί χώροι</p>
      </div>
    </div>
  );
}

/** Two items as a preview saves them, linking to "#" as the previews link. */
const ITEMS: readonly SavedItem[] = [
  { id: "test-collection", kind: "collection", name: "[Test] Kore", brand: "Kronos", href: "#" },
  { id: "test-selection", kind: "selection", name: "[Test] Loire Noble", brand: "Kronos", sel: "[Test] 120×280 cm", href: "#" },
];

function stored(): unknown {
  const text = window.localStorage.getItem(SAVED_LIST_KEY);
  return text === null ? null : JSON.parse(text);
}

/** Runs what the page has scheduled, as the browser does once the effects have run. */
function runScheduled(): void {
  act(() => {
    vi.runAllTimers();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
  });
  window.localStorage.clear();
});

describe.each(MOUNTS)("PreviewClick, as %s mounts the page", (_mount, mount) => {
  it("clicks the control once, and leaves it open", () => {
    const clicks = vi.fn();
    render(
      mount(
        <PreviewClick target={CONTROL}>
          <Accordion onClick={clicks} />
        </PreviewClick>,
      ),
    );
    runScheduled();
    expect(clicks).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Χρήση" })).toHaveAttribute("aria-expanded", "true");
  });

  it("leaves a control that is already expanded as it is", () => {
    const clicks = vi.fn();
    render(
      mount(
        <PreviewClick target={CONTROL}>
          <Accordion onClick={clicks} defaultOpen />
        </PreviewClick>,
      ),
    );
    runScheduled();
    expect(clicks).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Χρήση" })).toHaveAttribute("aria-expanded", "true");
  });

  it("leaves nothing scheduled, and clicks nothing, once the page has gone before the click was due", () => {
    const clicks = vi.fn();
    const { unmount } = render(
      mount(
        <PreviewClick target={CONTROL}>
          <Accordion onClick={clicks} />
        </PreviewClick>,
      ),
    );
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    runScheduled();
    expect(clicks).not.toHaveBeenCalled();
  });

  it("refuses a selector that names no control of its children, naming the selector", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      render(
        mount(
          <Boundary>
            <PreviewClick target=".ad-none">
              <Accordion onClick={vi.fn()} />
            </PreviewClick>
          </Boundary>,
        ),
      );
      expect(screen.getByRole("alert")).toHaveTextContent("The preview has no control at .ad-none to click");
    } finally {
      silence.mockRestore();
    }
  });
});

describe.each(MOUNTS)("PreviewSaved, as %s mounts the page", (_mount, mount) => {
  it("saves each item once, in order, and renders nothing", () => {
    const { container } = render(mount(<PreviewSaved items={ITEMS} />));
    runScheduled();
    expect(container).toBeEmptyDOMElement();
    expect(savedList.getSnapshot()).toEqual(ITEMS);
    expect(stored()).toEqual(ITEMS);
  });

  it("puts each item in place of one saved under its id earlier in the visit, and keeps what else was saved", () => {
    const other: SavedItem = { id: "test-other", kind: "model", name: "[Test] Highline", brand: "Kronos", href: "#" };
    const earlier: SavedItem = { ...ITEMS[1], sel: "[Test] Loire · Noble" };
    act(() => {
      savedList.add(other);
      savedList.add(earlier);
    });
    render(mount(<PreviewSaved items={ITEMS} />));
    runScheduled();
    expect(savedList.getSnapshot()).toEqual([other, ...ITEMS]);
    expect(stored()).toEqual([other, ...ITEMS]);
  });
});
