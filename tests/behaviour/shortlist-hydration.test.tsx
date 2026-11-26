// @vitest-environment jsdom
// The saved-list drawer on a page load. The server renders the list empty and its count at 0, since the saved list is
// the browser's, read from storage only after the page loads (components/ui/behaviour/saved-list.ts); hydration finds
// that markup, then the list is read and the drawer shows the saved item, with no hydration mismatch. A file of its
// own: the page's saved list is read once per page, so this test needs a list that no other test has read. No colour
// or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SAVED_LIST_KEY, type SavedItem } from "@/components/ui/behaviour";
import { Shortlist } from "@/components/ui/Shortlist";
import { MESSAGES, TestIntlProvider } from "../parity/render-react.tsx";

const KORE: SavedItem = { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" };

describe("a page load", () => {
  it("renders the list empty and the count at 0, then shows what storage holds, without a mismatch", async () => {
    const { ds } = MESSAGES.el;
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([KORE]));
    const page = (
      <TestIntlProvider locale="el">
        <Shortlist id="saved-list" enquiryHref="/contact#enquiry" inline open />
      </TestIntlProvider>
    );
    const html = renderToString(page);
    expect(html).toContain(ds.listEmpty);
    expect(html).toContain('data-count="0"');

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(container.querySelector(".ad-drawer__head [data-count]")).toHaveAttribute("data-count", "1");
    expect(container.querySelector(".ad-shortlist__item")).toHaveTextContent(KORE.name);
    expect(container).not.toHaveTextContent(ds.listEmpty);
    expect(recoverable).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });
});
