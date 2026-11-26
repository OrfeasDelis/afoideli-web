// @vitest-environment jsdom
// The toast's behaviour (components/ui/behaviour/toast.ts), as the original design package's Feedback README describes
// the toast (inverse, bottom-centre, role="status", 2.6 s) and its bundle.js toast() shows it. The polite live region
// is rendered, empty, before any message, so that the first announcement is not lost; the message is written into that
// same region; .ad-toast inside it shows for 2.6 s and is hidden again through `hidden`. No colour or font literal
// appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createToastStore,
  showToast,
  TOAST_DURATION_MS,
  useToast,
  type ToastStore,
} from "@/components/ui/behaviour";

/** The toast as components/ui/Toast renders it: the region, then the original's .ad-toast, then the message. */
function Toast({ store }: { readonly store?: ToastStore }): ReactElement {
  const { regionProps, toastProps, message } = useToast(store);
  return (
    <div {...regionProps}>
      <div className="ad-toast" {...toastProps}>
        {message === null ? null : <span key={message.id}>{message.text}</span>}
      </div>
    </div>
  );
}

function region(): HTMLElement {
  return screen.getByRole("status");
}

function toast(): HTMLElement {
  const element = region().querySelector<HTMLElement>(".ad-toast");
  if (element === null) throw new Error("the region holds no .ad-toast");
  return element;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the toast", () => {
  it("renders one polite live region, empty, before any message", () => {
    render(<Toast store={createToastStore()} />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(region()).toHaveAttribute("aria-live", "polite");
    expect(region()).not.toHaveAttribute("hidden");
    expect(region()).toHaveTextContent("");
    expect(toast()).toHaveAttribute("hidden");
    expect(toast()).toBeEmptyDOMElement();
  });

  it("writes a message into that same region and shows the toast", () => {
    const store = createToastStore();
    render(<Toast store={store} />);
    const before = region();

    act(() => store.show("Προστέθηκε στη λίστα επιλογών: Pierre Vive"));
    expect(region()).toBe(before);
    expect(region()).toHaveTextContent("Προστέθηκε στη λίστα επιλογών: Pierre Vive");
    expect(toast()).not.toHaveAttribute("hidden");
    expect(region()).not.toHaveAttribute("hidden");
  });

  it("hides the toast again after 2.6 s, and the region stays", () => {
    const store = createToastStore();
    render(<Toast store={store} />);
    act(() => store.show("[Test copy] message"));

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(toast()).not.toHaveAttribute("hidden");
    act(() => vi.advanceTimersByTime(1));
    expect(toast()).toHaveAttribute("hidden");
    expect(region()).not.toHaveAttribute("hidden");
    expect(TOAST_DURATION_MS).toBe(2600);
  });

  it("replaces a message with a newer one and shows the newer one for the full 2.6 s", () => {
    const store = createToastStore();
    render(<Toast store={store} />);
    act(() => store.show("[Test copy] first"));
    act(() => vi.advanceTimersByTime(2000));
    act(() => store.show("[Test copy] second"));
    expect(region()).toHaveTextContent("[Test copy] second");
    expect(region()).not.toHaveTextContent("[Test copy] first");

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(toast()).not.toHaveAttribute("hidden");
    act(() => vi.advanceTimersByTime(1));
    expect(toast()).toHaveAttribute("hidden");
  });

  it("treats the same text again as a new message, so that it is announced again", () => {
    const store = createToastStore();
    render(<Toast store={store} />);
    act(() => store.show("[Test copy] same"));
    const first = toast().firstElementChild;
    act(() => store.show("[Test copy] same"));
    expect(toast().firstElementChild).not.toBe(first);
    expect(toast()).toHaveTextContent("[Test copy] same");
  });

  it("shows what showToast sends from anywhere on the page", () => {
    render(<Toast />);
    act(() => showToast("[Test copy] from a save button"));
    expect(region()).toHaveTextContent("[Test copy] from a save button");
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));
    expect(toast()).toHaveAttribute("hidden");
  });

  it("renders the empty region and the hidden toast on the server", () => {
    const store = createToastStore();
    store.show("[Test copy] never on the server");
    const html = renderToString(<Toast store={store} />);
    expect(html).toBe('<div role="status" aria-live="polite"><div class="ad-toast" hidden=""></div></div>');
  });
});
