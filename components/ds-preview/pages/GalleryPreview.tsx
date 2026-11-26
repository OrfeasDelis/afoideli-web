// The Gallery preview (design-system/vendor/components/Gallery/preview.html): Dave Cabinet Highline's five photographs
// on the 4:5 stage with thumbnails, counter and captions, live, then the same gallery in a 358px page, with the
// preview's note on what the captions name.
import type { ReactElement } from "react";
import { Gallery } from "@/components/ui/Gallery";
import { galleryProps } from "../demo/props/gallery";
import { highlineGallery } from "../demo/records";
import { Column, DemoTitle, gap, NarrowPage, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function GalleryPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const props = galleryProps([highlineGallery, { lang }]);
  return (
    <PreviewMain name="gallery" locale={lang}>
      <div className="ad-cols">
        <Column span={7}>
          <DemoTitle>Live · Dave Cabinet Highline (5 images; ← → keys, thumbnails, buttons)</DemoTitle>
          <Gallery {...props} />
        </Column>
        <Column span={5}>
          <DemoTitle>390px · same component</DemoTitle>
          <NarrowPage width={358}>
            <Gallery {...props} />
          </NarrowPage>
          <p className="ad-body-sm ad-measure" style={{ marginTop: gap(24) }}>
            The first image is the model in context; the second shows the detail that differentiates it (here the top-edge grip).
            Captions list only what the supplier names in the photograph; images without a supplier caption get none.
          </p>
        </Column>
      </div>
    </PreviewMain>
  );
}
