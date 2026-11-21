"use client";
// Home's opener, as the design's Home page has it (design-system/floor-bath/source/pages/1. Home Page.dc.html): a window-tall
// section of stacked photographs that cross-fade, two gradient veils, and the product worlds as very large links. Hovering or
// focusing a link brings its photograph forward and dims the others. The design's hero has no heading, so the page's one h1 is
// visually hidden here. The copy is the design's, in the page's language (messages, site.home): a draft for the client.
// Reduced motion: no fade-up, no transitions (home.css).
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type CSSProperties, type ReactElement } from "react";
import { withGo } from "@/components/floor-bath/Mark";

export interface HeroWorld {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** The photograph's address; null leaves the dark ground. */
  readonly src: string | null;
  /** The scene, in the page's language. */
  readonly alt: string;
  /** CSS object-position of the crop. */
  readonly position?: string;
}

export interface HeroLink {
  readonly label: string;
  readonly href: string;
}

export interface HeroProps {
  /** The visually hidden h1. */
  readonly title: string;
  readonly worlds: readonly HeroWorld[];
  /** The two small links under the worlds: the first is the stronger. */
  readonly links: readonly [HeroLink, HeroLink];
}

export function Hero({ title, worlds, links }: HeroProps): ReactElement {
  const t = useTranslations("site.nav");
  const [active, setActive] = useState(0);
  const [first, second] = links;
  return (
    <section className="fb-home-hero">
      {worlds.map((world, index) =>
        world.src === null ? null : (
          <Image
            key={world.id}
            className="fb-home-hero__image"
            data-active={index === active}
            src={world.src}
            alt={index === active ? world.alt : ""}
            aria-hidden={index === active ? undefined : true}
            fill
            sizes="100vw"
            priority={index === 0}
            loading={index === 0 ? undefined : "lazy"}
            style={world.position === undefined ? undefined : { objectPosition: world.position }}
          />
        ),
      )}
      <span className="fb-home-hero__veil" aria-hidden="true" />
      <div className="shell fb-home-hero__content">
        <h1 className="sr-only">{title}</h1>
        <nav aria-label={t("worlds")} className="fb-home-worlds">
          {worlds.map((world, index) => (
            <Link
              key={world.id}
              href={world.href}
              className="fb-home-world"
              data-active={index === active}
              style={{ "--world-i": index } as CSSProperties}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
            >
              {world.label}
            </Link>
          ))}
        </nav>
        <div className="fb-home-hero__links">
          <Link href={first.href} className="fb-home-hero__link fb-home-hero__link--first">
            {withGo(first.label)}
          </Link>
          <a href={second.href} className="fb-home-hero__link fb-home-hero__link--second">
            {withGo(second.label)}
          </a>
        </div>
      </div>
    </section>
  );
}
