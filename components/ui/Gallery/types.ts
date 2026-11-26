// A gallery image as a view gives it: the image itself, never missing, and what the photograph shows, by role, for its
// caption (images without a supplier caption get no list, as the original Gallery README says).
import type { ShownItem } from "@/components/ui/Shown";
import type { ImageView } from "@/components/ui/types";

export interface GalleryImage {
  /** The file, its size, and its alt text: the scene, naming the product, in the page's language. */
  readonly image: NonNullable<ImageView>;
  /** The «Στη φωτογραφία» rows; none, or an empty list, leaves the caption empty. */
  readonly shown?: readonly ShownItem[];
}
