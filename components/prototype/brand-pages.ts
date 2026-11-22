// What /brands/<slug> serves (round 17): a page for every brand record the content layer serves at this stage, so a new
// brand record has its page with no list of slugs to keep. Since wave 8 (RD-06, CN-07) the review stage serves the same
// pages as the production stage: the design system's demo dataset adds no brand page.
import { listSlugs } from "@/lib/content";

/** Every slug the brand route builds: the brand records the stage serves. */
export async function brandPageSlugs(): Promise<readonly string[]> {
  return listSlugs("brand");
}
