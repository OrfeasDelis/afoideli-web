"use client";
// The Home page's opener, a prototype piece (DECISIONS.md, round 7) in place of the single opener photograph: full-bleed
// photographs that follow one another, and the slide's own caption and link under them (round 12: no text box on the
// photograph; the page's introduction is the statement under the opener). The photograph fills the window under the header,
// less the caption row (styles/site.css, "Home opener").
//
// The rotation is automatic, so it can be stopped: it pauses while the pointer or focus is inside the opener and has a
// «Παύση» button (WCAG 2.2.2), and it does not start at all when the visitor asks for reduced motion. The slides change
// by opacity only, and a slide that is not shown is hidden from assistive technology. A video can take the place of a
// photograph later: a slide is a frame with a caption and a link.
import { useEffect, useState, type ReactElement } from "react";
import { ArrowLink, Button } from "@/components/ds/Button";
import { Media, SIZES_FULL } from "@/components/ds/Media";
import type { ImageView } from "@/components/ds/types";
import { useReducedMotion } from "@/components/site/use-reduced-motion";

/** How long a slide stays, in milliseconds. */
export const HERO_INTERVAL_MS = 7000;

export interface HeroSlide {
  readonly id: string;
  readonly image: ImageView;
  /** The category or collection the slide belongs to, in the page's language. */
  readonly kicker: string;
  readonly title: string;
  readonly href: string;
  readonly linkLabel: string;
}

export interface HomeHeroProps {
  readonly slides: readonly HeroSlide[];
}

/** The slide after this one, wrapping to the first. */
export function nextSlide(index: number, count: number): number {
  return count === 0 ? 0 : (index + 1) % count;
}

export function HomeHero({ slides }: HomeHeroProps): ReactElement {
  const [index, setIndex] = useState(0);
  /** The visitor's own choice (the pause button); until they make one, the rotation follows their motion setting. */
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [engaged, setEngaged] = useState(false);
  const reduced = useReducedMotion();
  const playing = chosen ?? !reduced;
  const current = slides[index] ?? slides[0];

  useEffect(() => {
    if (!playing || engaged || slides.length < 2) return;
    const timer = window.setInterval(() => setIndex((now) => nextSlide(now, slides.length)), HERO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [playing, engaged, slides.length]);

  return (
    <section
      className="site-bleed site-hero"
      aria-roledescription="carousel"
      aria-label="Συλλογές και έργα"
      onMouseEnter={() => setEngaged(true)}
      onMouseLeave={() => setEngaged(false)}
      onFocus={() => setEngaged(true)}
      onBlur={() => setEngaged(false)}
    >
      <div className="site-hero__stage">
        <div className="site-hero__slides" aria-live={playing ? "off" : "polite"}>
          {slides.map((slide, position) => (
            <div
              key={slide.id}
              className="site-hero__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${position + 1} από ${slides.length}`}
              aria-hidden={position === index ? undefined : true}
              data-active={position === index ? "true" : undefined}
            >
              <Media image={slide.image} ratio="wide" eager={position === 0} sizes={SIZES_FULL} />
            </div>
          ))}
        </div>
      </div>
      <div className="ad-wrap site-hero__foot">
        <div className="site-hero__caption">
          {current === undefined ? null : (
            <>
              <p key={current.id} className="ad-caption site-fade-in">
                {`${current.kicker} · ${current.title}`}
              </p>
              <ArrowLink href={current.href}>{current.linkLabel}</ArrowLink>
            </>
          )}
        </div>
        {slides.length < 2 ? null : (
          <div className="site-hero__controls">
            <div className="site-hero__dots" role="group" aria-label="Επιλογή διαφάνειας">
              {slides.map((slide, position) => (
                <button
                  key={slide.id}
                  type="button"
                  className="site-hero__dot"
                  aria-label={`Διαφάνεια ${position + 1} από ${slides.length}: ${slide.title}`}
                  aria-current={position === index ? "true" : undefined}
                  onClick={() => setIndex(position)}
                />
              ))}
            </div>
            <Button variant="ghost" behaviour={{ onClick: () => setChosen(!playing) }}>
              {playing ? "Παύση" : "Αναπαραγωγή"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
