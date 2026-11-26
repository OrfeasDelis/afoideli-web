"use client";
// The technical table inside one disclosure (SITE_PLAN.md M-8; the client's decision of 2026-10-03: technical data in one
// disclosure beside the downloads, on a light ground): an h3 holding the system's accordion button with aria-expanded and
// aria-controls, then the panel, hidden until opened, holding the system's technical table with its source line. Closed
// by default, as M-8 says.
import type { ReactElement } from "react";
import { useDisclosure } from "@/components/ui/behaviour";
import { Icon } from "@/components/ui/Icon";
import { TechTable, type TechTableProps } from "@/components/ui/SpecTable";

export interface TechDisclosureProps {
  readonly title: string;
  readonly table: TechTableProps;
}

export function TechDisclosure({ title, table }: TechDisclosureProps): ReactElement {
  const disclosure = useDisclosure();
  return (
    <div className="ad-accordion fb-collection-disclosure">
      <div>
        <h3 className="fb-collection-disclosure__title">
          <button type="button" className="ad-accordion__btn" {...disclosure.buttonProps}>
            {title}
            <Icon name="chevron-down" />
          </button>
        </h3>
        <div className="ad-accordion__panel" {...disclosure.panelProps}>
          <TechTable {...table} />
        </div>
      </div>
    </div>
  );
}
