"use client";
// The site's one menu (MenuPanel in the original layouts, design-system/floor-bath/vendor/_ds_nav.js): a full-width
// panel under the header with the products' categories in columns, the library column with the showrooms, and, below
// 1050px, a search field and accordions. A dialog with aria-modal: focus moves to its first control that is drawn, Tab
// stays inside, Escape, the scrim, the «Κλείσιμο» button and a followed link close it, and focus returns to the
// header's menu toggle (`returnFocusTo`). The page behind does not scroll while it is open (body.panel-open). The panel
// renders only while open, so what it needs of the browser is read after a click.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent, type ReactElement } from "react";
import { useEscapeLayer } from "@/components/ui/behaviour";
import { focusInside, trapTab } from "@/components/ui/behaviour/focus";
import { Plus } from "@/components/shell/Plus";
import { SearchPicks, type SearchAddresses } from "@/components/shell/SearchPicks";
import type { MenuData } from "@/components/site/types";
import { useMediaQuery } from "@/components/site/useMediaQuery";
import { COLLAPSE_MAX, maxWidth } from "@/components/site/widths";
import { MenuGroupView } from "./MenuGroupView";
import { Go, withGo } from "@/components/shell/Mark";

/** The design's break between the open columns and the accordions (--bp-nav-collapse). */
const COLLAPSE_QUERY = maxWidth(COLLAPSE_MAX);
/** The delay before the panel gets its `open` class, so that its entrance transition runs. */
const ENTRANCE_DELAY_MS = 10;

export interface MenuPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly data: MenuData;
  /**
   * The search document's address, which the panel's field loads when it is first used, so that no page carries the
   * whole index, and the results page's.
   */
  readonly search: SearchAddresses;
  /** The address of the page the visitor is on, to mark its link as current. */
  readonly currentHref?: string;
  /** The id of the control that opened the panel, where focus returns on close. */
  readonly returnFocusTo?: string;
  readonly id?: string;
}

export function MenuPanel(props: MenuPanelProps): ReactElement | null {
  return props.open ? <OpenMenuPanel {...props} /> : null;
}

function OpenMenuPanel({ onClose, data, search, currentHref, returnFocusTo = "menu-toggle", id = "menu-panel" }: MenuPanelProps): ReactElement {
  const t = useTranslations("site.shell");
  const ds = useTranslations("ds");
  const router = useRouter();
  const mobile = useMediaQuery(COLLAPSE_QUERY);
  const panel = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");

  useEscapeLayer({ active: true, ref: panel, onEscape: onClose });
  useEffect(() => {
    const entrance = setTimeout(() => setShown(true), ENTRANCE_DELAY_MS);
    const element = panel.current;
    if (element !== null) focusInside(element);
    document.body.classList.add("panel-open");
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Tab" && element !== null) trapTab(event, element);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(entrance);
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("panel-open");
      document.getElementById(returnFocusTo)?.focus();
    };
  }, [returnFocusTo]);

  const toggleGroup = (groupId: string): void =>
    setOpenGroups((current) => {
      const next = new Set(current);
      if (!next.delete(groupId)) next.add(groupId);
      return next;
    });
  // A followed link closes the panel, also when it leads to the page the visitor is already on; an accordion's summary link is inert.
  const onPanelClick = (event: MouseEvent<HTMLElement>): void => {
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (link !== null && !(mobile && link.closest("summary") !== null)) onClose();
  };
  const openPick = (href: string): void => {
    onClose();
    router.push(href);
  };
  const categoryCount = data.columns.reduce((total, column) => total + column.length, 0);

  return (
    <>
      <div className="panel-scrim" aria-hidden="true" onClick={onClose} />
      <div ref={panel} id={id} className={shown ? "menu-panel open" : "menu-panel"} role="dialog" aria-modal="true" aria-label={t("menuLabel")} onClick={onPanelClick}>
        <div className="menu-panel-in">
          <div className="menu-search">
            <SearchPicks id="panel-search" value={query} onChange={setQuery} onOpen={openPick} addresses={search} label={ds("searchLabel")} placeholder={t("panelSearch")} />
          </div>
          <div className="menu-top">
            <Link className="editorial-link" href={data.allProducts.href}>
              {data.allProducts.label} <Go />
            </Link>
            <span className="kicker">{t("categoriesCount", { count: categoryCount })}</span>
            <button type="button" className="hbtn" onClick={onClose}>
              {`${ds("close")} `}
              <Plus />
            </button>
          </div>
          <div className="menu-cols">
            {data.columns.map((groups) => (
              <div className="fb-menu-stack" key={groups.map((group) => group.id).join(" ")}>
                {groups.map((group) => (
                  <MenuGroupView
                    key={group.id}
                    group={group}
                    mobile={mobile}
                    open={mobile ? openGroups.has(group.id) : true}
                    onToggle={() => toggleGroup(group.id)}
                    currentHref={currentHref}
                  />
                ))}
              </div>
            ))}
            <div className="menu-lib">
              <p className="kicker">{data.library.title}</p>
              {data.library.links.map((link) => (
                <Link key={link.href + link.label} href={link.href} aria-current={link.href === currentHref ? "page" : undefined}>
                  {link.label}
                </Link>
              ))}
              {data.spaces.links.length > 0 ? (
                <div className="sub">
                  <p className="kicker">{data.spaces.title}</p>
                  {data.spaces.links.map((link) => (
                    <Link key={link.href} href={link.href} aria-current={link.href === currentHref ? "page" : undefined}>
                      {withGo(link.label)}
                    </Link>
                  ))}
                </div>
              ) : null}
              <div className="sub">
                <p className="kicker">{data.showrooms.title}</p>
                {data.showrooms.links.map((link) => (
                  <Link key={link.href} href={link.href} aria-current={link.href === currentHref ? "page" : undefined}>
                    {withGo(link.label)}
                  </Link>
                ))}
              </div>
              <div className="sub">
                <Link href={data.enquiry.href}>{withGo(data.enquiry.label)}</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
