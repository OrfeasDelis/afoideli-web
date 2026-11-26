// The ShowroomCard preview (design-system/vendor/components/ShowroomCard/preview.html): both showrooms side by side,
// with the details the design package recorded from afoideli.gr. «Κλείστε ραντεβού» is the enquiry button
// (EnquiryAction), which the package's preview answers with its demo toast; the page has no enquiry form, so here it
// does nothing, and the caption under the cards says so, naming it as the cards label it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ShowroomCard } from "@/components/ui/ShowroomCard";
import { demo } from "../demo/data";
import { showroomCardProps } from "../demo/props/showroom-card";
import { DemoTitle, gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function ShowroomCardPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <PreviewMain name="showroom-card" locale={lang}>
      <DemoTitle>Both showrooms (details as published on afoideli.gr; Kolonaki is listed there as «Αθήνα»)</DemoTitle>
      <div className="ad-showrooms">
        {demo.showrooms.map((showroom) => (
          <ShowroomCard key={showroom.id} {...showroomCardProps([showroom, { lang }])} />
        ))}
      </div>
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        «{ds("book")}» is the system&apos;s enquiry button: this page has no enquiry form, so here it does nothing.
      </p>
    </PreviewMain>
  );
}
