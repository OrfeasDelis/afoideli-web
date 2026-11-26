// The SpecTable preview (design-system/vendor/components/SpecTable/preview.html): Highline's key facts beside the
// kitchen's compact facts, Pierre Vive's performance table as the supplier prints it, the same table in a 358px page,
// where it scrolls with its labels pinned, and Highline's facts compact again in the page's language (the preview's
// English cell).
import type { ReactElement } from "react";
import { KeyFacts, TechTable } from "@/components/ui/SpecTable";
import { required } from "../demo/data";
import { keyFactsProps, techTableProps } from "../demo/props/spec-table";
import { highline, kitchen, pierreVive } from "../demo/records";
import { Column, DemoTitle, gap, languageName, NarrowPage, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function SpecTablePreview({ locale: lang }: PreviewPageProps): ReactElement {
  const facts = required(highline.keyFacts, "highline keyFacts");
  const technical = techTableProps([required(pierreVive.technical, "pierre-vive technical"), { lang }]);
  return (
    <PreviewMain name="spec-table" locale={lang}>
      <div className="ad-cols">
        <Column span={6}>
          <DemoTitle>Key facts · model (Dave Cabinet Highline)</DemoTitle>
          <KeyFacts {...keyFactsProps([facts, { lang }])} />
        </Column>
        <Column span={6}>
          <DemoTitle>Compact variant · composition (Kover Kitchen Outdoor)</DemoTitle>
          <KeyFacts {...keyFactsProps([kitchen.facts, { lang, compact: true }])} />
        </Column>
      </div>
      <DemoTitle above={48}>Performance table · Pierre Vive (values exactly as the supplier table; equal values merge across columns)</DemoTitle>
      <TechTable {...technical} />
      <div className="ad-cols" style={{ marginTop: gap(48) }}>
        <Column span={5}>
          <DemoTitle>390px: same table, horizontal scroll, pinned labels</DemoTitle>
          <NarrowPage width={358} bordered padding="var(--space-3)">
            <TechTable {...technical} />
          </NarrowPage>
        </Column>
        <Column span={7}>
          <DemoTitle>{languageName(lang)}</DemoTitle>
          <KeyFacts {...keyFactsProps([facts, { lang, compact: true }])} />
        </Column>
      </div>
    </PreviewMain>
  );
}
