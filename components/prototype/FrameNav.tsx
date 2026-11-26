"use client";
// The prototype's navigation: the Floor + Bath header and its menu panel, which share one piece of state (whether the menu is
// open). The header is the transparent one over the opener photograph on Home (round 12's choice, kept: SiteFrame's Home
// detection) and the sticky one on every other page. A route change closes the menu. The data comes from Shell, which builds
// it from the site's content and navigation lists; nothing here is the design's demo data.
import { usePathname } from "next/navigation";
import { useState, type ReactElement } from "react";
import { Header } from "@/components/floor-bath/Header";
import { MenuPanel } from "@/components/floor-bath/MenuPanel";
import type { SearchAddresses } from "@/components/floor-bath/SearchPicks";
import type { MenuData } from "@/components/floor-bath/types";
import { isHomePath } from "./SiteFrame";

export interface FrameNavProps {
  readonly homeHref: string;
  /** The saved-list drawer's id (components/ui/Shortlist). */
  readonly listId: string;
  readonly menu: MenuData;
  /**
   * The search's addresses (wave 8): the document the search fields load when first used, so that no page carries the list
   * (RD-02), and the results page with every match (BR-02).
   */
  readonly search: SearchAddresses;
}

export function FrameNav({ homeHref, listId, menu, search }: FrameNavProps): ReactElement {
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
        search={search}
      />
      <MenuPanel open={menuOpen} onClose={() => setOpenedOn(null)} data={menu} search={search} currentHref={pathname} />
    </>
  );
}
