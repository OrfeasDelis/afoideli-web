"use client";
// A drawer: the mobile navigation, the saved list, the filter sheet and search on phones. As the original bundle.js's
// openDrawer, closeDrawer and Tab handler and the keyboard table of design-system/vendor/30-accessibility.md: a dialog
// with aria-modal; focus moves to the first control (the scrim has tabindex -1, so never to it), stays inside and
// returns to the opener, or, when the opener can no longer take it, to the drawer's fallback (fallbackFocus), so that
// it is not lost; Escape, the close button and the scrim close it. While it is open the page behind is inert and does
// not scroll (page-lock.ts), which the original leaves undefined.
//
// role and aria-modal sit on the drawer's root (.ad-drawer, which holds the scrim and the panel), where the original
// templates write them; `hidden` on the same element shows and hides it.
import { useEffect, useId, useRef, useState, type MouseEvent, type RefObject } from "react";
import { useEscapeLayer } from "./escape-stack";
import { focusInside, trapTab } from "./focus";
import { inertOutside, lockScroll } from "./page-lock";

export interface DrawerOptions {
  /** Open on first render. Pages open drawers from their buttons; the component gallery shows them open. */
  readonly defaultOpen?: boolean;
  /**
   * The preview form (the original templates' `inline` option, .ad-drawer--inline): shown in place and not modal.
   * Nothing becomes inert, nothing is trapped, Escape leaves it; its close button and scrim still close it.
   */
  readonly inline?: boolean;
  /** The control that takes focus when the drawer opens, such as the search field; otherwise its first control. */
  readonly initialFocus?: RefObject<HTMLElement | null>;
  /**
   * Where focus goes on close when the opener cannot take it, such as an opener the page no longer draws: the first
   * control inside this element. The filter sheet names its toolbar, whose «Φίλτρα» is not displayed once the page is
   * 1024px wide. Without it, focus stays where closing left it.
   */
  readonly fallbackFocus?: RefObject<HTMLElement | null>;
}

/** Spread on the drawer's root, .ad-drawer; the component adds aria-label. */
export interface DrawerDialogProps {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly id: string;
  readonly role: "dialog";
  readonly "aria-modal": "true";
  readonly hidden: boolean;
}

/** Spread on .ad-drawer__scrim, which the component labels «Κλείσιμο». */
export interface DrawerScrimProps {
  readonly tabIndex: -1;
  readonly onClick: () => void;
}

/** Spread on the head's close button. */
export interface DrawerCloseProps {
  readonly onClick: () => void;
}

/** Spread on the button that opens the drawer; the menu button adds aria-expanded from `open`. */
export interface DrawerOpenerProps {
  readonly onClick: (event: MouseEvent<HTMLElement>) => void;
}

export interface Drawer {
  readonly open: boolean;
  /** Opens the drawer; focus returns to `opener` on close (by default the element that has focus now). */
  show(opener?: HTMLElement | null): void;
  close(): void;
  readonly dialogProps: DrawerDialogProps;
  readonly scrimProps: DrawerScrimProps;
  readonly closeButtonProps: DrawerCloseProps;
  readonly openerProps: DrawerOpenerProps;
}

function focusedElement(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body ? active : null;
}

export function useDrawer({ defaultOpen = false, inline = false, initialFocus, fallbackFocus }: DrawerOptions = {}): Drawer {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const modal = open && !inline;

  const show = (from?: HTMLElement | null): void => {
    // The element clicked, not document.activeElement: Safari does not focus a button on click.
    opener.current = from ?? focusedElement();
    setOpen(true);
  };
  const close = (): void => setOpen(false);

  useEscapeLayer({ active: modal, ref: dialog, onEscape: close });

  useEffect(() => {
    const element = dialog.current;
    if (!modal || element === null) return undefined;
    const returnTo = opener.current;
    const fallback = fallbackFocus?.current ?? null;
    const restorePage = inertOutside(element);
    const unlockScroll = lockScroll();
    focusInside(element, initialFocus?.current);
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Tab") trapTab(event, element);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockScroll();
      restorePage();
      // After the page stops being inert, or the opener could not take focus.
      if (returnTo?.isConnected) returnTo.focus();
      // An opener that took no focus, such as one the page no longer draws, leaves it to the fallback.
      if (fallback?.isConnected && document.activeElement !== returnTo) focusInside(fallback);
    };
  }, [modal, initialFocus, fallbackFocus]);

  return {
    open,
    show,
    close,
    dialogProps: { ref: dialog, id, role: "dialog", "aria-modal": "true", hidden: !open },
    scrimProps: { tabIndex: -1, onClick: close },
    closeButtonProps: { onClick: close },
    openerProps: { onClick: (event) => show(event.currentTarget) },
  };
}
