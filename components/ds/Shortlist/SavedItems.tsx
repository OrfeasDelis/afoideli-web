// The saved list's rows, bundle.js's renderShortlist (Shortlist README, Anatomy): each saved item with its thumbnail,
// its brand, its name and its selection («Loire · Noble · 120×280 cm · 6 mm»), and a remove button that names it. An
// item without an image keeps the empty thumbnail; an empty list says how to fill it. No quantities, prices or totals:
// the list is not an order. The saved list keeps an image's path only (SITE_PLAN.md 3.9), so next/image requests the
// thumbnail at the size bundle.css draws it, lazily: the list sits in a drawer that stays closed until it is opened.
// The empty list's words name the controls that save: the system's bookmark icon, or, on the site's pages, where the
// cards' toggle is a plus (SaveMarkProvider), the plus and the text button's words (R-27).
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { SavedItem } from "@/components/ds/behaviour";
import { IconButton } from "@/components/ds/Button";
import { useSaveMark } from "@/components/ds/SaveButton";

/** The size bundle.css draws a saved item's image (.ad-shortlist__item img: 64 × 64). */
export const SHORTLIST_THUMBNAIL_SIZE = 64;

export interface SavedItemsProps {
  readonly items: readonly SavedItem[];
  readonly onRemove: (id: string, index: number) => void;
}

export function SavedItems({ items, onRemove }: SavedItemsProps): ReactElement {
  const ds = useTranslations("ds");
  const site = useTranslations("site.enquiry");
  const mark = useSaveMark();
  if (items.length === 0) return <p className="ad-shortlist__empty">{mark === "plus" ? site("listEmpty") : ds("listEmpty")}</p>;
  return (
    <ul>
      {items.map((item, index) => (
        <li key={item.id} className="ad-shortlist__item">
          {item.image ? (
            <Image src={item.image} alt="" width={SHORTLIST_THUMBNAIL_SIZE} height={SHORTLIST_THUMBNAIL_SIZE} />
          ) : (
            <span className="ad-shortlist__thumb" />
          )}
          <div>
            <p className="ad-brand-label">{item.brand}</p>
            <p className="ad-label">{item.name}</p>
            {item.sel && <p className="ad-caption">{item.sel}</p>}
          </div>
          <IconButton icon="close" label={`${ds("removeFrom")}: ${item.name}`} behaviour={{ onClick: () => onRemove(item.id, index) }} />
        </li>
      ))}
    </ul>
  );
}
