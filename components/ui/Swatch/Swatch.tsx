// Swatch, after the original template (tpl.swatch in design-system/vendor/components/bundle.js): one option of a radio
// group, a square chip with the manufacturer's material image and the name below it, with an optional note. Its
// states differ without relying on colour (design-system/vendor/30-accessibility.md): chosen, a 2px ink outline, a
// check badge and a bold name; unavailable, a diagonal stroke over the dimmed image, the note and aria-disabled;
// unknown, a dashed outline, a plus icon and the note. A chip without an image stays empty: never a tinted square,
// which would invent a colour. This is the view: the swatch group (SwatchGroup) gives each swatch its radio behaviour,
// a preview cell gives it a fixed state. A picture that is a cut-out on a plain ground lies on the page's ground with
// no box (ChipImage).
import type { ReactElement } from "react";
import type { RadioProps } from "@/components/ui/behaviour";
import { ariaFlag, cx } from "@/components/ui/html";
import { Icon } from "@/components/ui/Icon";
import type { ImageView, PreviewState } from "@/components/ui/types";
import { ChipImage } from "./ChipImage";
import type { SwatchOption, SwatchStatus } from "./options";
import { useOptionNote } from "./useOptionNote";

/** sm: 32px; lg: size-swatch-lg, 64px; the default is size-swatch, 48px. */
export type SwatchSize = "sm" | "lg";

export interface SwatchProps {
  readonly option: SwatchOption;
  readonly size?: SwatchSize;
  /** Shown as chosen, holding the group's tab stop, as tpl.swatch writes a checked option; a group passes `radio`. */
  readonly checked?: boolean;
  /** What the group's radio hook gives the option: its state, tab stop, ref and click, spread last. */
  readonly radio?: RadioProps;
  readonly state?: PreviewState;
  /**
   * The site's addition: next/image's `sizes` for a chip drawn larger than the original's, far below the fold (the tile
   * page's slabs). Given, the image loads lazily at that slot's width; left out, it loads at once at its own width, as
   * the original tpl.swatch's chips do.
   */
  readonly imageSizes?: string;
}

interface ChipProps {
  readonly swatch: ImageView;
  readonly status: SwatchStatus;
  readonly imageSizes?: string;
}

/** The chip's content: the material image, decorative; else the plus of an unknown option; else nothing. */
function Chip({ swatch, status, imageSizes }: ChipProps): ReactElement | null {
  if (swatch?.src) {
    return <ChipImage swatch={swatch} {...(imageSizes === undefined ? {} : { imageSizes })} />;
  }
  return status === "unknown" ? <Icon name="plus" className="ad-icon--sm" /> : null;
}

export function Swatch({ option, size, checked = false, radio, state, imageSizes }: SwatchProps): ReactElement {
  const note = useOptionNote()(option);
  const status = option.status ?? "documented";
  const unavailable = status === "unavailable";
  return (
    <button
      type="button"
      role="radio"
      className={cx(
        "ad-swatch",
        size && `ad-swatch--${size}`,
        unavailable && "ad-swatch--unavailable",
        status === "unknown" && "ad-swatch--unknown",
        state,
      )}
      aria-checked={ariaFlag(checked)}
      tabIndex={checked ? 0 : -1}
      aria-disabled={unavailable ? "true" : undefined}
      {...radio}
    >
      <span className="ad-swatch__chip">
        <Chip swatch={option.swatch} status={status} imageSizes={imageSizes} />
      </span>
      <span className="ad-swatch__name">
        {option.name}
        {note ? <span className="ad-swatch__note">{note}</span> : null}
      </span>
    </button>
  );
}
