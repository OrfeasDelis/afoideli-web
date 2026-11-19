import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { runtimeMode, securityHeaderRules } from "./lib/security/headers.ts";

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
};

export default withNextIntl(nextConfig);
