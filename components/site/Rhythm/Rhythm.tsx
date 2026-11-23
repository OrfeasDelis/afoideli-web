// M-11, the section rhythm (SITE_PLAN.md 3.5), as the components that carry it. The page's main is .site-main: its
// children are the page's sections, spaced by space-section-sm and, from 600px, space-section, with space-8 above the
// first unless the Home opener comes first (styles/site.css). .ad-stack is not used on main, since its gap would be
// inherited by every stack inside. The patterns the proof pages space with inline styles get a site class instead: the
// section head (SectionHead with .site-sechead, here) and the page index (PageNav with .site-pagenav, whose links are raised
// to size-touch, 3.9; the grouped listings pass it, components/ds/FilterBar/GroupedGrids.tsx). A band (the enquiry band)
// carries .ad-section, its inner padding; .ad-section is used on bands only, since on a plain section it would double the gap.
import type { ReactElement, ReactNode } from "react";
import { SectionHead, type SectionHeadProps } from "@/components/ds/SectionHead";
import { SECTION_HEAD_CLASS } from "./classes";

export interface SiteMainProps {
  /** The page's sections, in the order of SITE_PLAN.md 3.3. */
  readonly children: ReactNode;
}

/** The page's one main, #main, which the skip link jumps to. */
export function SiteMain({ children }: SiteMainProps): ReactElement {
  return (
    <main id="main" className="site-main">
      {children}
    </main>
  );
}

/** The system's section head, eyebrow then h2, spaced by .site-sechead. */
export function SiteSectionHead(props: Omit<SectionHeadProps, "className">): ReactElement {
  return <SectionHead {...props} className={SECTION_HEAD_CLASS} />;
}
