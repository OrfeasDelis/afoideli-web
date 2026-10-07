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
  readonly href: string;
  /** The brands the business carries in the category, or "". */
  readonly line: string;
  readonly image: ImageView;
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
            <Link
              className="site-index__row"
              href={entry.href}
              data-active={entry.id === current?.id ? "true" : undefined}
              onMouseEnter={() => setActive(entry.id)}
              onFocus={() => setActive(entry.id)}
            >
              <span className="site-index__thumb" aria-hidden="true">
                {entry.image === null ? null : <Image src={entry.image.src} alt="" width={entry.image.width} height={entry.image.height} sizes={SIZES_THUMB} />}
              </span>
              <span className="site-index__name ad-h2">{entry.label}</span>
              {entry.line === "" ? null : <span className="site-index__line ad-caption">{entry.line}</span>}
              <Icon name="arrow-right" className="site-index__arrow" />
            </Link>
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
