"use client";
// The products panel's behaviour, as the keyboard table of design-system/vendor/30-accessibility.md describes it: a
// disclosure button with aria-expanded; Escape or a click outside closes it and returns focus to «Προϊόντα». The button
// sits in the navigation inside the header's bar and the panel after the bar, as the original tpl.header writes them,
// so one client part holds the usePopoverGroup for both: HeaderPanels wraps the bar, which the server renders, and
// renders the panels after it; each PanelButton in the navigation reads the group from it. Only a header with a panel
// section has one.
import { createContext, useContext, type ReactElement, type ReactNode } from "react";
import { usePopoverGroup, type PopoverGroup } from "@/components/ui/behaviour";
import { Icon } from "@/components/ui/Icon";
import { ProductsPanel } from "./ProductsPanel";
import type { HeaderPanelSection } from "./types";

const PanelsContext = createContext<PopoverGroup | null>(null);

export interface HeaderPanelsProps {
  readonly panels: readonly HeaderPanelSection[];
  /** The header's bar, whose navigation holds the panels' buttons. */
  readonly children: ReactNode;
}

export function HeaderPanels({ panels, children }: HeaderPanelsProps): ReactElement {
  const group = usePopoverGroup();
  return (
    <PanelsContext value={group}>
      {children}
      {panels.map((section) => (
        <ProductsPanel key={section.id} {...section.panel} {...group.popoverProps(section.id)} />
      ))}
    </PanelsContext>
  );
}

export interface PanelButtonProps {
  /** The section's id: the key of its panel. */
  readonly id: string;
  readonly label: string;
  /** Whether the page belongs to the section: the 2px rule under its label, as on a link. */
  readonly current: boolean;
}

/** A section's disclosure button in the navigation, with the chevron that the stylesheet turns while it is open. */
export function PanelButton({ id, label, current }: PanelButtonProps): ReactElement {
  const group = useContext(PanelsContext);
  if (group === null) throw new Error(`The header section "${id}" has a panel, and renders only inside HeaderPanels`);
  return (
    <button type="button" className="ad-navlink" aria-current={current ? "page" : undefined} {...group.buttonProps(id)}>
      {label}
      <Icon name="chevron-down" />
    </button>
  );
}
