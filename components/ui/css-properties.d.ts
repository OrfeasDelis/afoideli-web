// Types React's style prop for the three per-instance custom properties that the components of components/ui set
// inline, as the original templates do: the gap of a stack, and the logo's width and clear space. The stylesheet reads
// each with a fallback, so they are parameters of one element rather than tokens. With these declared,
// style={{ "--ad-stack": "8px" }} type-checks without a cast, and React prints the declaration unchanged.
import "react";

declare module "react" {
  interface CSSProperties {
    /** .ad-stack: the gap between its children (the stylesheet falls back to space-4). */
    "--ad-stack"?: string;
    /** .ad-logo: the logo's width (falls back to size-logo-header). */
    "--ad-logo-w"?: string;
    /** .ad-logo-zone: the clear space around the logo (falls back to 14px). */
    "--ad-x"?: string;
  }
}
