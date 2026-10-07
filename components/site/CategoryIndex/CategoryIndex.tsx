"use client";
// The Home page's list of the product categories, a prototype piece (DECISIONS.md, round 7): one large row per category with
// its name, the brands the business carries there and an arrow, ruled by hairlines, and beside the list a photograph of the
// category the pointer or focus is on, which changes with a short fade. Every row is one link, so the whole list is
// browsable at a glance and by keyboard; below 1024px, where there is no hover, each row carries its own small photograph
// and the large one is hidden.
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import { Icon } from "@/components/ds/Icon";
import { Media, SIZES_THIRD, SIZES_THUMB } from "@/components/ds/Media";
import type { ImageView } from "@/components/ds/types";

export interface CategoryIndexEntry {
  readonly id: string;
  readonly label: string;
  /** The row's page; none while it has none, and then the row is text: not a link, no arrow, no preview of its own. */
  readonly href?: string;
  /** The brands the business carries in the category, or "". */
  readonly line: string;
  readonly image: ImageView;
}

function RowContent({ entry }: { readonly entry: CategoryIndexEntry }): ReactElement {
  return (
    <>
      <span className="site-index__thumb" aria-hidden="true">
        {entry.image === null ? null : <Image src={entry.image.src} alt="" width={entry.image.width} height={entry.image.height} sizes={SIZES_THUMB} />}
      </span>
      <span className="site-index__name ad-h2">{entry.label}</span>
      {entry.line === "" ? null : <span className="site-index__line ad-caption">{entry.line}</span>}
      {entry.href === undefined ? null : <Icon name="arrow-right" className="site-index__arrow" />}
    </>
  );
}

export interface CategoryIndexProps {
  readonly entries: readonly CategoryIndexEntry[];
}

export function CategoryIndex({ entries }: CategoryIndexProps): ReactElement {
  const [active, setActive] = useState(entries[0]?.id ?? "");
  const current = entries.find((entry) => entry.id === active) ?? entries[0];
  return (
    <div className="ad-cols site-index">
      <ul className="ad-span-7 site-index__list">
        {entries.map((entry) => (
          <li key={entry.id}>
            {entry.href === undefined ? (
              <div className="site-index__row" data-static="true">
                <RowContent entry={entry} />
              </div>
            ) : (
              <Link
                className="site-index__row"
                href={entry.href}
                data-active={entry.id === current?.id ? "true" : undefined}
                onMouseEnter={() => setActive(entry.id)}
                onFocus={() => setActive(entry.id)}
              >
                <RowContent entry={entry} />
              </Link>
            )}
          </li>
        ))}
      </ul>
      {current === undefined ? null : (
        <figure className="ad-span-5 site-index__preview" aria-hidden="true">
          <div key={current.id} className="site-fade-in">
            <Media image={current.image} ratio="4x5" sizes={SIZES_THIRD} />
          </div>
        </figure>
      )}
    </div>
  );
}
