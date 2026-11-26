"use client";
// Focus that waits for the render a change starts. The enquiry form's error summary and result take focus as they
// appear, and a removed item (an attached product's chip, a saved item) hands focus on to the one left: each target
// exists, or is shown, only once React has rendered the change, so the handler names the target and the focus moves
// after that render. Focus is never removed without a replacement (design-system/vendor/30-accessibility.md).
import { useEffect, useState } from "react";

/** Finds the element to focus, once the render is on the page; nothing to focus leaves focus where it is. */
export type FocusTarget = () => HTMLElement | null | undefined;

/** Returns a function that asks for focus on a target after the next render; the latest ask wins. */
export function useFocusAfterRender(): (target: FocusTarget) => void {
  const [request, setRequest] = useState<{ readonly target: FocusTarget } | null>(null);
  useEffect(() => {
    request?.target()?.focus();
  }, [request]);
  return (target) => setRequest({ target });
}

/**
 * Where focus goes from a list's removed item: the button now at the removed item's position, the one that took its
 * place, else the last button left; none when the list holds no button, and the caller names the next control.
 */
export function buttonAt(list: Element | null, index: number): HTMLButtonElement | undefined {
  const buttons = list === null ? [] : [...list.querySelectorAll("button")];
  return buttons[Math.min(index, buttons.length - 1)];
}
