"use client";
// The toast: any control sends a message with showToast, and the page's one toast shows it for 2.6 s, inverse and at
// the bottom centre, as the original Feedback README and bundle.js's toast() do. The stylesheet animates .ad-toast as
// `hidden` comes off and sets every duration to 0 under reduced motion.
//
// The live region is a wrapper that is always rendered and never hidden, with .ad-toast inside it. The original
// templates put role="status" on .ad-toast itself, which is display: none until the message arrives; a region that
// enters the page together with its text is not reliably announced. Here the region exists, empty, before the first
// message, and the message arrives as an addition to it.
import { useSyncExternalStore } from "react";

/** How long a message shows (the original Feedback README). */
export const TOAST_DURATION_MS = 2600;

/** One message. A new message has a new id, so the same words twice are announced twice. */
export interface ToastMessage {
  readonly id: number;
  readonly text: string;
}

export interface ToastState {
  /** The latest message, kept after it is hidden; null before the first. */
  readonly message: ToastMessage | null;
  readonly visible: boolean;
}

export interface ToastStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): ToastState;
  /** Always the empty, hidden toast: no message is shown while the server renders. */
  getServerSnapshot(): ToastState;
  /** Shows the text for the full duration, in place of any message still showing. Empty text shows nothing. */
  show(text: string): void;
  hide(): void;
}

/** Spread on the always-present wrapper: the polite live region. */
export interface ToastRegionProps {
  readonly role: "status";
  readonly "aria-live": "polite";
}

/** Spread on .ad-toast. */
export interface ToastProps {
  readonly hidden: boolean;
}

export interface Toast extends ToastState {
  readonly regionProps: ToastRegionProps;
  readonly toastProps: ToastProps;
}

const HIDDEN: ToastState = Object.freeze({ message: null, visible: false });
const REGION_PROPS: ToastRegionProps = Object.freeze({ role: "status", "aria-live": "polite" });

export function createToastStore(duration: number = TOAST_DURATION_MS): ToastStore {
  let state = HIDDEN;
  let sent = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  const set = (next: ToastState): void => {
    state = next;
    for (const listener of listeners) listener();
  };

  const hide = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (state.visible) set({ ...state, visible: false });
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    getServerSnapshot: () => HIDDEN,
    show: (text) => {
      if (text === "") return;
      clearTimeout(timer);
      sent += 1;
      set({ message: { id: sent, text }, visible: true });
      timer = setTimeout(hide, duration);
    },
    hide,
  };
}

/** The page's toast. */
export const toastStore: ToastStore = createToastStore();

/** Sends a message to the page's toast, as the original bundle.js's toast(message) does. */
export function showToast(text: string): void {
  toastStore.show(text);
}

/** The toast's state and the props for its region and for .ad-toast. */
export function useToast(store: ToastStore = toastStore): Toast {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return { ...state, regionProps: REGION_PROPS, toastProps: { hidden: !state.visible } };
}
