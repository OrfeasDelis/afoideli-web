// The ModelCard preview (design-system/vendor/components/ModelCard/preview.html): three bathroom models with their
// function lines, four of Pierre Vive's decors (one card per design), then the media rules and states: a drawing
// contained on stone, hover, an availability note, and a missing image with a long Greek name. The facts, the status
// line and the stress cases are the preview's own copy, in its Greek; units take a non-breaking space (the content
// rules).
import type { ReactElement } from "react";
import { ModelCard } from "@/components/ui/ModelCard";
import { required } from "../demo/data";
import { millimetres } from "../demo/props/format-matrix";
import { modelCardProps } from "../demo/props/model-card";
import { backwall, flow, highline, highlineGallery, kitchen, pierreVive } from "../demo/records";
import { Across, DemoTitle, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

/** Highline shown by its gallery's first photograph, in context. */
const highlineCard = { ...highline, image: highlineGallery[0].src, media: "context", alt: highlineGallery[0].alt };

/** The kitchen's drawing as a model card: contained on stone, never cropped. */
const drawingCard = {
  id: "kover-drawing",
  kind: "model",
  name: "Kover Kitchen Outdoor",
  brand: "kronos",
  programme: null,
  type: { el: "Σχέδιο σύνθεσης: contain, χωρίς περικοπή", en: "" },
  image: kitchen.media.drawing.src,
  media: "isolated",
  alt: kitchen.media.drawing.alt,
};

/** A card with no image and a long Greek name. */
const missingImageCard = {
  id: "x",
  kind: "model",
  name: "Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά",
  brand: "kronos",
  programme: "Δοκιμαστικό",
  type: { el: "Δοκιμή χωρίς εικόνα: η διάταξη δεν σπάει", en: "" },
  image: "",
};

const decors = required(pierreVive.decors, "pierre-vive decors");
type Decor = (typeof decors)[number];

function Card({ args }: { readonly args: readonly unknown[] }): ReactElement {
  return <ModelCard {...modelCardProps(args)} />;
}

export function ModelCardPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const decor = (item: Decor, options: Record<string, unknown> = {}): ReactElement => (
    <Card
      key={item.id}
      args={[item, { lang, facts: [`${item.format} cm`, millimetres(item.thickness, lang), "4 χρώματα"], ...options }]}
    />
  );
  return (
    <PreviewMain name="model-card" locale={lang}>
      <DemoTitle>Bathroom models (Kronos Kover Bathroom, Flow): function line instead of a description</DemoTitle>
      <div className="ad-grid ad-grid--models">
        <Card args={[highlineCard, { lang, facts: ["Επένδυση: πορσελανάτο", "Λαβή στο άνω προφίλ"] }]} />
        <Card args={[backwall, { lang, facts: ["Στη φωτογραφία: Brionne Noble"] }]} />
        <Card args={[flow, { lang, facts: ["Στα γραφικά των συλλογών"] }]} />
      </div>
      <DemoTitle above={56}>Decors inside a collection: one card per design, colours grouped (not 4 near-identical cards)</DemoTitle>
      <Across count={4} cells={[decor(decors[0]), decor(decors[1]), decor(decors[3]), decor(decors[4])]} />
      <DemoTitle above={56}>States and media rules</DemoTitle>
      <Across
        count={4}
        cells={[
          <StateCell key="drawing" label="Drawing or isolated product: contain on stone">
            <Card args={[drawingCard, { lang, facts: ["1227 · 1200 · 1227 mm"] }]} />
          </StateCell>,
          <StateCell key="hover" label="Hover">
            {decor(decors[2], { state: "is-hover" })}
          </StateCell>,
          <StateCell key="status" label="Availability unknown: neutral, never «εξαντλημένο»">
            <Card args={[backwall, { lang, status: "Διαθεσιμότητα: επιβεβαίωση κατόπιν ερωτήματος" }]} />
          </StateCell>,
          <StateCell key="missing" label="Missing image, long Greek name">
            <Card args={[missingImageCard, { lang }]} />
          </StateCell>,
        ]}
      />
    </PreviewMain>
  );
}
