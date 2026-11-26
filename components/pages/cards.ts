// Card props for the demo's models in the listings, from the demo dataset: review stage only, removed with the demo at
// launch. A model's card shows its own image; Highline has a gallery instead, so its card takes the gallery's first
// photograph, as the original ModelCard preview does.
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { ModelCardProps } from "@/components/ui/ModelCard";
import type { Locale } from "@/lib/content/constants";

type DemoModel = (typeof demo.models)[number];

function withCardImage(model: DemoModel): object {
  if ("image" in model && model.image) return model;
  const first = "gallery" in model ? model.gallery?.[0] : undefined;
  return first === undefined ? model : { ...model, image: first.src, media: "context", alt: first.alt };
}

/** The model's card in the page's language, leading to `href`, with the line the record gives for where its finish is shown. */
export function modelCardFor(model: DemoModel, href: string, locale: Locale): ModelCardProps {
  const facts = "finishNote" in model && model.finishNote ? [localize(model.finishNote, locale)] : undefined;
  return modelCardProps([withCardImage(model), { lang: locale, href, facts }]);
}
