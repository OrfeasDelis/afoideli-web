// M-1, the opener figure (SITE_PLAN.md 3.5; deviation 6 in 3.8): the Home page's opening photograph, which runs to the
// window's edge. figure.site-bleed sits directly in main, outside .ad-wrap, so it spans .ad-page; when it comes first,
// main's top padding is taken back and it meets the header (styles/site.css). Its frame is the system's .ad-media--wide:
// 4:5 below 1024px, aspect-wide from 1024px. No text sits on the image. The caption row comes back inside the page
// width (figcaption.ad-wrap): the products named by role on the left, an optional arrow link on the right, wrapping
// below one another when the row is narrow. The image loads at once: it opens the page.
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ds/Button";
import { Media, SIZES_FULL } from "@/components/ds/Media";
import type { ImageView, LinkView } from "@/components/ds/types";

export interface OpenerFigureProps {
  /** The opening photograph, its alt text describing the scene and naming the product; null shows the placeholder. */
  readonly image: ImageView;
  /** The caption naming the products by role, in the page's language. */
  readonly caption: string;
  /** An arrow link on the caption row's right. */
  readonly link?: LinkView;
}

export function OpenerFigure({ image, caption, link }: OpenerFigureProps): ReactElement {
  return (
    <figure className="site-bleed">
      <Media image={image} ratio="wide" eager sizes={SIZES_FULL} />
      <figcaption className="ad-wrap site-bleed__caption">
        <p className="ad-caption">{caption}</p>
        {link ? <ArrowLink href={link.href}>{link.label}</ArrowLink> : null}
      </figcaption>
    </figure>
  );
}
