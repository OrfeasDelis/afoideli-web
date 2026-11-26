"use client";
// The range band's tabs (round 15), after the reference's tab row inside its band: the WAI-ARIA tabs pattern. A tablist
// named by the band's heading; each tab a button with aria-selected and aria-controls; one tab stop, on the chosen tab;
// the arrow keys move and choose, wrapping, and Home and End go to the ends (tabKeyTarget); with Alt, Ctrl or Meta they
// are the browser's (history, page ends), as in the system's radio groups. Each panel a tabpanel named by its tab, the
// others hidden. The chosen tab is set in ink on a 2px rule and a heavier weight: a cue of shape and weight, not of
// colour alone (collection-tile.css). One tab is no choice: a band with one panel shows it alone.
import { useId, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { tabKeyTarget } from "./model";

export interface TileTab {
  readonly id: string;
  readonly label: string;
  readonly panel: ReactNode;
}

export interface TileTabsProps {
  /** The id of the heading that names the tablist. */
  readonly labelledBy: string;
  readonly tabs: readonly TileTab[];
}

export function TileTabs({ labelledBy, tabs }: TileTabsProps): ReactElement | null {
  const prefix = useId();
  const [chosen, setChosen] = useState(tabs[0]?.id);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [first] = tabs;
  if (first === undefined) return null;
  if (tabs.length === 1) return <div className="fb-tile-tabs__panel">{first.panel}</div>;
  const tabId = (id: string): string => `${prefix}-${id}-tab`;
  const panelId = (id: string): string => `${prefix}-${id}-panel`;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = tabKeyTarget(event.key, tabs.findIndex((tab) => tab.id === chosen), tabs.length);
    const tab = target === null ? undefined : tabs[target];
    if (tab === undefined) return;
    event.preventDefault();
    setChosen(tab.id);
    buttons.current.get(tab.id)?.focus();
  };
  return (
    <div className="fb-tile-tabs">
      <div className="fb-tile-tabs__list" role="tablist" aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            ref={(element) => {
              if (element === null) buttons.current.delete(tab.id);
              else buttons.current.set(tab.id, element);
            }}
            type="button"
            role="tab"
            id={tabId(tab.id)}
            className="fb-tile-tab"
            aria-selected={tab.id === chosen}
            aria-controls={panelId(tab.id)}
            tabIndex={tab.id === chosen ? 0 : -1}
            onClick={() => setChosen(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} id={panelId(tab.id)} role="tabpanel" aria-labelledby={tabId(tab.id)} tabIndex={0} hidden={tab.id !== chosen} className="fb-tile-tabs__panel">
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
