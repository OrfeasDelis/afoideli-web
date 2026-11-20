// Whether search engines may index the site (round 17, R-29): only at the production stage, and only while the site
// password is off (proxy.ts). In the review stage, or with the password on, robots.txt disallows everything, every page
// says noindex, nofollow and the sitemap lists nothing. The origin comes from SITE_URL, which the production stage
// requires (lib/env.ts), so every address search engines are given is absolute.
import { getEnv } from "./env.ts";
import type { Env } from "./env.ts";

export type IndexingEnv = Pick<Env, "SITE_STAGE" | "SITE_URL" | "SITE_ACCESS_PASSWORD_SHA256">;

/** The site's origin when search engines may index it, else null. */
export function indexableOrigin(env: IndexingEnv = getEnv()): string | null {
  if (env.SITE_STAGE !== "production" || env.SITE_ACCESS_PASSWORD_SHA256 !== null) return null;
  return env.SITE_URL;
}

/** Whether search engines may index the site. */
export function isIndexable(env: IndexingEnv = getEnv()): boolean {
  return indexableOrigin(env) !== null;
}
