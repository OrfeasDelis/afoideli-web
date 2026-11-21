import type { MetadataRoute } from "next";
import { servedPagePaths } from "@/components/prototype/site-pages";
import { LOCALES } from "@/lib/content/constants";
import { alternatesFor } from "@/lib/content/routes";
import { indexableOrigin } from "@/lib/indexing";

// Round 17 (R-29): every page the site serves at this stage (components/prototype/site-pages.ts), in Greek and in English,
// each naming both versions and the Greek page as x-default, at absolute addresses on SITE_URL. Empty whenever the site
// may not be indexed (lib/indexing.ts): in the review stage and while the site password is on. No dates: no record says
// when it last changed.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = indexableOrigin();
  if (origin === null) return [];
  const absolute = (path: string): string => new URL(path, origin).href;
  return (await servedPagePaths()).flatMap((path) => {
    const versions = alternatesFor(path);
    const languages = { el: absolute(versions.el), en: absolute(versions.en), "x-default": absolute(versions["x-default"]) };
    return LOCALES.map((locale) => ({ url: languages[locale], alternates: { languages } }));
  });
}
