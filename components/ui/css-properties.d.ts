// The design system's per-instance parameters, typed for React's style prop (step 1.7). bundle.css reads three custom
// properties that no stylesheet declares and that the templates set in style attributes (DECISIONS.md 1.3): the gap
// of a stack, and the logo's width and clear space. A port writes them as the template does, for example
// style={{ "--ad-stack": "8px" }}; React prints the declaration unchanged. No other custom property is set inline.
import "react";

declare module "react" {
  interface CSSProperties {
    /** .ad-stack: the gap between its children (bundle.css falls back to space-4). */
    "--ad-stack"?: string;
    /** .ad-logo: the logo's width (falls back to size-logo-header). */
    "--ad-logo-w"?: string;
    /** .ad-logo-zone: the clear space around the logo (falls back to 14px). */
    "--ad-x"?: string;
  }
}
