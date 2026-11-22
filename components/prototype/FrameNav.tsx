"use client";
// The prototype's navigation: the Floor + Bath header and its menu panel, which share one piece of state (whether the menu is
// open). The header is the transparent one over the opener photograph on Home (round 12's choice, kept: SiteFrame's Home
// detection) and the sticky one on every other page. A route change closes the menu. The data comes from Shell, which builds
// it from the site's content and navigation lists; nothing here is the design's demo data.
import { usePathname } from "next/navigation";
import { useState, type ReactElement } from "react";
import { Header } from "@/components/floor-bath/Header";
import { MenuPanel } from "@/components/floor-bath/MenuPanel";
import type { MenuData } from "@/components/floor-bath/types";
import { isHomePath } from "./SiteFrame";

export interface FrameNavProps {
  readonly homeHref: string;
  /** The saved-list drawer's id (components/ds/Shortlist). */
  readonly listId: string;
  readonly menu: MenuData;
  /** The search document's address (wave 8, RD-02): the search fields load it when first used; no page carries the list. */
  readonly searchIndexHref: string;
}

export function FrameNav({ homeHref, listId, menu, searchIndexHref }: FrameNavProps): ReactElement {
  const pathname = usePathname();
  // The path the menu was opened on: a route change leaves it behind, which closes the menu without an effect.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const menuOpen = openedOn === pathname;
  return (
    <>
      <Header
        variant={isHomePath(pathname) ? "over-image" : "sticky"}
        homeHref={homeHref}
        menuOpen={menuOpen}
        onMenuToggle={() => setOpenedOn(menuOpen ? null : pathname)}
        listId={listId}
        searchIndexHref={searchIndexHref}
      />
      <MenuPanel open={menuOpen} onClose={() => setOpenedOn(null)} data={menu} searchIndexHref={searchIndexHref} currentHref={pathname} />
    </>
  );
}
