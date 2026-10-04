// Card props for the prototype's listings, from the demo dataset. A model's card shows its own image; Highline has a
// gallery instead, so its card takes the gallery's first photograph, as the system's ModelCard preview does.
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { ModelCardProps } from "@/components/ds/ModelCard";

type DemoModel = (typeof demo.models)[number];

function withCardImage(model: DemoModel): object {
  if ("image" in model && model.image) return model;
  const first = "gallery" in model ? model.gallery?.[0] : undefined;
  return first === undefined ? model : { ...model, image: first.src, media: "context", alt: first.alt };
}

/** The model's card, leading to `href`, with the line the record gives for where its finish is shown. */
export function modelCardFor(model: DemoModel, href: string): ModelCardProps {
  const facts = "finishNote" in model && model.finishNote ? [localize(model.finishNote, "el")] : undefined;
  return modelCardProps([withCardImage(model), { lang: "el", href, facts }]);
}
