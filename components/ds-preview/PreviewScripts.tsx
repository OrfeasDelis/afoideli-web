"use client";
// What some of the design package's previews do by script as they load, after AfoiDeli.init: put items in the saved
// list (A.store.add, the CollectionCard and Shortlist previews) and click a control open (the SiteHeader preview's
// products panel, the FilterBar preview's «Χρήση» popover). Here each runs once the page has hydrated. Items a preview
// saves link to "#", as the previews link; the saved list keeps only items whose address is a path of the site
// (components/ui/behaviour/saved-list.ts), so it drops them on the next load: they last for the page's lifetime, as on
// the overlays page.
import { useEffect, useRef, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { savedList, type SavedItem } from "@/components/ui/behaviour";

/**
 * Saves the items once the page has loaded, as the preview's A.store.add calls do; renders nothing. The package's page
 * starts with an empty list, where the site's lasts while a visit moves between previews by their links, so each item
 * takes the place of one saved under its id earlier in the visit (the explorer's «Loire · Noble» before the Shortlist
 * preview's own selection) and comes after what else was saved; the preview then shows its own items as it writes them.
 * The effect's second run under Strict Mode (next dev) puts the same items again and changes nothing.
 */
export function PreviewSaved({ items }: { readonly items: readonly SavedItem[] }): null {
  useEffect(() => {
    for (const item of items) {
      savedList.remove(item.id);
      savedList.add(item);
    }
  }, [items]);
  return null;
}

interface PreviewClickProps {
  /** The control to click, as a selector inside the children; a control already expanded is left as it is. */
  readonly target: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}

/**
 * Clicks one control of its children once the page has hydrated, as the preview's script does after AfoiDeli.init. The
 * click waits for the next task, and the effect's cleanup cancels it: under React's Strict Mode, which next.config.ts
 * turns on, next dev runs the effect a second time before the first click's update has applied, and a click made at
 * once would be made twice and close what it opened.
 */
export function PreviewClick({ target, style, children }: PreviewClickProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const control = ref.current?.querySelector<HTMLElement>(target);
    if (control === null || control === undefined) throw new Error(`The preview has no control at ${target} to click`);
    const click = setTimeout(() => {
      if (control.getAttribute("aria-expanded") !== "true") control.click();
    });
    return () => clearTimeout(click);
  }, [target]);
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  );
}
