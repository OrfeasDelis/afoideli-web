"use client";
// Home's line of brands on the ink band, in place of the design's static logo grid (the user's review of round 13: "the brand
// line in the home page needs to be sliding like rotating slowly"; the round-7 BrandMarquee recovered and redrawn as Floor +
// Bath). Every brand in order, as its logo where the band can draw one (paper on ink, home.css) and otherwise as its name; a
// link only when the brand has a page. The line is written twice for a seamless loop: the copy is hidden from assistive
// technology and left out of the tab order, so each brand is named once. The movement can be stopped (WCAG 2.2.2): it pauses
// under the pointer and with focus inside it, and has a «Παύση» button (site.common.pause); a brand that takes focus is brought
// whole into view. Under reduced motion it stands still as a grid (home.css) and the button is left out.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type CSSProperties, type FocusEvent, type ReactElement } from "react";
import { useMediaQuery } from "@/components/floor-bath/useMediaQuery";
import { logoSource, offsetToShow } from "./brand-line";

export interface LineBrand {
  readonly id: string;
  /** The brand's name as it writes it. */
  readonly name: string;
  /** The brand's page, only when it exists. */
  readonly href?: string;
  /** The logo file's address, only when the band can draw it; without one the name is set in type. */
  readonly logo?: string;
}

export interface BrandLineProps {
  readonly brands: readonly LineBrand[];
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const TITLE_ID = "home-brands-title";
const LINE_ID = "home-brands-line";

interface ItemProps {
  readonly brand: LineBrand;
  /** The loop's second copy: no accessible name, not focusable. */
  readonly copy: boolean;
}

function BrandFace({ brand, copy }: ItemProps): ReactElement {
  if (brand.logo === undefined) return <span className="fb-home-brand__name">{brand.name}</span>;
  // A plain img: the logo files are SVG or PNG of unknown size, drawn contained in their box; a raster file comes through
  // the image optimizer at the box's width (brand-line.ts, logoSource; round 17, wave 8, BR-17).
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="fb-home-brand__logo" {...logoSource(brand.logo)} alt={copy ? "" : brand.name} />;
}

function BrandItem({ brand, copy }: ItemProps): ReactElement {
  return (
    <li className="fb-home-brand">
      {brand.href === undefined ? (
        <span className="fb-home-brand__cell">
          <BrandFace brand={brand} copy={copy} />
        </span>
      ) : (
        <Link className="fb-home-brand__cell" href={brand.href} tabIndex={copy ? -1 : undefined}>
          <BrandFace brand={brand} copy={copy} />
        </Link>
      )}
    </li>
  );
}

/** Focus inside the line pauses it (home.css); the brand that took focus is brought whole into view by moving the paused
 * slide to the offset that shows it (brand-line.ts). Without a running slide (reduced motion: a static grid) nothing moves. */
function showFocused(event: FocusEvent<HTMLDivElement>): void {
  const viewport = event.currentTarget;
  const track = viewport.firstElementChild;
  const line = track?.firstElementChild;
  if (!(track instanceof HTMLElement) || !(line instanceof HTMLElement) || !(event.target instanceof HTMLElement)) return;
  const slide = typeof track.getAnimations === "function" ? track.getAnimations()[0] : undefined;
  const duration = slide?.effect?.getComputedTiming().duration;
  if (slide === undefined || typeof duration !== "number" || duration <= 0 || line.offsetWidth <= 0) return;
  const trackLeft = track.getBoundingClientRect().left;
  const box = event.target.getBoundingClientRect();
  const offset = viewport.getBoundingClientRect().left - trackLeft;
  const wanted = offsetToShow({ start: box.left - trackLeft, width: box.width }, viewport.clientWidth, offset, line.offsetWidth);
  if (wanted !== offset) slide.currentTime = (wanted / line.offsetWidth) * duration;
}

export function BrandLine({ brands }: BrandLineProps): ReactElement | null {
  const t = useTranslations("site.common");
  const reduced = useMediaQuery(REDUCED_MOTION);
  const [paused, setPaused] = useState(false);
  if (brands.length === 0) return null;
  return (
    <div className="fb-home-brands" data-paused={paused ? "true" : undefined}>
      <div className="shell fb-home-brands__head">
        <p className="kicker" id={TITLE_ID}>
          {t("brands")}
        </p>
        {reduced ? null : (
          <button type="button" className="hbtn fb-home-brands__toggle" aria-controls={LINE_ID} onClick={() => setPaused((now) => !now)}>
            {paused ? t("play") : t("pause")}
          </button>
        )}
      </div>
      <div className="fb-home-brands__viewport" onFocus={showFocused}>
        <div className="fb-home-brands__track" style={{ "--fb-brands-count": brands.length } as CSSProperties}>
          <ul className="fb-home-brands__line" id={LINE_ID} aria-labelledby={TITLE_ID}>
            {brands.map((brand) => (
              <BrandItem key={brand.id} brand={brand} copy={false} />
            ))}
          </ul>
          <ul className="fb-home-brands__line" aria-hidden="true">
            {brands.map((brand) => (
              <BrandItem key={brand.id} brand={brand} copy />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
