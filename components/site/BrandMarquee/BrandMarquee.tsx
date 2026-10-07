"use client";
// The Home page's band of the brands the business works with, a prototype piece (DECISIONS.md, round 7): on the dark ground of
// the footer, the brands drift past in a slow endless line, each as its logo drawn in the palette's beige (a mask, so a
// logo in one colour on a transparent ground takes the colour) or, until the logo is supplied, as its name. The movement
// can be stopped (WCAG 2.2.2): it pauses while the pointer or focus is on it and has a «Παύση» button, and a visitor who asks
// for reduced motion gets the brands in a static wrapping list instead. The line is written twice for a seamless loop; the
// second copy is hidden from assistive technology and from the tab order.
import Link from "next/link";
import { useState, type CSSProperties, type ReactElement } from "react";
import { ArrowLink, Button } from "@/components/ds/Button";
import type { LinkView } from "@/components/ds/types";
import { useReducedMotion } from "@/components/site/use-reduced-motion";

export interface MarqueeBrand {
  readonly id: string;
  /** The brand's name as it writes it. */
  readonly name: string;
  /** The brand's page; none while it has no page, and then the name is written, not linked. */
  readonly href?: string;
  /** The public address of its logo, or null until it is supplied. */
  readonly logo: string | null;
}

export interface BrandMarqueeProps {
  readonly title: string;
  readonly brands: readonly MarqueeBrand[];
  readonly link: LinkView;
}

function BrandItem({ brand, hidden }: { readonly brand: MarqueeBrand; readonly hidden: boolean }): ReactElement {
  const face =
    brand.logo === null ? (
      <span className="ad-h3">{brand.name}</span>
    ) : (
      <span className="site-marquee__logo" role="img" aria-label={brand.name} style={{ "--logo": `url(${brand.logo})` } as CSSProperties} />
    );
  return (
    <li>
      {brand.href === undefined ? (
        <span className="site-marquee__brand">{face}</span>
      ) : (
        <Link className="site-marquee__brand" href={brand.href} tabIndex={hidden ? -1 : undefined} aria-label={hidden ? undefined : brand.name}>
          {face}
        </Link>
      )}
    </li>
  );
}

export function BrandMarquee({ title, brands, link }: BrandMarqueeProps): ReactElement {
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  return (
    <section className="site-marquee ad-inverse" aria-labelledby="home-brands" data-paused={paused ? "true" : undefined} data-motion={reduced ? "reduce" : undefined}>
      <div className="ad-wrap site-marquee__head">
        <h2 className="ad-h2" id="home-brands">
          {title}
        </h2>
        <div className="site-marquee__tools">
          {reduced ? null : (
            <Button variant="ghost" behaviour={{ onClick: () => setPaused((now) => !now) }}>
              {paused ? "Αναπαραγωγή" : "Παύση"}
            </Button>
          )}
          <ArrowLink href={link.href}>{link.label}</ArrowLink>
        </div>
      </div>
      <div className="site-marquee__viewport">
        <div className="site-marquee__track">
          <ul className="site-marquee__line">
            {brands.map((brand) => (
              <BrandItem key={brand.id} brand={brand} hidden={false} />
            ))}
          </ul>
          <ul className="site-marquee__line" aria-hidden="true">
            {brands.map((brand) => (
              <BrandItem key={brand.id} brand={brand} hidden />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
