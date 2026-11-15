"use client";
// The prototype's frame around every page, the div.site-frame that scopes the site's own styles (styles/site.css; it draws no
// box, display: contents). It knows the route so that on Home alone the header lies over the opener's photograph (round 12:
// the user chose a transparent header there, knowing it departs from the design system's logo and text-on-image rules):
// data-header="over". The middleware rewrites / to /el and the page is prerendered, so both are Home; the server HTML and the
// hydrated page agree because usePathname gives the same path in both. Every other path leaves the frame as it was.
import { usePathname } from "next/navigation";
import type { ReactElement, ReactNode } from "react";

/** The addresses at which Home is served: the root, and the rewrite the middleware makes of it. */
const HOME_PATHS: readonly string[] = ["/", "/el"];

/** Whether the path is Home: the page whose opener photograph the header lies over (FrameNav reads it for the header's variant). */
export function isHomePath(pathname: string): boolean {
  return HOME_PATHS.includes(pathname);
}

export function SiteFrame({ children }: { readonly children: ReactNode }): ReactElement {
  const isHome = isHomePath(usePathname());
  return (
    <div className="site-frame" data-header={isHome ? "over" : undefined}>
      {children}
    </div>
  );
}
