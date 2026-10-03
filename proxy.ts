import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Rewrites unprefixed paths to the Greek pages and redirects /el/… to the unprefixed path.
export default createMiddleware(routing);

export const config = {
  // Every path except Next internals and files with an extension (sitemap.xml, robots.txt, media).
  matcher: "/((?!_next|_vercel|.*\\..*).*)",
};
