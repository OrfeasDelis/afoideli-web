// View types the ported components share (SITE_PLAN.md 2.11, step 1.7). A component takes resolved view data: every
// string already in the page's language, every href final, every number formatted. It never sees a stored record, a
// Localized value, a file path or a language branch.
import type { MouseEvent, Ref } from "react";

/**
 * An image as a view gives it, or null when the image is missing: the frame then shows the system's dot grid and its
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
  /** Where a photograph that covers its frame is anchored, as CSS object-position ("50% 62%"): the system's `pos`. */
  readonly position?: string;
} | null;

/**
 * How a product's image sits in its frame (SITE_PLAN.md 2.5, imageMode): a context photograph covers the frame from its
 * position; an isolated product or a drawing is contained on stone and never cropped. The model card reads it, and the
 * product page's image stage will (M-13).
 */
export type ImageMode = "context" | "isolated";

/** A link as a view gives it: a final href and its label in the page's language. */
export interface LinkView {
  readonly href: string;
  readonly label: string;
}

/**
 * The system's documentation-only state classes (bundle.css: they "exist only to document states in previews"). The
 * preview route of step 1.10 sets them to reproduce the system's previews; a page never does.
 */
export type PreviewState = "is-hover" | "is-focus";

/**
 * The behaviour a client component attaches to a ported view's <button> (step 1.9): what a hook of
 * components/ui/behaviour returns for that button (its ref, its click handler, the aria-* state it manages), spread
 * after the view's own attributes, so the hook's state wins. Never a class, a style or a data-* attribute: state is
 * carried by hidden, aria-* and data-count only. Button (as a button), IconButton and SaveButton take it.
 */
export interface ButtonBehaviour {
  readonly ref?: Ref<HTMLButtonElement>;
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  readonly "aria-expanded"?: "true" | "false";
  readonly "aria-controls"?: string;
  /** An action that cannot run yet but keeps focus, as the enquiry form's submit while the demonstration waits. */
  readonly "aria-disabled"?: "true";
}
