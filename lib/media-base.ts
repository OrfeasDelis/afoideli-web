// Where the records' pictures are served from: MEDIA_BASE_URL, one setting for every picture address the site writes.
// Unset, the site serves them itself from public/media, exactly as it always has: every address is the records' own path,
// /media/<brand>/<folder>/<name>.webp, and no page differs by a byte. Set, it is the origin of the picture store (the Vercel
// Blob store, which holds public/media under the same paths: npm run media:upload), and every address of a file under
// /media/ is that origin followed by the same path: the pages' pictures and swatches, the colour charts' links, the
// search's thumbnails, the configurators' pictures and a showroom's structured data. The image optimizer is then allowed
// that one host, over https, under /media/ alone and through no redirect (images.remotePatterns, next.config.ts), and
// the page policy admits its /media/ folder for images (lib/security/headers.ts). The pictures of the other folders of
// public/ (the logos, the category, showroom and landing photographs) stay the site's own files, in git, whatever the
// setting.
//
// The value is an origin and nothing else, written exactly as one: https, a host (and a port, if any), no user or
// password, no path, no trailing slash, no query and no hash. Anything else is refused, as the site starts and as it is
// built (lib/env.ts, next.config.ts): the site fails closed rather than write addresses that lead nowhere, or that carry
// a password. A message never repeats the value, since a wrong one may hold a password. The build writes its value into
// itself (next.config.ts's env), as it writes SITE_STAGE, and the server refuses to run with another
// (lib/stage-guard.ts), since the optimizer's allowed host and the browser's code are the build's. Pure: no import, for
// the browser reads it too (the saved list's check, lib/security/images.ts).

/** The folder of public/ whose files the picture store holds, as the records' addresses begin. */
export const MEDIA_FOLDER = "/media/";

const FORM = "must be the picture store's origin, written https://<host> (for a Vercel Blob store, https://<store id>.public.blob.vercel-storage.com)";

/** What is wrong with a value of MEDIA_BASE_URL, in words that never repeat it; null when it is an origin written as one. */
export function mediaBaseProblem(value: string): string | null {
  if (!URL.canParse(value)) return `${FORM}: it is not an address`;
  const url = new URL(value);
  if (url.protocol !== "https:") return `${FORM}: it must begin https://`;
  if (url.username !== "" || url.password !== "") return `${FORM}: it must hold no user or password`;
  if (url.search !== "" || url.hash !== "" || value.includes("?") || value.includes("#")) return `${FORM}: it must hold no query and no hash`;
  if (url.pathname !== "/") return `${FORM}: it must hold no path`;
  if (!/^[a-z0-9.-]+$/u.test(url.hostname)) return `${FORM}: it must name its host by name`;
  if (value !== url.origin) return `${FORM}: written exactly so, in lower case, with no trailing slash and no default port`;
  return null;
}

/** MEDIA_BASE_URL read: null when it is not set or empty, else the store's origin; throws, with the variable's name, otherwise. */
export function parseMediaBase(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") return null;
  const problem = mediaBaseProblem(trimmed);
  if (problem !== null) throw new Error(`MEDIA_BASE_URL ${problem}`);
  return trimmed;
}

/**
 * The value the site was built with: next.config.ts writes the build's own in place of this literal read, in the server's
 * code and the browser's alike; under Node tooling and tests, nothing is built in, and it is the process's.
 */
export function builtMediaBase(): string | null {
  return parseMediaBase(process.env.MEDIA_BASE_URL);
}

/** A picture's address: a file under /media/ is the store's, with MEDIA_BASE_URL set; any other address is as it is. */
export function mediaAddress(base: string | null, path: string): string {
  return base !== null && path.startsWith(MEDIA_FOLDER) ? `${base}${path}` : path;
}

/** A pattern of images.remotePatterns, in Next.js's shape. */
export interface RemoteImagePattern {
  protocol: "https";
  hostname: string;
  port: string;
  pathname: string;
  search: string;
}

/**
 * images.remotePatterns: none without the setting, so the optimizer fetches from no other site; with it, the store's one
 * host, over https, its /media/ folder alone, with no query. Fresh objects, which next.config.ts hands to Next.js.
 */
export function mediaRemotePatterns(base: string | null): RemoteImagePattern[] {
  if (base === null) return [];
  const url = new URL(base);
  return [{ protocol: "https", hostname: url.hostname, port: url.port, pathname: `${MEDIA_FOLDER}**`, search: "" }];
}
