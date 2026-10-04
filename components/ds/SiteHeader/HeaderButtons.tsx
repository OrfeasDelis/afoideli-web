"use client";
// The header's tools that open drawers (tpl.header in bundle.js; SiteHeader README, Anatomy 3): the search button, the
// saved-list button with its count, and the menu button below 1024px (bundle.css shows .ad-header__menu only there).
// Each names the id of the drawer it opens (components/ds/Drawer), as the template names them in data-ad-open-drawer. The
// search button is disabled when the header names no search drawer, as the template writes it; the menu button's
// aria-expanded follows its drawer, as bundle.js's openDrawer and closeDrawer set it. The count is the saved list's
// (Shortlist README: "the count updates everywhere"): 0 on the server and through hydration, then what the list holds,
// as data-count, which bundle.css hides at 0.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { useSavedList } from "@/components/ds/behaviour";
import { IconButton } from "@/components/ds/Button";
import { useDrawerOpener } from "@/components/ds/Drawer";

export interface SearchButtonProps {
  /** The search drawer's id; without one the button is disabled. */
  readonly searchId?: string;
}

export function SearchButton({ searchId }: SearchButtonProps): ReactElement {
  const ds = useTranslations("ds");
  const opener = useDrawerOpener(searchId);
  return <IconButton icon="search" label={ds("search")} disabled={searchId === undefined} behaviour={{ onClick: opener.onClick }} />;
}

export interface ShortlistButtonProps {
  /** The saved list's drawer's id. */
  readonly listId?: string;
}

export function ShortlistButton({ listId }: ShortlistButtonProps): ReactElement {
  const ds = useTranslations("ds");
  const { count } = useSavedList();
  const opener = useDrawerOpener(listId);
  return <IconButton icon="save" label={ds("shortlist")} count={count} behaviour={{ onClick: opener.onClick }} />;
}

export interface MenuButtonProps {
  /** The mobile navigation's id. */
  readonly drawerId?: string;
}

export function MenuButton({ drawerId }: MenuButtonProps): ReactElement {
  const ds = useTranslations("ds");
  const opener = useDrawerOpener(drawerId);
  return (
    <IconButton
      icon="menu"
      label={ds("menu")}
      className="ad-header__menu"
      expanded={opener.open}
      behaviour={{ onClick: opener.onClick }}
    />
  );
}
