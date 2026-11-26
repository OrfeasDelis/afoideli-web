import type { MetadataRoute } from "next";
import { indexableOrigin } from "@/lib/indexing";

// Search engines may crawl the site only at the production stage with the site password off (lib/indexing.ts).
// robots.txt then allows the pages, keeps crawlers off the agent API and names the sitemap; otherwise it disallows
// everything. Read on every request, as the pages are, so that it follows the running server's settings and never the
// build's.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = indexableOrigin();
  if (origin === null) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: "/api" }, sitemap: `${origin}/sitemap.xml` };
}
