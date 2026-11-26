// Icon, as the original bundle.js's AfoiDeli.icon(name, cls) draws it: an inline svg on the 20 × 20 grid, hidden from
// assistive technology and never focusable, stroked in the text colour by the stylesheet (.ad-icon), so it follows
// ink, paper and the error colour. Icons pair with words; an icon-only button carries an aria-label (IconButton).
import type { ReactElement } from "react";
import { cx } from "@/components/ui/html";
import { ICON_SHAPES, type IconName, type IconShape } from "./paths";

export interface IconProps {
  readonly name: IconName;
  /** A class after ad-icon: ad-icon--sm inside chips and captions, or a component's own (ad-i-on, ad-i-off). */
  readonly className?: string;
}

function renderShape(shape: IconShape, index: number): ReactElement {
  if (shape.shape === "circle") return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} />;
  return <path key={index} d={shape.d} fill={shape.fill} />;
}

export function Icon({ name, className }: IconProps): ReactElement {
  return (
    <svg className={cx("ad-icon", className)} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {ICON_SHAPES[name].map(renderShape)}
    </svg>
  );
}
