// The help block that ends the listing pages, Not found and the Showrooms index (the system's Assist), in its row. Its copy is
// the site record's (Site.assist): at the production stage the content layer leaves out copy that is still «[PLACEHOLDER]»
// (A-01, round 17), and a block left without its title or its body is not drawn at all, never half of it.
import type { ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";

export interface SiteAssistProps {
  readonly assist: { readonly title: string; readonly body: string };
  /** The showroom visit the block offers, in the page's language. */
  readonly visitHref: string;
}

export function SiteAssist({ assist, visitHref }: SiteAssistProps): ReactElement | null {
  if (assist.title.trim() === "" || assist.body.trim() === "") return null;
  return (
    <div className="ad-wrap">
      <Assist title={assist.title} body={assist.body} visitHref={visitHref} />
    </div>
  );
}
