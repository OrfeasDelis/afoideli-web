// The site's security headers, in one place: the Content-Security-Policy that proxy.ts gives every page with that
// response's own nonce, and the headers next.config.ts gives every response (pages, files, /_next/*, the image optimizer,
// errors). Pure: no Next.js import and no environment read; the caller says whether it runs under next dev. The agent
// API (app/api/, lib/agent-api) answers JSON and needs no page policy: every /api response takes commonSecurityHeaders and
// API_HEADERS (a policy of its own, default-src 'none'; frame-ancestors 'none', and Cache-Control: no-store), given by
// next.config.ts's rule for /api and set again by the API's own responses with the same values, and proxy.ts leaves its
// paths out of next-intl's routing and of the page policy.
//
// Why a nonce, and why every page is rendered for its request (app/[locale]/layout.tsx). Each page carries its React
// payload in inline scripts (self.__next_f.push). A script-src without 'unsafe-inline' blocks them unless each carries
// the response's nonce or its hash. Next.js puts the nonce on every script it renders when the request's policy names
// one, but only while it renders: a page prerendered at build time is sent as it was built, without it. Next's
// experimental SRI adds integrity attributes to the <script src> tags only, so under script-src 'self' the inline payload
// is still blocked and React never hydrates (tried on Next.js 16.4.6). Hence a nonce per request.

import { MEDIA_FOLDER } from "../media-base.ts";
import { IMAGE_FOLDERS } from "./images.ts";
import { ROUTE_FILES } from "./paths.ts";

export type RuntimeMode = "production" | "development";

export interface HeaderEntry {
  readonly key: string;
  readonly value: string;
}

/** A rule of next.config.ts's headers(), in Next.js's own shape: fresh arrays the caller may keep. */
export interface HeaderRule {
  source: string;
  headers: HeaderEntry[];
}

export const CONTENT_SECURITY_POLICY = "Content-Security-Policy";

/**
 * The one inline stylesheet the policy admits: Next.js's own 404 page, which answers where no Not found page of the site
 * stands above the address (the preview route, app/[locale]/ds-preview/, in a build with DS_PREVIEW off and for a name it
 * has no page of; every other address has the site's own, in both languages), writes it from the client, where it can
 * carry no nonce. The hash
 * is of the stylesheet in next/dist/client/components/http-access-fallback/error-fallback.js; tests/security/headers.test.ts
 * recomputes it from the installed Next.js, so an upgrade that changes the stylesheet fails there, not in a browser.
 */
export const NEXT_NOT_FOUND_STYLE_HASH = "'sha256-Z5XTK23DFuEMs0PwnyZDO9SWxemQ5HxcpVaBNuUJyWY='";

const SELF = "'self'";
const NONE = "'none'";
const UNSAFE_INLINE = "'unsafe-inline'";

const NONCE_BYTES = 16;
/** Base64, as createNonce writes it: nothing that could end the nonce's source or its directive. */
const NONCE_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/u;

/** Two years, the length the browsers' preload list asks for. Joining that list is the site owner's decision. */
const HSTS_MAX_AGE_SECONDS = 63_072_000;

/**
 * The powerful browser features the site never uses, each turned off for its pages and anything they could embed. Only
 * names Chromium recognises (document.featurePolicy.features() in Chromium 153), since it reports any other as an error.
 * "bluetooth" is left out, since Chrome reports it as an unrecognised feature in the console of every page; a feature
 * the browser does not recognise is one the policy cannot turn off there either.
 */
const UNUSED_FEATURES: readonly string[] = [
  "accelerometer", "autoplay", "browsing-topics", "camera", "captured-surface-control", "clipboard-read",
  "clipboard-write", "compute-pressure", "digital-credentials-get", "display-capture", "encrypted-media", "fullscreen",
  "gamepad", "geolocation", "gyroscope", "hid", "identity-credentials-get", "idle-detection", "keyboard-map", "local-fonts",
  "magnetometer", "microphone", "midi", "otp-credentials", "payment", "picture-in-picture", "publickey-credentials-create",
  "publickey-credentials-get", "screen-wake-lock", "serial", "storage-access", "usb", "window-management", "xr-spatial-tracking",
];

/** The mode a NODE_ENV value stands for: only next dev ("development") relaxes anything; every other value is production. */
export function runtimeMode(nodeEnv: string | undefined): RuntimeMode {
  return nodeEnv === "development" ? "development" : "production";
}

/** Fills the array it is given with random bytes and returns it. */
export type RandomFill = (bytes: Uint8Array) => Uint8Array;

const cryptoFill: RandomFill = (bytes) => crypto.getRandomValues(bytes);

/** A response's nonce: sixteen random bytes in base64, new for every response. */
export function createNonce(fill: RandomFill = cryptoFill): string {
  const bytes = fill(new Uint8Array(NONCE_BYTES));
  return btoa(String.fromCharCode(...bytes));
}

type Directive = readonly [name: string, sources: readonly string[]];

function directives(mode: RuntimeMode, nonce: string, pictureStore: string | null): readonly Directive[] {
  const dev = mode === "development";
  return [
    // Whatever no directive below names: this origin only.
    ["default-src", [SELF]],
    // Scripts only with this response's nonce, which Next.js puts on every script it renders; the chunks those scripts
    // load are trusted through 'strict-dynamic', under which browsers ignore 'self' (kept for any that do not know it).
    // An injected script, inline or from this origin, does not run. next dev adds 'unsafe-eval': React's development
    // build evaluates code to rebuild server error stacks (Next.js's CSP guide); its production build never does.
    ["script-src", [SELF, `'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])]],
    // Stylesheets from this origin; the browsers the site supports read the two directives below in its place.
    ["style-src", [SELF]],
    // <style> elements: the site writes none. Next.js's own 404 stylesheet is admitted by its hash. next dev's overlay
    // writes its own, so there the hash gives way to 'unsafe-inline' (beside a hash, browsers ignore 'unsafe-inline').
    ["style-src-elem", dev ? [SELF, UNSAFE_INLINE] : [SELF, NEXT_NOT_FOUND_STYLE_HASH]],
    // style="…" attributes: next/image writes them on every image (color:transparent, and a fill image's box), and a few
    // components set a position or a custom property. An attribute cannot carry a nonce, and a hash per attribute value
    // would need 'unsafe-hashes' and a list of every value. CSS cannot run script, so this is the one relaxation.
    ["style-src-attr", [UNSAFE_INLINE]],
    // Images from this origin, and the data: images of the ticks the stylesheet draws in checked boxes (.ad-check,
    // .ad-consent); with MEDIA_BASE_URL set, also the picture store's /media/ folder alone (lib/media-base.ts), whose
    // pictures the optimizer serves from this origin and any page may still load directly. Without it, no other host.
    ["img-src", [SELF, "data:", ...(pictureStore === null ? [] : [`${pictureStore}${MEDIA_FOLDER}`])]],
    // Manrope, self-hosted through next/font/local.
    ["font-src", [SELF]],
    // Next.js's own fetches of page payloads; under next dev also its HMR socket, which 'self' covers.
    ["connect-src", [SELF]],
    // Nothing the site shows needs these: no video or sound, no plugin, no frame, no worker, no web app manifest.
    ["media-src", [NONE]],
    ["object-src", [NONE]],
    ["frame-src", [NONE]],
    ["worker-src", [NONE]],
    ["manifest-src", [NONE]],
    // No <base> may move the page's relative addresses elsewhere; forms post only here; no site may frame a page.
    ["base-uri", [SELF]],
    ["form-action", [SELF]],
    ["frame-ancestors", [NONE]],
  ];
}

/**
 * The policy of one page response, with its nonce, and the picture store's origin when MEDIA_BASE_URL is set (an
 * origin lib/media-base.ts has checked: https, a host, nothing else). upgrade-insecure-requests is left out: the local
 * review copy is served over plain http, on localhost and on the machine's address in the local network, and on the
 * latter Chromium upgrades every image and script request to https, which nothing answers. It belongs to an HTTPS host,
 * where the site's same-origin addresses gain nothing from it.
 */
export function contentSecurityPolicy(mode: RuntimeMode, nonce: string, pictureStore: string | null = null): string {
  if (!NONCE_PATTERN.test(nonce)) throw new Error("contentSecurityPolicy: the nonce must be base64, as createNonce writes it");
  if (pictureStore !== null && !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/u.test(pictureStore)) {
    throw new Error("contentSecurityPolicy: the picture store must be an https origin, as lib/media-base.ts reads MEDIA_BASE_URL");
  }
  return directives(mode, nonce, pictureStore)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

/**
 * The headers of every response. HSTS only in production: browsers ignore it over plain http anyway, and next dev with
 * --experimental-https would otherwise pin localhost to https for two years. No includeSubDomains and no preload: they
 * would pin every subdomain of the owner's domain the first time the site is seen over HTTPS; the owner adds them at the
 * edge once every subdomain is on HTTPS (docs/agent-api.md).
 */
export function commonSecurityHeaders(mode: RuntimeMode): readonly HeaderEntry[] {
  const hsts: readonly HeaderEntry[] = mode === "production" ? [{ key: "Strict-Transport-Security", value: `max-age=${HSTS_MAX_AGE_SECONDS}` }] : [];
  return [
    ...hsts,
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // frame-ancestors says the same to browsers that read CSP; this is for those that do not.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    // No other site may embed the site's files, among them the suppliers' photographs, whose rights are unconfirmed.
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "Permissions-Policy", value: UNUSED_FEATURES.map((feature) => `${feature}=()`).join(", ") },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];
}

/** The policy of every API response: JSON for server-side callers, nothing in it may load anything or be framed. */
export const API_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'";

/**
 * The headers an /api response carries besides the common ones. next.config.ts's rule puts them on every /api response
 * before the route handler runs, and Next.js then keeps a header already set over the handler's own (send-response.js),
 * so the handler (lib/agent-api/envelope.ts) sets these same values: the two never disagree.
 */
export const API_HEADERS: readonly HeaderEntry[] = [
  { key: CONTENT_SECURITY_POLICY, value: API_CONTENT_SECURITY_POLICY },
  { key: "Cache-Control", value: "no-store" },
];

/**
 * The policy of every file in public/'s folders of photographs, logos and documents (which the agent API can add to), of
 * the build's own files under /_next/static/ (and of what Next.js answers there for a file it does not have: an HTML page
 * with inline scripts), of the image optimizer's answers, of robots.txt and the sitemap, and of proxy.ts's own
 * answers about files: opened on its own, such a file is a document that may load nothing and run nothing (an SVG can
 * carry script), in a sandbox. Shown as a picture in a page, or loaded by a page as its script, style or font, it is no
 * document, and the page's policy alone applies.
 */
export const FILE_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'; sandbox";
export const FILE_HEADERS: readonly HeaderEntry[] = [{ key: CONTENT_SECURITY_POLICY, value: FILE_CONTENT_SECURITY_POLICY }];

/** Every PDF is a download, never a document the browser shows in a tab. */
export const DOWNLOAD_HEADERS: readonly HeaderEntry[] = [{ key: "Content-Disposition", value: "attachment" }];

/**
 * A rule's source for the files of a folder: every path under it whose last segment has an extension. /brands/,
 * /categories/ and /showrooms/ are also the addresses of pages (/brands/kronos), which have none, so the file policy never
 * reaches a page. Next.js matches a source against the path as written, so proxy.ts refuses a file's path that holds an
 * escape (/%6Dedia/…), which would reach the file without this rule.
 */
export function fileSource(folder: string): string {
  return `${folder}:file*.:extension`;
}

const copied = (headers: readonly HeaderEntry[]): HeaderEntry[] => headers.map((header) => ({ ...header }));

/** Next.js's own files: every path under /_next/static/ is a file of the build, or the answer for one it does not have. */
export const BUILD_FILES_SOURCE = "/_next/static/:path*";
/** The image optimizer: its pictures carry a policy of Next.js's own, its refusals none. */
export const OPTIMIZER_SOURCE = "/_next/image";

/**
 * next.config.ts's headers(): the common headers on every path, the API's own on /api, the file policy on the files of
 * the media folders, on the build's files, on the image optimizer and on the dotted routes (robots.txt, the sitemap),
 * and the download header on every PDF. The page policy is proxy.ts's, since it needs a nonce.
 */
export function securityHeaderRules(mode: RuntimeMode): HeaderRule[] {
  return [
    { source: "/:path*", headers: copied(commonSecurityHeaders(mode)) },
    { source: "/api/:path*", headers: copied(API_HEADERS) },
    ...IMAGE_FOLDERS.map((folder) => ({ source: fileSource(folder), headers: copied(FILE_HEADERS) })),
    { source: BUILD_FILES_SOURCE, headers: copied(FILE_HEADERS) },
    { source: OPTIMIZER_SOURCE, headers: copied(FILE_HEADERS) },
    ...ROUTE_FILES.map((path) => ({ source: path, headers: copied(FILE_HEADERS) })),
    { source: "/:path*.pdf", headers: copied(DOWNLOAD_HEADERS) },
  ];
}
