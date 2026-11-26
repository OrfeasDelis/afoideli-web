// What /brands/<slug> serves: a page for every brand record the content layer serves at this stage, so a new brand
// record has its page with no list of slugs to keep. The demo dataset adds no brand page, so the review stage builds
// its brand pages as the production stage does, from the records alone.
import { listSlugs } from "@/lib/content";

/** Every slug the brand route builds: the brand records the stage serves. */
export async function brandPageSlugs(): Promise<readonly string[]> {
  return listSlugs("brand");
}
