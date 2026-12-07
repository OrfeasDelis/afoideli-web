import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { runtimeMode, securityHeaderRules } from "./lib/security/headers.ts";
import { mediaRemotePatterns, parseMediaBase } from "./lib/media-base.ts";
import { IMAGE_DEVICE_SIZES, IMAGE_SIZES, imageLocalPatterns } from "./lib/security/images.ts";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// MEDIA_BASE_URL, the picture store's origin (lib/media-base.ts), read and checked as the site is built and as next start
// reads this file: a value that is not an https origin written as one stops both, naming the variable and never its
// value. Unset, the site serves its pictures from public/media, as it always has, and the optimizer fetches from no site.
const mediaBase = parseMediaBase(process.env.MEDIA_BASE_URL);

// On Vercel (VERCEL=1, which it sets for its builds) the site has no public/media, since the pictures are not in git: a
// build there without the store would write every picture's address to a file that is not there, every one a 404 while
// /healthz says ok. Such a build stops, naming the setting.
if (process.env.VERCEL === "1" && mediaBase === null) {
  throw new Error(
    "MEDIA_BASE_URL is not set: on Vercel the site has no public/media, so its pictures must come from the picture store. Set MEDIA_BASE_URL in the project's environment variables to the store's address (npm run media:upload reports it), then build again",
  );
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // next dev writes no agent rules: when it detects an AI coding agent (AI_AGENT, CLAUDECODE, CLAUDE_CODE…), Next.js
  // otherwise appends its own block to CLAUDE.md and creates AGENTS.md, and CLAUDE.md changes only on the owner's word.
  agentRules: false,
  // An imported PDF is emitted as a static asset and the import gives its address (/_next/static/media/<name>.<hash>.pdf),
  // as an imported image is: the preview route serves the original design package's journal this way, never from
  // public/.
  turbopack: { rules: { "*.pdf": { type: "asset" } } },
  // A Server Action's body is read whole before the action runs (the enquiry form is the site's one action): 256 kB, where
  // Next.js's own limit is 1 MB, holds the largest request a form can make (every field full and 50 items, under 30 kB)
  // many times over, and lets nobody make every page read a megabyte.
  experimental: { serverActions: { bodySizeLimit: "256kb" } },
  // The preview route's switch and the stage are the build's: Next.js writes these values where lib/preview.ts reads
  // process.env.DS_PREVIEW and process.env.SITE_STAGE, so the server's environment never changes what was built. A
  // variable that is not set is passed as "", which the switch reads as unset: an undefined value would not be written
  // in, and the server's environment would decide again. The picture store's origin is the build's too, checked above,
  // where lib/media-base.ts reads process.env.MEDIA_BASE_URL: the optimizer's allowed host, the page policy's and the
  // browser's check of a saved picture are this value, and lib/stage-guard.ts refuses a server whose own is another.
  env: { DS_PREVIEW: process.env.DS_PREVIEW ?? "", SITE_STAGE: process.env.SITE_STAGE ?? "", MEDIA_BASE_URL: mediaBase ?? "" },
  // The security headers of every response: pages, files in public/, /_next/*, the image optimizer and errors
  // (lib/security/headers.ts). Each page's Content-Security-Policy is proxy.ts's, since it carries that response's nonce.
  async headers() {
    return securityHeaderRules(runtimeMode(process.env.NODE_ENV));
  },
  // The image optimizer serves the site's own images only (lib/security/images.ts): from its photograph and logo folders,
  // and with MEDIA_BASE_URL set from the picture store's one host, over https, under /media/ alone (lib/media-base.ts);
  // never from another site, never an SVG (an SVG can carry script), at the widths and the one quality the pages ask for,
  // and an optimized file opened on its own is a download, not a page. Its disk cache is bounded (Next.js would otherwise
  // take half the free disk); the site's whole cache is under 30 MB.
  images: {
    remotePatterns: mediaRemotePatterns(mediaBase),
    // A remote picture is fetched as its address gives it, never through a redirect, which the optimizer would follow
    // without holding the new address to the remote pattern: the store does not redirect, so none is needed.
    maximumRedirects: 0,
    localPatterns: imageLocalPatterns(),
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",
    deviceSizes: [...IMAGE_DEVICE_SIZES],
    imageSizes: [...IMAGE_SIZES],
    qualities: [75],
    formats: ["image/webp"],
    maximumDiskCacheSize: 500_000_000,
  },
};

export default withNextIntl(nextConfig);
