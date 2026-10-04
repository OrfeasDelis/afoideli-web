// Two parts of the range explorer (tpl.explorer; bundle.css section 13). The close-up: the chosen pair's material image
// covering the 4:5 frame, eager as the template writes it, with a tag naming the pair on a solid band; a missing image
// shows the system's dot grid and «Εικόνα σε αναμονή» (Media), never a stand-in. The size list: «Διαθέσιμα μεγέθη»
// with the pair, the rows of the chosen surface with the colour's codes, then the legend, which comes from the record
// (formatLegend), not from the interface dictionary (SITE_PLAN.md M-6, 3.6 item 9).
import Image from "next/image";
import type { ReactElement } from "react";
import { Media } from "@/components/ds/Media";
import type { ImageView } from "@/components/ds/types";
import { FormatRows, type FormatRowView } from "./FormatRows";

export interface CloseUpProps {
  readonly image: ImageView;
  /** The scene, naming the collection, colour and surface («Pierre Vive Loire Noble, κοντινό υλικού»). */
  readonly alt: string;
  /** The pair, «Loire · Noble». */
  readonly tag: string;
}

export function CloseUp({ image, alt, tag }: CloseUpProps): ReactElement {
  return (
    <div className="ad-explorer__media">
      {image?.src ? (
        <Image
          src={image.src}
          alt={alt}
          width={image.width}
          height={image.height}
          loading="eager"
          style={image.position ? { objectPosition: image.position } : undefined}
        />
      ) : (
        <Media image={null} ratio="4x5" />
      )}
      <span className="ad-explorer__tag">{tag}</span>
    </div>
  );
}

export interface SizeListProps {
  /** «Διαθέσιμα μεγέθη». */
  readonly heading: string;
  /** The pair, «Loire · Noble», shown in brackets after the heading. */
  readonly tag: string;
  readonly rows: readonly FormatRowView[];
  /** The record's legend as one line; none leaves it out. */
  readonly legend?: string;
}

export function SizeList({ heading, tag, rows, legend }: SizeListProps): ReactElement {
  return (
    <div>
      <p className="ad-label" style={{ marginBottom: "8px" }}>
        {`${heading} `}
        <span className="ad-muted">{`(${tag})`}</span>
      </p>
      <div className="ad-formatlist">
        <FormatRows rows={rows} />
      </div>
      {legend ? (
        <p className="ad-caption" style={{ marginTop: "8px" }}>
          {legend}
        </p>
      ) : null}
    </div>
  );
}
