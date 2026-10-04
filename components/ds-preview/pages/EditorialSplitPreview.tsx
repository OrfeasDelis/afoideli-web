// The EditorialSplit preview (design-system/vendor/components/EditorialSplit/preview.html): Pierre Vive's editorial
// split, image left and text bottom-aligned, ending in the products shown, then the reverse form about Kore outdoors.
// The system renders the reverse split in English; here it is in the page's language, as every cell is (SITE_PLAN.md
// 4.7), so on the Greek page its «Στη φωτογραφία» list, the roles and the image's alt are Greek, and its title names the
// page's language. Its eyebrow, title and body are the preview's own copy, written in English only, so they read in
// English on both pages (the system's L(): the page's language, else Greek, else English).
import type { ReactElement } from "react";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { required } from "../demo/data";
import { editorialProps } from "../demo/props/editorial";
import { kore, pierreVive } from "../demo/records";
import { DemoTitle, gap, languageName, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function EditorialSplitPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const editorial = required(pierreVive.editorial, "pierre-vive editorial");
  return (
    <PreviewMain name="editorial-split" locale={lang} flush>
      <div className="ad-wrap" style={{ paddingTop: gap(32) }}>
        <DemoTitle>Default · image left (7 columns), text right (4 columns), bottom-aligned</DemoTitle>
        <EditorialSplit
          {...editorialProps([
            {
              lang,
              image: required(pierreVive.media.editorial, "pierre-vive media.editorial"),
              eyebrow: editorial.eyebrow,
              title: editorial.title,
              body: editorial.body,
              ratio: "ad-media--3x2",
              pos: "50% 60%",
              link: { el: "Δείτε το Loire στη συλλογή", en: "See Loire in the collection" },
            },
          ])}
        />
        <DemoTitle above={80}>Reverse · {languageName(lang)} · material in use outdoors</DemoTitle>
        <EditorialSplit
          {...editorialProps([
            {
              lang,
              reverse: true,
              image: required(kore.media.pool, "kore media.pool"),
              eyebrow: { en: "Kore outdoors" },
              title: { en: "Full-body brick at the water’s edge" },
              body: {
                en: "Kore is ideal for outdoor use, pools and wet areas. Its full-body structure makes corners, edges and bespoke pieces simple to make.",
              },
              ratio: "ad-media--3x2",
              pos: "50% 55%",
            },
          ])}
        />
        <div style={{ height: gap(48) }} />
      </div>
    </PreviewMain>
  );
}
