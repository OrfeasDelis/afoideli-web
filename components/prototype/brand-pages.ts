// What /brands/<slug> serves (round 17): a page for every brand record the content layer serves at this stage, so a new
// brand record has its page with no list of slugs to keep, and in the review stage the demo dataset's brand pages (Kronos,
// Florim), which stand until their records replace them (demo-catalogue.ts).
import { listSlugs } from "@/lib/content";
import { demoBrandIds } from "./demo-catalogue";

/** Every slug the brand route builds: the demo's brands (review stage only), then the brand records, each once. */
export async function brandPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...demoBrandIds(), ...(await listSlugs("brand"))])];
}
