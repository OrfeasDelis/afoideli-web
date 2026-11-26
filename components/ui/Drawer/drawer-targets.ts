"use client";
// How the header's buttons open drawers that the page renders elsewhere (step 1.9). The system pairs them by id: the
// header's search, saved-list and menu buttons name a drawer's id (tpl.header's searchId, listId and drawerId, written
// as data-ad-open-drawer), and a document click listener opens the drawer with that id (bundle.js bindGlobal). Here each
// drawer component registers under its id while it is mounted (useDrawerTarget, with the 1.8 useDrawer it holds), and
// an opener naming that id opens it with the clicked button as its opener, so focus returns there on close
// (useDrawerOpener). The opener also reads whether the drawer is open, for the menu button's aria-expanded, which
// bundle.js's openDrawer and closeDrawer set. Drawers register after the page loads, so the server and hydration render
// every opener as if its drawer were closed; until then a click does nothing, as before bundle.js has run. One drawer
// per id on a page, as one element per id.
import { useEffect, useEffectEvent, useSyncExternalStore, type MouseEvent } from "react";
import type { Drawer } from "@/components/ui/behaviour";

/** What an opener needs of a drawer: whether it is open, and how to open it from a control. */
interface DrawerTarget {
  readonly open: boolean;
  readonly show: (opener: HTMLElement) => void;
}

/** What a header button spreads: whether its drawer is open, and the click that opens it. */
export interface DrawerOpener {
  readonly open: boolean;
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

/** The page's drawers by id. Only effects change it. */
let targets: ReadonlyMap<string, DrawerTarget> = new Map();
const listeners = new Set<() => void>();

function publish(next: ReadonlyMap<string, DrawerTarget>): void {
  targets = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const noTarget = (): undefined => undefined;

/** Makes the drawer the one that openers naming `id` open, while the component that holds it is mounted. */
export function useDrawerTarget(id: string, drawer: Pick<Drawer, "open" | "show">): void {
  const show = useEffectEvent((opener: HTMLElement) => drawer.show(opener));
  const { open } = drawer;
  useEffect(() => {
    const target: DrawerTarget = { open, show: (opener) => show(opener) };
    publish(new Map(targets).set(id, target));
    return () => {
      if (targets.get(id) !== target) return;
      const next = new Map(targets);
      next.delete(id);
      publish(next);
    };
  }, [id, open]);
}

/** The drawer with this id, for the button that opens it; with no id, or before the drawer is there, a closed one. */
export function useDrawerOpener(id: string | undefined): DrawerOpener {
  const target = useSyncExternalStore(subscribe, () => (id === undefined ? undefined : targets.get(id)), noTarget);
  return {
    open: target?.open ?? false,
    onClick: (event) => target?.show(event.currentTarget),
  };
}
