// The section rhythm, as the components that carry it. The page's main is .site-main: its children are the page's
// sections, spaced by space-section-sm and, from 600px, space-section, with space-8 above the first unless the Home
// opener comes first (the stylesheet). .ad-stack is not used on main, since its gap would be inherited by every stack
// inside. The patterns the original proof pages space with inline styles get a site class instead (classes.ts): the
// section head (SectionHead with .site-sechead, here) and the page index (PageNav with .site-pagenav, whose links are
// raised to size-touch; the grouped listings pass it, components/ui/FilterBar/GroupedGrids.tsx). A band (the enquiry
// band) carries .ad-section, its inner padding; .ad-section is used on bands only, since on a plain section it would
// double the gap.
import type { ReactElement, ReactNode } from "react";
import { SectionHead, type SectionHeadProps } from "@/components/ui/SectionHead";
import { SECTION_HEAD_CLASS } from "./classes";

export interface SiteMainProps {
  /** The page's sections, in order. */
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

/** The section head, eyebrow then h2, spaced by .site-sechead. */
export function SiteSectionHead(props: Omit<SectionHeadProps, "className">): ReactElement {
  return <SectionHead {...props} className={SECTION_HEAD_CLASS} />;
}
