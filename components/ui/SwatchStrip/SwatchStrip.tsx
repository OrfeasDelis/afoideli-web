// The system's swatch strip, tpl.swatchStrip in bundle.js (CollectionCard README; bundle.css .ad-swatchstrip): a
// collection card's colours as up to six chips of the manufacturer's own material images at size-swatch-sm, then «+n»
// for the rest. It is not interactive. The list is named by every colour, each chip carries its colour's name as a
// tooltip, and so the images are decorative. A colour without a material image keeps an empty chip: never a painted
// one. The images are next/image, which bundle.css sizes to fill their chip. It is server markup with no behaviour; the
// «+n» counts the colours past the maximum, which must be a positive whole number (step 1.9).
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { ImageView } from "@/components/ui/types";

/** The system shows six chips, then the count of the rest. */
const MAX_SWATCHES = 6;

export interface SwatchStripColour {
  /** The colour's name, exactly as the manufacturer writes it. */
  readonly name: string;
  /** The manufacturer's material image, or null. Its alt text is not used: the chip is decorative. */
  readonly swatch: ImageView;
}

export interface SwatchStripProps {
  /** The colours, in the collection's order; none renders nothing. */
  readonly colours: readonly SwatchStripColour[];
  /** How many chips to show before the count of the rest: six unless a template asks otherwise. */
  readonly max?: number;
}

export function SwatchStrip({ colours, max = MAX_SWATCHES }: SwatchStripProps): ReactElement | null {
  const t = useTranslations("ds");
  if (!Number.isInteger(max) || max < 1) throw new RangeError(`SwatchStrip shows a positive whole number of chips, not ${max}`);
  if (colours.length === 0) return null;
  const shown = colours.slice(0, max);
  const rest = colours.length - shown.length;
  return (
    <ul className="ad-swatchstrip" aria-label={`${t("colours")}: ${colours.map((colour) => colour.name).join(", ")}`}>
      {shown.map(({ name, swatch }, index) => (
        <li key={index} title={name}>
          {swatch && <Image src={swatch.src} alt="" width={swatch.width} height={swatch.height} loading="lazy" />}
        </li>
      ))}
      {rest > 0 && (
        <li className="ad-swatchstrip__more" aria-hidden="true">
          {`+${rest}`}
        </li>
      )}
    </ul>
  );
}
