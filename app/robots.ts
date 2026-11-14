import type { MetadataRoute } from "next";

// The review stage (SITE_PLAN.md 1.3): robots.txt disallows everything and there is no sitemap.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
