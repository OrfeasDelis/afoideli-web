"use client";
// The prototype's frame around every page, the div.site-frame that scopes the site's own styles (styles/site.css and the Floor + Bath
// restyle layer, styles/floor-bath/restyle*.css; it draws no box, display: contents). Round 13 removed the data-header="over" mark it
// used to carry on Home: nothing in the styles reads it, and the header's variant comes from FrameNav through isHomePath below.
import type { ReactElement, ReactNode } from "react";

/** The addresses at which Home is served: the root, the rewrite the middleware makes of it, and English Home (round 17). */
const HOME_PATHS: readonly string[] = ["/", "/el", "/en"];

/** Whether the path is Home: the page whose opener photograph the header lies over (FrameNav reads it for the header's variant). */
export function isHomePath(pathname: string): boolean {
  return HOME_PATHS.includes(pathname);
}

export function SiteFrame({ children }: { readonly children: ReactNode }): ReactElement {
  return <div className="site-frame">{children}</div>;
}
