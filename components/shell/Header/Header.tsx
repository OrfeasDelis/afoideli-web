"use client";
// The site's header (Header in the original layouts, design-system/floor-bath/vendor/_ds_nav.js): the wordmark and
// three text buttons, «Αναζήτηση +», «Λίστα +» and «Μενού +». A + rotates to × while its button is expanded
// (aria-expanded). «Αναζήτηση» opens the field with its picks in place; «Λίστα» opens the site's saved-list drawer
// (components/ui/Shortlist, named by `listId`) and carries the saved count; «Μενού» only reports the click: the page
// holds whether the menu panel is open (MenuPanel; the toggle's id is "menu-toggle", where focus returns on close).
// `variant="over-image"` is the transparent header over the opener photograph: absolute, with the white wordmark and
// paper-coloured text; `sticky` is the paper header that stays at the top of the window.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useSavedList } from "@/components/ui/behaviour";
import { useDrawerOpener } from "@/components/ui/Drawer";
import { Plus } from "@/components/shell/Plus";
import { SearchPicks, type SearchAddresses } from "@/components/shell/SearchPicks";
import { Wordmark } from "@/components/shell/Wordmark";

export const MENU_TOGGLE_ID = "menu-toggle";
const SEARCH_FIELD_ID = "header-search";

export interface HeaderProps {
  /** `over-image` lies over the page's first photograph; `sticky` stays at the top of the window. */
  readonly variant?: "sticky" | "over-image";
  /** Paper-coloured marks and text; follows the variant (light over an image) unless given. */
  readonly light?: boolean;
  readonly homeHref: string;
  readonly menuOpen: boolean;
  readonly onMenuToggle: () => void;
  /** The menu panel's id, named by the toggle's aria-controls. */
  readonly panelId?: string;
  /** The saved-list drawer's id. */
  readonly listId: string;
  /**
   * The search document's address, which the field loads when it is first opened, so that no page carries the whole
   * index, and the results page's.
   */
  readonly search: SearchAddresses;
}

export function Header({ variant = "sticky", light, homeHref, menuOpen, onMenuToggle, panelId = "menu-panel", listId, search }: HeaderProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.shell");
  const router = useRouter();
  const over = variant === "over-image";
  const isLight = light ?? over;
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useDrawerOpener(listId);
  const { count } = useSavedList();

  useEffect(() => {
    if (searchOpen) field.current?.focus();
  }, [searchOpen]);

  const closeSearch = (): void => {
    setSearchOpen(false);
    setQuery("");
    searchButton.current?.focus();
  };
  const openPick = (href: string): void => {
    closeSearch();
    router.push(href);
  };

  const className = ["header", over ? "header--over" : "", isLight ? "header--light" : ""].filter(Boolean).join(" ");
  return (
    <header className={className}>
      <div className="shell header-in">
        <Wordmark href={homeHref} light={isLight} />
        <div className="header-cluster">
          {searchOpen ? (
            <SearchPicks
              id={SEARCH_FIELD_ID}
              value={query}
              onChange={setQuery}
              onOpen={openPick}
              onEscape={closeSearch}
              addresses={search}
              label={ds("searchLabel")}
              placeholder={t("searchPlaceholder")}
              light={isLight}
              inputRef={field}
            />
          ) : null}
          <button
            ref={searchButton}
            type="button"
            className="hbtn hbtn--search"
            aria-expanded={searchOpen}
            aria-controls={SEARCH_FIELD_ID}
            onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
          >
            {searchOpen ? `${ds("close")} ` : `${ds("search")} `}
            <Plus />
          </button>
          <button
            type="button"
            className="hbtn"
            aria-haspopup="dialog"
            aria-expanded={list.open}
            aria-label={count > 0 ? `${ds("shortlist")} (${count})` : ds("shortlist")}
            onClick={list.onClick}
          >
            {count > 0 ? `${t("listShort")} (${count}) ` : `${t("listShort")} `}
            <Plus />
          </button>
          <button type="button" className="hbtn" id={MENU_TOGGLE_ID} aria-expanded={menuOpen} aria-controls={panelId} onClick={onMenuToggle}>
            {menuOpen ? `${ds("close")} ` : `${ds("menu")} `}
            <Plus />
          </button>
        </div>
      </div>
    </header>
  );
}
