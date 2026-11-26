// Set scope, after the original template (tpl.scope in design-system/vendor/components/bundle.js): what a presented
// model or set includes («Περιλαμβάνει», check icon), what is sold separately or required («Πωλείται χωριστά ή
// απαιτείται», plus icon), and what the photograph shows without belonging to the product («Στη φωτογραφία, εκτός
// περιγραφής μοντέλου», minus icon, secondary text). Each group is filled only from the manufacturer's documents; a
// group the source does not fill is left out, never written as «δεν περιλαμβάνεται».
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { cx } from "@/components/ui/html";
import { Icon, type IconName } from "@/components/ui/Icon";

export interface SetScopeProps {
  /** What the product includes, as the manufacturer's documents state it, in the page's language. */
  readonly included: readonly string[];
  /** What is sold separately or required, such as a concealed body or a kit. */
  readonly separate: readonly string[];
  /** What the photograph shows without belonging to the product: taps, mirrors, niches, accessories. */
  readonly shown: readonly string[];
}

interface ScopeGroupProps {
  readonly title: string;
  readonly items: readonly string[];
  /** The icon before each item: check, plus or minus. */
  readonly icon: IconName;
  /** The list's modifier: ad-scope__list--shown sets the photograph's group in secondary text. */
  readonly className?: string;
}

function ScopeGroup({ title, items, icon, className }: ScopeGroupProps): ReactElement | null {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="ad-scope__title">{title}</p>
      <ul className={cx("ad-scope__list", className)}>
        {items.map((item, index) => (
          <li key={index}>
            <Icon name={icon} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SetScope({ included, separate, shown }: SetScopeProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <div className="ad-scope">
      <ScopeGroup title={t("included")} items={included} icon="check" />
      <ScopeGroup title={t("separate")} items={separate} icon="plus" />
      <ScopeGroup title={t("shownNot")} items={shown} icon="minus" className="ad-scope__list--shown" />
    </div>
  );
}
