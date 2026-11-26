// View types the components of components/ui share. A component takes resolved view data: every string already in the
// page's language, every href final, every number formatted. It never sees a stored record, a Localized value, a file
// path or a language branch.
import type { MouseEvent, Ref } from "react";

/**
 * An image as a view gives it, or null when the image is missing: the frame then shows the dot-grid placeholder and its
 * «Εικόνα σε αναμονή» / "Image pending" label (Media).
 */
export type ImageView = {
  /** The final address: a file under public/ or a static import's src. */
  readonly src: string;
  /** The file's intrinsic size in pixels; next/image writes it as width and height, and the frame's CSS sizes it. */
  readonly width: number;
  readonly height: number;
  /** The scene, naming the product, in the page's language; "" for a decorative image. */
  readonly alt: string;
  /** Where a photograph that covers its frame is anchored, as CSS object-position ("50% 62%"): the templates' `pos`. */
  readonly position?: string;
} | null;

/**
 * How a product's image sits in its frame (a product record's imageMode): a context photograph covers the frame from
 * its position; an isolated product or a drawing is contained on stone and never cropped. The model card reads it, and
 * so does the product sheet's image stage.
 */
export type ImageMode = "context" | "isolated";

/** A link as a view gives it: a final href and its label in the page's language. */
export interface LinkView {
  readonly href: string;
  readonly label: string;
}

/**
 * State classes that exist only to show hover and focus in the original design package's previews. The component
 * gallery (/ds-preview) sets them to reproduce those previews; a page never does.
 */
export type PreviewState = "is-hover" | "is-focus";

/**
 * The behaviour a client component attaches to a view's <button>: what a hook of components/ui/behaviour returns for
 * that button (its ref, its click handler, the aria-* state it manages), spread after the view's own attributes, so
 * the hook's state wins. Never a class, a style or a data-* attribute: state is carried by hidden, aria-* and
 * data-count only, as in the original templates. Button (as a button), IconButton and SaveButton take it.
 */
export interface ButtonBehaviour {
  readonly ref?: Ref<HTMLButtonElement>;
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  readonly "aria-expanded"?: "true" | "false";
  readonly "aria-controls"?: string;
  /** An action that cannot run yet but keeps focus, as the enquiry form's submit while it is busy. */
  readonly "aria-disabled"?: "true";
}
