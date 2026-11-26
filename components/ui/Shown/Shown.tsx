// The «Στη φωτογραφία» list, after the original template (tpl.shown in design-system/vendor/components/bundle.js): what
// a photograph shows, one row per product: its role in the picture, then its name, linked to its page, and the size
// shown. A caption names the products by role. Roles are the original's vocabulary, worded from messages (ds.roles); a
// role the vocabulary lacks is written as given, as the template writes it. An empty list renders nothing, as the
// template does.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

/** One product in the photograph, as a view gives it (an image record's `shown` rows). */
export interface ShownItem {
  /** The product's role in the photograph: a key of the roles in messages (ds.roles: wall, floor, washbasin…). */
  readonly role: string;
  /** The product, named as the manufacturer writes it. */
  readonly product: string;
  /** The size shown, as the supplier prints it (120×280); null or "" when the source gives none. */
  readonly size?: string | null;
  /**
   * The product's page. A row that names no record of the catalogue has none (or an empty one), and its name is then
   * text: the template links every row, to "#", which on the site would be a link that goes nowhere.
   */
  readonly href?: string;
}

export interface ShownProps {
  readonly items: readonly ShownItem[];
}

export function Shown({ items }: ShownProps): ReactElement | null {
  const t = useTranslations("ds");
  if (items.length === 0) return null;
  const roleLabel = (role: string): string => (t.has(`roles.${role}`) ? t(`roles.${role}`) : role);
  return (
    <div className="ad-shown">
      <p className="ad-shown__title">{t("shownIn")}</p>
      <ul>
        {items.map(({ role, product, size, href }) => (
          <li key={`${role} ${product} ${size ?? ""}`}>
            <span className="ad-shown__role">{roleLabel(role)}</span>
            <span>
              {href ? <Link href={href}>{product}</Link> : product}
              {size ? (
                <>
                  {" "}
                  <span className="ad-tech">{size}</span>
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
