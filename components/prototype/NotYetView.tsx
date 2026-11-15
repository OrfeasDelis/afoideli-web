// The one page every link the prototype does not build leads to, composed like the plan's Not found page: a page intro
// and a button row with a primary button to Home and a secondary one to the products (the categories on Home), as the Not found page does.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { HREF } from "./nav";
import { HOME_TRAIL } from "./trails";

export const NOT_YET_TITLE = "Η σελίδα ετοιμάζεται";

export function NotYetView(): ReactElement {
  return (
    <SiteMain>
      <PageHero trail={HOME_TRAIL} kicker="Πρωτότυπο" title={NOT_YET_TITLE} deck="Αυτή η σελίδα δεν είναι ακόμη στο πρωτότυπο." />
      <div className="ad-wrap">
        <div className="ad-btnrow">
          <Button href={HREF.home} variant="primary">
            Αρχική
          </Button>
          <Button href={HREF.categories} variant="secondary">
            Προϊόντα
          </Button>
        </div>
      </div>
    </SiteMain>
  );
}
