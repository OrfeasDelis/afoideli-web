// What the build in .next holds of the preview route (step 1.10). The route's switch is the build's (DECISIONS.md 1.10):
// a build made with the route on prerenders every page of the catalogue in both languages, one made with it off none of
// them, whatever environment the server later runs in. A spec that needs the route on or off reads it here, from the
// build's own prerender manifest, rather than from the run's environment, which need not match the build's.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as z from "zod";
import { PREVIEW_CATALOGUE } from "../../components/ds-preview/catalogue.ts";

const PRERENDER_MANIFEST = fileURLToPath(new URL("../../.next/prerender-manifest.json", import.meta.url));

const PrerenderManifest = z.object({ routes: z.record(z.string(), z.unknown()) });

/** The catalogue's pages in both languages, as the manifest names prerendered routes. */
const PREVIEW_ROUTES = ["el", "en"].flatMap((locale) => PREVIEW_CATALOGUE.map(({ name }) => `/${locale}/ds-preview/${name}`));

/**
 * Whether the build in .next has the preview route on or off. Throws when .next holds no build, and on a build that
 * prerendered only some of the pages.
 */
export function previewRouteBuilt(): "on" | "off" {
  if (!existsSync(PRERENDER_MANIFEST)) throw new Error("No production build in .next: run npm run build before the end-to-end tests");
  const { routes } = PrerenderManifest.parse(JSON.parse(readFileSync(PRERENDER_MANIFEST, "utf8")));
  const built = PREVIEW_ROUTES.filter((route) => route in routes).length;
  if (built === PREVIEW_ROUTES.length) return "on";
  if (built === 0) return "off";
  throw new Error(`The build prerendered ${built} of the preview route's ${PREVIEW_ROUTES.length} pages; build again`);
}
