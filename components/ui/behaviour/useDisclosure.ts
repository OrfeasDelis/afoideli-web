"use client";
// A disclosure (step 1.8): bundle.js's [data-ad-toggle] behaviour for the accordion in the filter sheet and the
// page-level disclosure of SITE_PLAN.md M-8. The button carries aria-expanded and aria-controls, the panel carries
// `hidden`; bundle.css turns the chevron from aria-expanded and hides the panel from `hidden`.
import { useId, useState } from "react";
import { ariaFlag } from "@/components/ui/html";

export interface DisclosureOptions {
  /** Open on first render, as the filter sheet's first facet is. Closed by default (M-8). */
  readonly defaultOpen?: boolean;
}

/** Spread on the button that opens and closes the panel (.ad-accordion__btn). */
export interface DisclosureButtonProps {
  readonly "aria-expanded": "true" | "false";
  readonly "aria-controls": string;
  readonly onClick: () => void;
}

/** Spread on the panel (.ad-accordion__panel). */
export interface DisclosurePanelProps {
  readonly id: string;
  readonly hidden: boolean;
}

export interface Disclosure {
  readonly open: boolean;
  setOpen(open: boolean): void;
  toggle(): void;
  readonly buttonProps: DisclosureButtonProps;
  readonly panelProps: DisclosurePanelProps;
}

export function useDisclosure({ defaultOpen = false }: DisclosureOptions = {}): Disclosure {
  const panelId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const toggle = (): void => setOpen((current) => !current);
  return {
    open,
    setOpen,
    toggle,
    buttonProps: { "aria-expanded": ariaFlag(open), "aria-controls": panelId, onClick: toggle },
    panelProps: { id: panelId, hidden: !open },
  };
}
