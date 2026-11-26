"use client";
// The site's navigation: the header and its menu panel, which share one piece of state (whether the menu is open). The
// header is the transparent one over the opener photograph on Home (isHomePath in home-path.ts), by the owner's
// decision, and the sticky one on every other page. A route change closes the menu. The data comes from PageFrame,
// which builds it from the site's content and navigation lists; nothing here is the design's demo data.
import { usePathname } from "next/navigation";
import { useState, type ReactElement } from "react";
import { Header } from "@/components/shell/Header";
import { MenuPanel } from "@/components/shell/MenuPanel";
import type { SearchAddresses } from "@/components/shell/SearchPicks";
import type { MenuData } from "@/components/site/types";
import { isHomePath } from "./home-path";

export interface FrameNavProps {
  readonly homeHref: string;
  /** The saved-list drawer's id (components/ui/Shortlist). */
  readonly listId: string;
  readonly menu: MenuData;
  /**
   * The search's addresses: the document the search fields load when first used, so that no page carries the list, and
   * the results page with every match.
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
