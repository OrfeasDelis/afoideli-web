// What the build in .next holds of the preview route (step 1.10). The route's switch is the build's (DECISIONS.md 1.10),
// whatever environment the server later runs in: next.config.ts hands DS_PREVIEW and SITE_STAGE to the build through
// `env`, and the build writes the values it was made with into .next/required-server-files.json (config.env), where this
// reads them and applies the switch's own rule (lib/preview.ts). A spec that needs the route on or off reads it here
// rather than from the run's environment, which need not match the build's. It used to count the preview pages in the
// prerender manifest; since the hardening of 2026-11-19 every page is rendered for its request and none is prerendered.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as z from "zod";
import { isPreviewEnabled } from "../../lib/preview.ts";

const SERVER_FILES = fileURLToPath(new URL("../../.next/required-server-files.json", import.meta.url));

const ServerFiles = z.object({ config: z.object({ env: z.object({ DS_PREVIEW: z.string(), SITE_STAGE: z.string() }) }) });

/** Whether the build in .next has the preview route on or off. Throws when .next holds no build. */
export function previewRouteBuilt(): "on" | "off" {
  if (!existsSync(SERVER_FILES)) throw new Error("No production build in .next: run npm run build before the end-to-end tests");
  const { env } = ServerFiles.parse(JSON.parse(readFileSync(SERVER_FILES, "utf8"))).config;
  return isPreviewEnabled(env) ? "on" : "off";
}
