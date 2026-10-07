// The system's EditorialSplit, tpl.editorial in bundle.js (README; bundle.css .ad-editorial): an image and a short
// text that explain a material, a detail or an application, ending in the products shown. From 1024px the image takes
// seven of the twelve columns and the text four, bottom-aligned; the reverse form swaps the sides. The frame is 3:2
// (aspect-editorial), or 4:5 for the product page's detail split (SITE_PLAN.md 3.8, deviation 8), and the photograph
// covers it from its position. The text is the eyebrow with its lead rule, the h2, two to four sentences, the
// «Στη φωτογραφία» list and an optional arrow link. On catalogue pages the split comes after the range, never before.
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ds/Button";
import { Eyebrow } from "@/components/ds/Eyebrow";
import { cx } from "@/components/ds/html";
import { Media, SIZES_HALF, type MediaRatio } from "@/components/ds/Media";
import { Shown, type ShownItem } from "@/components/ds/Shown";
import type { ImageView, LinkView } from "@/components/ds/types";

/** 3:2, the system's editorial ratio, or 4:5 for the product page's detail split (SITE_PLAN.md 3.8, deviation 8). */
export type EditorialRatio = Extract<MediaRatio, "3x2" | "4x5">;

export interface EditorialSplitProps {
  /** The photograph, positioned so that the products the list names stay in the frame; null shows the dot grid. */
  readonly image: ImageView;
  /** The frame's ratio; 3:2 by default. */
  readonly ratio?: EditorialRatio;
  /** Puts the image on the right and the text on the left. */
  readonly reverse?: boolean;
  /** The section tag; without one, no eyebrow and so no lead rule is drawn, since the lead rule never stands alone. */
  readonly eyebrow?: string;
  /** The h2. */
  readonly title: string;
  /** Two to four sentences about the material and the space. */
  readonly body: string;
  /** What the photograph shows, by role (Shown); with none, the list is left out. */
  readonly shown?: readonly ShownItem[];
  /** An arrow link after the list. */
  readonly link?: LinkView;
}

export function EditorialSplit({
  image,
  ratio = "3x2",
  reverse = false,
  eyebrow,
  title,
  body,
  shown = [],
  link,
}: EditorialSplitProps): ReactElement {
  return (
    <section className={cx("ad-editorial", reverse && "ad-editorial--reverse")}>
      <figure className="ad-editorial__media">
        <Media image={image} ratio={ratio} sizes={SIZES_HALF} />
      </figure>
      <div className="ad-editorial__text">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h2 className="ad-h2">{title}</h2>
        <p className="ad-body">{body}</p>
        <Shown items={shown} />
        {link ? <ArrowLink href={link.href}>{link.label}</ArrowLink> : null}
      </div>
    </section>
  );
}
