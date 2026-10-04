// A gallery image as a view gives it (step 1.9; SITE_PLAN.md 2.5, gallery: ImageRef[]): the image itself, never missing,
// and what the photograph shows, by role, for its caption (Gallery README: images without a supplier caption get no
// list).
import type { ShownItem } from "@/components/ds/Shown";
import type { ImageView } from "@/components/ds/types";

export interface GalleryImage {
  /** The file, its size, and its alt text: the scene, naming the product, in the page's language. */
  readonly image: NonNullable<ImageView>;
  /** The «Στη φωτογραφία» rows; none, or an empty list, leaves the caption empty. */
  readonly shown?: readonly ShownItem[];
}
