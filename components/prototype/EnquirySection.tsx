// The demo enquiry band every detail page ends with: the system's form (it never sends and says so) with the page's
// product attached, on the clay request band, at #enquiry. A showroom's page gives its own heading and preset instead
// (round 11, task 3): `title`, `showroom` and `showrooms`, with no product attached.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { SectionHead } from "@/components/ds/SectionHead";
import { useSiteLocale } from "@/components/site/i18n";
import { prototypeEnquiryFormProps } from "./enquiry-consent";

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
  const form = prototypeEnquiryFormProps([{ lang: useSiteLocale(), type, ...(name === undefined ? {} : { context: [name] }), title: t("yourEnquiry") }]);
  return (
    <section className="ad-section site-section--request" id="enquiry">
      <div className="ad-wrap">
        <div className="ad-enquiry">
          <div className="ad-stack">
            <SectionHead className="site-sechead" eyebrow={t("enquiry")} title={title ?? t("askAbout", { name: name ?? "" })} />
          </div>
          <EnquiryForm {...form} {...(showroom === undefined ? {} : { showroom })} {...(showrooms === undefined ? {} : { showrooms })} />
        </div>
      </div>
    </section>
  );
}
