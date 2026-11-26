// Small pages that use the behaviour hooks (components/ui/behaviour) the way the components do: the ad-* classes, roles
// and labels of the original design package around the props each hook returns. They hold test copy only, labelled as
// such; npm run verify scans this file too, so it has no colour or font literal.
import { useId, useRef, useState, type ReactElement, type ReactNode, type RefObject } from "react";
import { useDrawer, useEscapeLayer, usePopoverGroup } from "@/components/ui/behaviour";

export interface MenuPageProps {
  /** The preview form of a drawer (the original's `inline` option), which is not modal. */
  readonly inline?: boolean;
  readonly defaultOpen?: boolean;
  /** Controls after the drawer's links, the last in its body: a test puts hidden controls, or its own, there. */
  readonly trailing?: ReactNode;
}

/**
 * A page with the mobile navigation's drawer, as tpl.header and tpl.mobileNav lay it out: the menu button with
 * aria-expanded, the drawer (scrim, head with its close button, body with links), main content behind it, and a live
 * region outside it, like the toast's.
 */
export function MenuPage({ inline = false, defaultOpen = false, trailing }: MenuPageProps): ReactElement {
  const drawer = useDrawer({ inline, defaultOpen });
  return (
    <div className="ad-page">
      <header className="ad-header">
        <a className="ad-skip" href="#main">
          Μετάβαση στο περιεχόμενο
        </a>
        <button
          type="button"
          className="ad-iconbtn ad-header__menu"
          aria-label="Μενού"
          aria-expanded={drawer.open ? "true" : "false"}
          {...drawer.openerProps}
        />
        <div className="ad-drawer" aria-label="Μενού" {...drawer.dialogProps}>
          <button type="button" className="ad-drawer__scrim" aria-label="Κλείσιμο" {...drawer.scrimProps} />
          <div className="ad-drawer__panel">
            <div className="ad-drawer__head">
              <button type="button" className="ad-iconbtn" aria-label="Κλείσιμο" {...drawer.closeButtonProps} />
            </div>
            <div className="ad-drawer__body">
              <ul className="ad-navlist">
                <li>
                  <a className="ad-navlist__item" href="#brands">
                    Brands
                  </a>
                </li>
                <li>
                  <a className="ad-navlist__item" href="#contact">
                    Επικοινωνία
                  </a>
                </li>
              </ul>
              {trailing}
            </div>
          </div>
        </div>
      </header>
      <main id="main">
        <a href="#collections">Συλλογές</a>
      </main>
      <div role="status" aria-live="polite" data-testid="live-region">
        <p>[Test copy] live region</p>
      </div>
    </div>
  );
}

/**
 * A synthetic nested layer: the filter bar's desktop facet popover inside the filter sheet's bottom drawer, so that
 * two Escape layers of different hooks nest. No page of the site has this: the filter sheet holds an accordion per
 * facet (the original's tpl.filterSheet; FilterBar README, anatomy item 5), and no component puts a popover in a
 * drawer. The nesting the site does have, a search query inside the search drawer, is SearchDrawerPage.
 */
export function PopoverInDrawerPage(): ReactElement {
  const sheet = useDrawer();
  const popovers = usePopoverGroup();
  return (
    <div className="ad-page">
      <main id="main">
        <button type="button" className="ad-filterbtn ad-filterbar__sheetbtn" {...sheet.openerProps}>
          Φίλτρα
        </button>
        <div className="ad-drawer ad-drawer--bottom" aria-label="Φίλτρα" {...sheet.dialogProps}>
          <button type="button" className="ad-drawer__scrim" aria-label="Κλείσιμο" {...sheet.scrimProps} />
          <div className="ad-drawer__panel">
            <div className="ad-drawer__head">
              <span className="ad-h3">Φίλτρα</span>
              <button type="button" className="ad-iconbtn" aria-label="Κλείσιμο" {...sheet.closeButtonProps} />
            </div>
            <div className="ad-drawer__body">
              <div className="ad-filter">
                <button type="button" className="ad-filterbtn" {...popovers.buttonProps("brand")}>
                  Brand
                </button>
                <div className="ad-popover" role="group" aria-label="Brand" {...popovers.popoverProps("brand")}>
                  <label className="ad-check">
                    <input type="checkbox" />
                    <span className="ad-check__text">Kronos</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

interface SearchBoxProps {
  readonly open: boolean;
  readonly field: RefObject<HTMLInputElement | null>;
  readonly placeholder?: string;
}

/**
 * The search panel (tpl.searchPanel) as a child of its drawer, as SearchDrawer composes it: the field, then its clear
 * button. While it is shown and holds a query it is an Escape layer of its own. Being a child, its layer registers
 * before the drawer's when both open in the same render, so only the nesting of their elements can put it first.
 */
function SearchBox({ open, field, placeholder }: SearchBoxProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const results = useId();
  const [query, setQuery] = useState("");
  useEscapeLayer({ active: open && query !== "", ref: box, onEscape: () => setQuery("") });
  return (
    <div className="ad-search" ref={box}>
      <div className="ad-search__field">
        <input
          ref={field}
          className="ad-search__input"
          type="search"
          role="combobox"
          aria-expanded="false"
          aria-controls={results}
          aria-label="Αναζήτηση προϊόντων, συλλογών και brands"
          placeholder={placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="ad-iconbtn ad-search__clear"
          aria-label="Καθαρισμός αναζήτησης"
          onClick={() => setQuery("")}
        />
      </div>
      <div className="ad-search__results" id={results} role="listbox" aria-label="Αναζήτηση" />
    </div>
  );
}

export interface SearchDrawerPageProps {
  /**
   * The field's placeholder. The site writes none: the original's names demo products and a supplier, and waits for
   * the owner's confirmation. With one, the stylesheet hides the clear button (visibility: hidden) while the field is
   * empty.
   */
  readonly placeholder?: string;
}

/**
 * The search drawer (tpl.searchDrawer): the field takes focus when it opens; the first Escape clears a query and the
 * second closes the drawer.
 */
export function SearchDrawerPage({ placeholder }: SearchDrawerPageProps): ReactElement {
  const field = useRef<HTMLInputElement>(null);
  const drawer = useDrawer({ initialFocus: field });
  return (
    <div className="ad-page">
      <header className="ad-header">
        <button type="button" className="ad-iconbtn" aria-label="Αναζήτηση" {...drawer.openerProps} />
      </header>
      <div className="ad-drawer" aria-label="Αναζήτηση" {...drawer.dialogProps}>
        <button type="button" className="ad-drawer__scrim" aria-label="Κλείσιμο" {...drawer.scrimProps} />
        <div className="ad-drawer__panel">
          <div className="ad-drawer__head">
            <span className="ad-h3">Αναζήτηση</span>
            <button type="button" className="ad-iconbtn" aria-label="Κλείσιμο" {...drawer.closeButtonProps} />
          </div>
          <div className="ad-drawer__body">
            <SearchBox open={drawer.open} field={field} placeholder={placeholder} />
          </div>
        </div>
      </div>
    </div>
  );
}
