"use client";
// The technical table inside one disclosure, closed by default: by the owner's decision technical data sits in one
// disclosure beside the downloads, on a light ground. An h3 holds the accordion's button (aria-expanded,
// aria-controls), so that the disclosure has a heading; the panel, hidden until opened, holds the technical table with
// its source line.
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
