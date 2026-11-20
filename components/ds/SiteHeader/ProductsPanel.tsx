"use client";
// The system's products panel, tpl.megaMenu in bundle.js (SiteHeader README, Anatomy 4; bundle.css .ad-mega): under the
// header, every category with its sub-categories in four columns, then «Όλα τα προϊόντα» and «Όλα τα brands» as arrow
// links. It is a popover: `hidden` until its button in the navigation opens it (HeaderPanels).
//
// A prototype extension (DECISIONS.md, round 7): given `previews`, a fifth column shows a photograph of the category being
// hovered or focused, with the brands the business carries there and a link to it, and the category's title is underlined
// while it shows. The photograph changes with a short fade. Given none, the panel is the system's, with no image.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type ReactElement, type Ref } from "react";
import { ArrowLink } from "@/components/ds/Button";
import { Media } from "@/components/ds/Media";
import type { ProductsPanelGroup, ProductsPanelPreview, ProductsPanelView } from "./types";

export interface ProductsPanelProps extends ProductsPanelView {
  /** The panel's id, which its button's aria-controls names. */
  readonly id: string;
  readonly hidden: boolean;
  /** The popover group's ref while the panel is open, for its outside click. */
  readonly ref?: Ref<HTMLDivElement>;
}

interface PanelGroupProps {
  readonly group: ProductsPanelGroup;
  readonly active: string;
  readonly onActivate: (id: string) => void;
}

function PanelGroup({ group, active, onActivate }: PanelGroupProps): ReactElement {
  const own = group.id ?? "";
  return (
    <div className="ad-mega__group" data-active={own !== "" && own === active ? "true" : undefined}>
      <Link className="ad-mega__title" href={group.title.href} onMouseEnter={() => onActivate(own)} onFocus={() => onActivate(own)}>
        {group.title.label}
      </Link>
      {group.links.length > 0 && (
        <ul className="ad-mega__list">
          {group.links.map((link) => (
            <li key={link.label}>
              <Link href={link.href} onMouseEnter={() => onActivate(link.previewId ?? own)} onFocus={() => onActivate(link.previewId ?? own)}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PanelPreview({ previews, active }: { readonly previews: readonly ProductsPanelPreview[]; readonly active: string }): ReactElement | null {
  const t = useTranslations("site.nav");
  const preview = previews.find((entry) => entry.id === active) ?? previews[0];
  if (preview === undefined) return null;
  return (
    <figure className="site-mega__preview">
      <div key={preview.id} className="site-fade-in">
        <Media image={preview.image} ratio="3x2" />
      </div>
      <figcaption className="site-mega__caption">
        {preview.line === "" ? null : <p className="ad-brand-label">{preview.line}</p>}
        <p className="ad-h3">{preview.label}</p>
        <ArrowLink href={preview.href}>{t("seeCategory")}</ArrowLink>
      </figcaption>
    </figure>
  );
}

export function ProductsPanel({ id, hidden, ref, columns, links, previews, group }: ProductsPanelProps): ReactElement {
  const [active, setActive] = useState(previews?.[0]?.id ?? "");
  const grid = (
    <div className="ad-mega__grid">
      {columns.map((groups) => (
        <div key={groups.map((group) => group.title.label).join(" ")}>
          {groups.map((group) => (
            <PanelGroup key={group.title.label} group={group} active={active} onActivate={setActive} />
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <div className="ad-mega" id={id} hidden={hidden} ref={ref}>
      <div className="ad-wrap">
        {previews === undefined ? (
          grid
        ) : (
          <div className="site-mega">
            {grid}
            <PanelPreview previews={previews} active={active} />
          </div>
        )}
        <div className="ad-mega__foot">
          {links.map((link) => (
            <ArrowLink key={link.label} href={link.href}>
              {link.label}
            </ArrowLink>
          ))}
          {group === undefined ? null : (
            <div className="site-mega__spaces" role="group" aria-label={group.label.replace(/:$/, "")}>
              <span className="ad-caption">{group.label}</span>
              {group.links.map((link) => (
                <ArrowLink key={link.label} href={link.href}>
                  {link.label}
                </ArrowLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
