// The CollectionCard preview (design-system/vendor/components/CollectionCard/preview.html): a grid of three with real
// content, then states and stress tests (hover, keyboard focus, a missing image, a long Greek name with eight swatches),
// then two cards again in the page's language. As the preview does with A.store.add, the grid's second card, SensiTerre,
// is saved once the page has loaded, so every SensiTerre card shows the saved toggle.
import type { ReactElement } from "react";
import { CollectionCard } from "@/components/ui/CollectionCard";
import { cardItem } from "@/components/ui/SaveButton";
import type { Lang } from "../demo/data";
import { collectionCardProps } from "../demo/props/collection-card";
import { giant, kore, pierreVive, sensiTerre } from "../demo/records";
import { Across, DemoTitle, languageName, PreviewMain, StateCell } from "../parts";
import { PreviewSaved } from "../PreviewScripts";
import type { PreviewPageProps } from "../types";

/** The preview's stress test: SensiTerre renamed at length, with Giant's eight swatches and images. */
const longGreekName = {
  ...sensiTerre,
  id: "long-demo",
  name: "Συλλογή με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης",
  summary: { el: "Δοκιμή μεγάλων ελληνικών τίτλων: η κάρτα αναδιπλώνει χωρίς να κόβει λέξεις.", en: "" },
  colours: giant.colours,
  media: giant.media,
};

function Card({ args }: { readonly args: readonly unknown[] }): ReactElement {
  return <CollectionCard {...collectionCardProps(args)} />;
}

/** The saved state the preview gives the grid's second card. */
function savedSecondCard(lang: Lang): ReturnType<typeof cardItem> {
  const { id, name, brand, href, image } = collectionCardProps([sensiTerre, { lang, eager: true }]);
  return cardItem("collection", { id, name, brand, href, image });
}

export function CollectionCardPreview({ locale: lang }: PreviewPageProps): ReactElement {
  return (
    <PreviewMain name="collection-card" locale={lang}>
      <DemoTitle>Grid of three, real content (Kronos, Florim)</DemoTitle>
      <div className="ad-grid ad-grid--collections">
        <Card args={[pierreVive, { lang, eager: true }]} />
        <Card args={[sensiTerre, { lang, eager: true }]} />
        <Card args={[kore, { lang, eager: true }]} />
      </div>
      <DemoTitle above={56}>States and stress tests</DemoTitle>
      <Across
        count={4}
        cells={[
          <StateCell key="hover" label="Hover: name underlined, image 1.5% zoom">
            <Card args={[giant, { lang, state: "is-hover", eager: true }]} />
          </StateCell>,
          <StateCell key="focus" label="Keyboard focus: ring around the card">
            <Card args={[pierreVive, { lang, state: "is-focus", eager: true, swatches: false }]} />
          </StateCell>,
          <StateCell key="missing" label="Missing image: sketch-block dot grid">
            <Card args={[sensiTerre, { lang, noImage: true }]} />
          </StateCell>,
          <StateCell key="long" label="Long Greek name, 8 swatches (+2)">
            <Card args={[longGreekName, { lang, eager: true }]} />
          </StateCell>,
        ]}
      />
      <DemoTitle above={56}>{languageName(lang)}</DemoTitle>
      <Across
        count={4}
        cells={[
          <Card key="pierre-vive" args={[pierreVive, { lang, eager: true }]} />,
          <Card key="kore" args={[kore, { lang, eager: true }]} />,
        ]}
      />
      <PreviewSaved items={[savedSecondCard(lang)]} />
    </PreviewMain>
  );
}
