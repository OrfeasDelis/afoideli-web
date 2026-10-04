// The one page every link the prototype does not build leads to, composed like the plan's Not found page: a page intro
// and a button row with a primary button to Home and a secondary one to the products.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { HREF } from "./nav";

export function NotYetView(): ReactElement {
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Not in the prototype yet" intro="Αυτή η σελίδα δεν είναι ακόμη στο πρωτότυπο." />
        <div className="ad-btnrow">
          <Button href={HREF.home} variant="primary">
            Αρχική
          </Button>
          <Button href={HREF.tiles} variant="secondary">
            Προϊόντα
          </Button>
        </div>
      </div>
    </SiteMain>
  );
}
