// Whether search engines may index the site: only at the production stage, and only while neither site password is on
// (proxy.ts: the browser's own prompt, SITE_ACCESS_PASSWORD_SHA256, or the password page, SITE_PASSWORD). In the review
// stage, or with a password on, robots.txt disallows everything, every page says noindex, nofollow and the sitemap lists
// nothing; and every answer of the proxy and the API, files, redirects and refusals included, carries X-Robots-Tag:
// noindex, nofollow (proxy.ts for every path it runs for, lib/agent-api/index.ts for /api). What Next.js or Node.js
// answers before either runs carries none: Next.js's 308 for a trailing or doubled slash, its 500 to TRACE, the 500 of
// a server whose environment its start hook refuses, and Node.js's 400 or 431 to a request it cannot read; none holds a
// page or a file. The origin comes from SITE_URL, which the production stage requires (lib/env.ts), so every address
// search engines are given is absolute.
import type { Stage } from "./content/constants.ts";
import { getEnv, parseSiteAccessEnv } from "./env.ts";
import type { Env } from "./env.ts";
import { switchStage } from "./preview.ts";

export type IndexingEnv = Pick<Env, "SITE_STAGE" | "SITE_URL" | "SITE_ACCESS_PASSWORD_SHA256" | "SITE_PASSWORD">;

/** The two password settings: the browser's own prompt's digest and the password page's password. */
export type PasswordEnv = Pick<Env, "SITE_ACCESS_PASSWORD_SHA256" | "SITE_PASSWORD">;

/** The header every answer carries while the site may not be indexed, and its value. */
export const ROBOTS_TAG = "X-Robots-Tag";
export const NO_INDEX = "noindex, nofollow";

/** Whether a site password is on, either of the two. */
export function passwordOn(env: PasswordEnv): boolean {
  return env.SITE_ACCESS_PASSWORD_SHA256 !== null || env.SITE_PASSWORD !== null;
}

/** The site's origin when search engines may index it, else null. */
export function indexableOrigin(env: IndexingEnv = getEnv()): string | null {
  if (env.SITE_STAGE !== "production" || passwordOn(env)) return null;
  return env.SITE_URL;
}

/** Whether search engines may index the site. */
export function isIndexable(env: IndexingEnv = getEnv()): boolean {
  return indexableOrigin(env) !== null;
}

/**
 * Whether every answer must carry X-Robots-Tag: at any stage but production, and while a password is on. The stage is
 * the build's; the passwords are the running server's, which may change without a build.
 */
export function answersClosed(stage: Stage, passwords: PasswordEnv): boolean {
  return stage !== "production" || passwordOn(passwords);
}

/**
 * answersClosed for this server now: the stage its build was made with (lib/preview.ts) and the password settings of
 * `source`, the process's environment by default, read alone (parseSiteAccessEnv), so that a wrong setting they do not
 * use changes nothing here. When those settings cannot be read, closed: the proxy then answers every page 500 anyway.
 */
export function closedNow(source: Readonly<Record<string, string | undefined>> = process.env): boolean {
  try {
    return answersClosed(switchStage(), parseSiteAccessEnv(source));
  } catch {
    return true;
  }
}
