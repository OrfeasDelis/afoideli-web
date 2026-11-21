import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { runtimeMode, securityHeaderRules } from "./lib/security/headers.ts";
import { IMAGE_DEVICE_SIZES, IMAGE_SIZES, imageLocalPatterns } from "./lib/security/images.ts";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // next dev writes no agent rules: when it detects an AI coding agent (AI_AGENT, CLAUDECODE, CLAUDE_CODE…), Next.js
  // otherwise appends its own block to CLAUDE.md and creates AGENTS.md. CLAUDE.md is never edited (DECISIONS.md S4).
  agentRules: false,
  // An imported PDF is emitted as a static asset and the import gives its address (/_next/static/media/<name>.<hash>.pdf),
  // as an imported image is: the preview route serves the demo's vendored journal this way, never from public/ (step 1.10).
  turbopack: { rules: { "*.pdf": { type: "asset" } } },
  // A Server Action's body is read whole before the action runs (the enquiry form is the site's one action): 256 kB, where
  // Next.js's own limit is 1 MB, holds the largest request a form can make (every field full and 50 items, under 30 kB)
  // many times over, and lets nobody make every page read a megabyte (finding 6 of the security review).
  experimental: { serverActions: { bodySizeLimit: "256kb" } },
  // The preview route's switch is the build's (SITE_PLAN.md 4.3; DECISIONS.md 1.10): Next.js writes these values where
  // lib/preview.ts reads process.env.DS_PREVIEW and process.env.SITE_STAGE, so the server's environment never changes
  // what was built. A variable that is not set is passed as "", which the switch reads as unset: an undefined value
  // would not be written in, and the server's environment would decide again.
  env: { DS_PREVIEW: process.env.DS_PREVIEW ?? "", SITE_STAGE: process.env.SITE_STAGE ?? "" },
  // The security headers of every response: pages, files in public/, /_next/*, the image optimizer and errors
  // (lib/security/headers.ts). Each page's Content-Security-Policy is proxy.ts's, since it carries that response's nonce.
  async headers() {
    return securityHeaderRules(runtimeMode(process.env.NODE_ENV));
  },
  // The image optimizer serves the site's own images only (lib/security/images.ts): from its photograph and logo folders,
  // never from another site, never an SVG (an SVG can carry script), at the widths and the one quality the pages ask for,
  // and an optimized file opened on its own is a download, not a page. Its disk cache is bounded (Next.js would otherwise
  // take half the free disk); the site's whole cache is under 30 MB.
  images: {
    remotePatterns: [],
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
