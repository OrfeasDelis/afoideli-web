// @vitest-environment jsdom
// The save toggle and the saved list's count on a page load. The server renders them unsaved and at 0, since the
// saved list is the browser's, read from storage only after the page loads (components/ui/behaviour/saved-list.ts);
// hydration finds that markup, then the list is read and each toggle and count shows it, with no hydration mismatch.
// A file of its own: the page's saved list is read once per page, so this test needs a list that no other test has
// read. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SAVED_LIST_KEY, type SavedItem } from "@/components/ui/behaviour";
import { SavedCount } from "@/components/ui/SavedCount";
import { SaveToggle } from "@/components/ui/SaveButton";
import { MESSAGES, TestIntlProvider } from "../parity/render-react.tsx";

const KORE: SavedItem = { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" };

describe("a page load", () => {
  it("renders the toggle unsaved and the count at 0, then shows what storage holds, without a mismatch", async () => {
    const { ds } = MESSAGES.el;
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([KORE]));
    const page = (
      <TestIntlProvider locale="el">
        <SavedCount className="ad-count" />
        <SaveToggle item={KORE} />
      </TestIntlProvider>
    );
    const html = renderToString(page);
    expect(html).toContain('data-count="0"');
    expect(html).toContain('aria-pressed="false"');

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(container.querySelector(".ad-count")).toHaveAttribute("data-count", "1");
    expect(container.querySelector(".ad-savebtn")).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector(".ad-savebtn")).toHaveAccessibleName(`${ds.removeFrom}: ${KORE.name}`);
    expect(recoverable).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });
});
