// The Not found page, composed as SITE_PLAN.md 3.3 says: a page intro, a button row with a primary button to Home and a
// secondary one to the products, then the assist block the listing pages end with. It renders inside the site's frame
// (app/[locale]/(site)/not-found.tsx gives it the assist copy of the site record). Greek only, like the prototype.
import type { ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { Button } from "@/components/ds/Button";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { HREF } from "./nav";

export const NOT_FOUND_TITLE = "Η σελίδα δεν βρέθηκε";

export function NotFoundView({ assist }: { readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  return (
    <SiteMain>
      <PageHero kicker="404" title={NOT_FOUND_TITLE} deck="Η διεύθυνση δεν αντιστοιχεί σε σελίδα του ιστότοπου." />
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
      <div className="ad-wrap">
        <Assist title={assist.title} body={assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}
