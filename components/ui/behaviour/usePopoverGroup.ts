"use client";
// A group of popovers, one open at a time: the FilterBar's facet popovers, and SiteHeader's products panel as the
// keyboard table of design-system/vendor/30-accessibility.md describes it. As in the original bundle.js, a button with
// aria-expanded and aria-controls opens its popover and closes the others (closePopovers); a click outside closes the
// open one; Escape closes it and returns focus to its button. The keyboard table adds that a click outside returns
// focus too: here it does when focus would otherwise be lost, and leaves it where the click put it when the click went
// to another control.
import { useEffect, useId, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { ariaFlag } from "@/components/ui/html";
import { useEscapeLayer } from "./escape-stack";

/** A click on one of these went to another control, which keeps the focus it took. */
const CONTROL = "a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]";

/** Spread on a popover's button (.ad-filterbtn). */
export interface PopoverButtonProps {
  readonly ref: RefObject<HTMLButtonElement | null> | undefined;
  readonly "aria-expanded": "true" | "false";
  readonly "aria-controls": string;
  readonly onClick: () => void;
}

/** Spread on the popover (.ad-popover). */
export interface PopoverProps {
  readonly ref: RefObject<HTMLDivElement | null> | undefined;
  readonly id: string;
  readonly hidden: boolean;
}

export interface PopoverGroup {
  /** The key of the open popover, or null. */
  readonly openKey: string | null;
  open(key: string): void;
  toggle(key: string): void;
  /** Closes the open popover, as its «Εμφάνιση» button does; focus inside it goes back to its button. */
  close(): void;
  /** Props for the button of the popover named `key`: a stable name made of letters, digits and hyphens. */
  buttonProps(key: string): PopoverButtonProps;
  popoverProps(key: string): PopoverProps;
}

/** Sends focus back to the popover's button when the popover held it or it has fallen back to the page. */
function returnFocus(button: HTMLElement | null, popover: HTMLElement | null): void {
  const active = document.activeElement;
  const lost = active === null || active === document.body || (popover !== null && popover.contains(active));
  if (lost) button?.focus();
}

/**
 * While the popover named `openKey` is open, a click outside it and its button closes it; focus goes back to the button
 * unless the click went to another control, which keeps the focus it took.
 */
function useOutsideClick(
  openKey: string | null,
  buttonRef: RefObject<HTMLElement | null>,
  popoverRef: RefObject<HTMLElement | null>,
  setOpenKey: Dispatch<SetStateAction<string | null>>,
): void {
  useEffect(() => {
    if (openKey === null) return undefined;
    const onClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (popoverRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      // Another popover's button may have opened its own popover in this click: only this one closes.
      setOpenKey((current) => (current === openKey ? null : current));
      if (target.closest(CONTROL) === null) returnFocus(buttonRef.current, popoverRef.current);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [openKey, buttonRef, popoverRef, setOpenKey]);
}

export function usePopoverGroup(): PopoverGroup {
  const groupId = useId();
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Attached to the open popover and its button only.
  const button = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);

  const toggle = (key: string): void => setOpenKey((current) => (current === key ? null : key));
  const close = (): void => {
    setOpenKey(null);
    returnFocus(button.current, popover.current);
  };

  useEscapeLayer({
    active: openKey !== null,
    ref: popover,
    onEscape: () => {
      setOpenKey(null);
      button.current?.focus();
    },
  });
  useOutsideClick(openKey, button, popover, setOpenKey);

  const popoverId = (key: string): string => `${groupId}-${key}`;
  return {
    openKey,
    open: (key) => setOpenKey(key),
    toggle,
    close,
    buttonProps: (key) => ({
      ref: key === openKey ? button : undefined,
      "aria-expanded": ariaFlag(key === openKey),
      "aria-controls": popoverId(key),
      onClick: () => toggle(key),
    }),
    popoverProps: (key) => ({
      ref: key === openKey ? popover : undefined,
      id: popoverId(key),
      hidden: key !== openKey,
    }),
  };
}
