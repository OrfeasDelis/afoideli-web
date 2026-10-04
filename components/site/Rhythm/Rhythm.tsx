// M-11, the section rhythm (SITE_PLAN.md 3.5), as the components that carry it. The page's main is .site-main: its
// children are the page's sections, spaced by space-section-sm and, from 600px, space-section, with space-8 above the
// first unless the Home opener comes first (styles/site.css). .ad-stack is not used on main, since its gap would be
// inherited by every stack inside. Three patterns the proof pages space with inline styles get a site class instead:
// the section head (SectionHead with .site-sechead), the page intro (.site-pageintro) and the page index (PageNav with
// .site-pagenav, whose links are raised to size-touch, 3.9). A band carries .ad-section, its inner padding, and
// .ad-section--subtle, its ground; .ad-section is used on bands only, since on a plain section it would double the gap.
import type { ReactElement, ReactNode } from "react";
import { PageNav, type PageNavProps } from "@/components/ds/PageNav";
import { SectionHead, type SectionHeadProps } from "@/components/ds/SectionHead";
import { PAGE_NAV_CLASS, SECTION_HEAD_CLASS } from "./classes";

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

export interface PageIntroProps {
  /** The page's name: its one h1. */
  readonly title: string;
  /** One sentence, within the measure; none leaves it out. */
  readonly intro?: string;
}

/** The page intro of the pages without an artboard, as the system's category page writes it. */
export function PageIntro({ title, intro }: PageIntroProps): ReactElement {
  return (
    <div className="ad-stack site-pageintro">
      <h1 className="ad-h1">{title}</h1>
      {intro ? <p className="ad-body ad-muted ad-measure">{intro}</p> : null}
    </div>
  );
}

/** The system's section head, eyebrow then h2, spaced by .site-sechead. */
export function SiteSectionHead(props: Omit<SectionHeadProps, "className">): ReactElement {
  return <SectionHead {...props} className={SECTION_HEAD_CLASS} />;
}

/** The system's page index, spaced by .site-pagenav, its links at least size-touch. */
export function SitePageNav(props: Omit<PageNavProps, "className">): ReactElement {
  return <PageNav {...props} className={PAGE_NAV_CLASS} />;
}

export interface BandProps {
  /** The band's anchor, such as the page's enquiry form's #enquiry. */
  readonly id?: string;
  /** The id of the heading that names the band. */
  readonly labelledBy?: string;
  /** What sits inside the page width. */
  readonly children: ReactNode;
}

/** A band on the subtle ground, its content inside the page width. */
export function Band({ id, labelledBy, children }: BandProps): ReactElement {
  return (
    <section className="ad-section ad-section--subtle" id={id} aria-labelledby={labelledBy}>
      <div className="ad-wrap">{children}</div>
    </section>
  );
}
