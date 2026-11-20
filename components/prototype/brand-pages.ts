// What /brands/<slug> serves (round 17): the demo dataset's brand pages (Kronos, Florim) and a page for every brand record
// the content layer serves, so a new brand record has its page with no list of slugs to keep.
import { listSlugs } from "@/lib/content";
import { BRAND_IDS } from "./nav";

/** Every slug the brand route builds: the demo's brands, then the brand records, each once. */
export async function brandPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...BRAND_IDS, ...(await listSlugs("brand"))])];
}
