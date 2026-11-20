// The enquiry band every detail page ends with: the site's form (step 8, D-04), which sends to the owner's inbox, with the
// page's product attached, on the clay request band, at #enquiry. A showroom's page gives its own heading and preset
// instead (round 11, task 3): `title`, `showroom` and `showrooms`, with no product attached.
// A band about a record (a collection, a product, a kitchen, a brand) is compact (A-06): what it is about and the four
// request types, the fields opening once a type is chosen, about 300px tall at 1440 where the open form was 1,020px. A
// showroom's band, whose request is the visit, and Contact keep the whole form open.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { SectionHead } from "@/components/ds/SectionHead";
import { useSiteLocale } from "@/components/site/i18n";
import { prototypeEnquiryFormProps } from "./enquiry-consent";
import { liveEnquiry } from "./enquiry-live";
// The band's own rules (A-06, A-27): after the site's stylesheets, on selectors that outrank theirs.
import "@/styles/floor-bath/enquiry.css";

interface EnquirySectionProps {
  /** What the enquiry is about: the name attached to the form and used in its heading. Left out when there is no product. */
  readonly name?: string;
  readonly type?: "info" | "samples" | "project" | "showroom";
  /** The band's heading, when it is not «Ρωτήστε για το <name>». */
  readonly title?: string;
  /** The showroom chosen first, by id, and the showrooms the form offers. */
  readonly showroom?: string;
  readonly showrooms?: readonly { readonly id: string; readonly name: string }[];
}

export function EnquirySection({ name, type = "info", title, showroom, showrooms }: EnquirySectionProps): ReactElement {
  const t = useTranslations("site.common");
  const locale = useSiteLocale();
  const compact = name !== undefined;
  const form = prototypeEnquiryFormProps([{ lang: locale, type, ...(name === undefined ? {} : { context: [name] }), title: t("yourEnquiry") }]);
  return (
    <section className={compact ? "ad-section site-section--request site-enquiry-band" : "ad-section site-section--request"} id="enquiry">
      <div className="ad-wrap">
        <div className="ad-enquiry">
          <div className="ad-stack">
            <SectionHead className="site-sechead" eyebrow={t("enquiry")} title={title ?? t("askAbout", { name: name ?? "" })} />
          </div>
          <EnquiryForm {...form} {...(showroom === undefined ? {} : { showroom })} {...(showrooms === undefined ? {} : { showrooms })} live={{ ...liveEnquiry(locale), compact }} />
        </div>
      </div>
    </section>
  );
}
