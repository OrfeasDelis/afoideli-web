// The enquiry form's «Σχετικά με», after the original template (tpl.enquiryForm): each attached product, from the page
// or the saved list, as a context chip whose button removes it and names it, «Αφαίρεση <product>». With nothing
// attached the list holds the template's hint, «Δεν έχουν επισυναφθεί προϊόντα. Περιγράψτε τι χρειάζεστε παρακάτω.»;
// once the visitor has removed the last product, the short one the original bindForms writes, «Δεν έχουν επισυναφθεί
// προϊόντα.». The site's form may add a note under the chips: that some of the saved list's items were not attached.
import { useTranslations } from "next-intl";
import type { ReactElement, RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import type { EnquiryContextItem } from "./types";

export interface ContextFieldProps {
  readonly items: readonly EnquiryContextItem[];
  /** The visitor has removed the last attached product. */
  readonly emptied: boolean;
  /** The list, where focus moves on from a removed product. */
  readonly listRef: RefObject<HTMLUListElement | null>;
  readonly onRemove: (id: string, index: number) => void;
  /** A line under the chips; the demonstration form has none. */
  readonly note?: string;
  /** A class beside the field's own, for the site's compact band, which sets the label beside the chips. */
  readonly className?: string;
}

export function ContextField({ items, emptied, listRef, onRemove, note, className }: ContextFieldProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <div className={className === undefined ? "ad-field" : `ad-field ${className}`}>
      <p className="ad-field__label">{t("about")}</p>
      <ul className="ad-chiprow" ref={listRef}>
        {items.length === 0 ? (
          <li className="ad-field__hint">{t(emptied ? "noContextShort" : "noContext")}</li>
        ) : (
          items.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                className="ad-chip ad-chip--context"
                aria-label={t("removeItem", { item: item.label })}
                onClick={() => onRemove(item.id, index)}
              >
                {item.label}
                <Icon name="close" />
              </button>
            </li>
          ))
        )}
      </ul>
      {note === undefined ? null : <p className="ad-field__hint">{note}</p>}
    </div>
  );
}
