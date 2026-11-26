// The logo block of the original Logo preview (.ad-logo-zone and .ad-logo): the lockup at a given width, inside its
// clear space, on its own ground. The preview draws every lockup and size this way; the component gallery shows it and
// no page does. The width is never below size-logo-min, where the light top line breaks up on 1× screens (the original
// Logo README). Its decorative image takes alt="", as the preview writes it.
import Image from "next/image";
import { useLocale } from "next-intl";
import type { ReactElement } from "react";
import { cx } from "@/components/ui/html";
import { lockupFor, type LogoGround } from "./lockups";

/** size-logo-min: the logo's smallest digital width, in pixels. */
export const LOGO_MIN_WIDTH = 128;
/** The clear space X at the header's size, in pixels: 0.35 of the logo's height (the original Logo README). */
const HEADER_CLEAR_SPACE = 14;

export interface LogoZoneProps {
  /** The ground: light (the default) takes the ink lockup on the page's surface, ink the paper one on ink. */
  readonly ground?: LogoGround;
  /** The logo's width in pixels (--ad-logo-w), at least LOGO_MIN_WIDTH. */
  readonly width: number;
  /** The clear space on every side, in pixels (--ad-x): the header's 14px unless given. */
  readonly clearSpace?: number;
  /** Outlines the zone, as the preview does to show the clear space. */
  readonly guide?: boolean;
}

export function LogoZone({ ground = "light", width, clearSpace = HEADER_CLEAR_SPACE, guide = false }: LogoZoneProps): ReactElement {
  const locale = useLocale();
  if (width < LOGO_MIN_WIDTH) {
    throw new RangeError(`The logo is ${width}px wide; it is never narrower than size-logo-min (${LOGO_MIN_WIDTH}px)`);
  }
  return (
    <div
      className={cx("ad-logo-zone", ground === "ink" && "ad-logo-zone--ink", guide && "ad-logo-zone--guide")}
      style={{ "--ad-x": `${clearSpace}px` }}
    >
      <Image className="ad-logo" src={lockupFor(locale, ground)} alt="" loading="eager" style={{ "--ad-logo-w": `${width}px` }} />
    </div>
  );
}
