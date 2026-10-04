// tpl.modelCard's arguments as ModelCard's props (step 1.7). The template takes the system's Model and its options; the
// card takes resolved view data: the model's id (the saved list's key, step 1.9), the brand's name and, after it, what
// the model belongs to (the template joins the model's programme and its collection's name), the function line in the
// page's language, the image as a view with its mode, and a final address. The template's sel option only feeds the
// save button's data-ad-save hook, and no fixture gives it, so it is not read.
import * as z from "zod";
import type { ModelCardProps } from "@/components/ds/ModelCard";
import { brandName, demo, localize } from "../component-parity.ts";
import { demoImage } from "./image.ts";
import { Lang, Localized, PreviewState } from "./schemas.ts";

/** The fields of the system's Model that tpl.modelCard reads. */
const DemoModel = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  programme: z.string().nullable().optional(),
  collection: z.string().optional(),
  type: Localized,
  image: z.string().optional(),
  media: z.enum(["context", "isolated"]).optional(),
  alt: Localized.optional(),
});

const ModelOptions = z.strictObject({
  lang: Lang.optional(),
  facts: z.array(z.string()).optional(),
  state: PreviewState.optional(),
  status: z.string().optional(),
  href: z.string().optional(),
});

const ModelCardArgs = z.tuple([DemoModel, ModelOptions]);

/** The template's line after the brand: the programme, then the name of the collection the model belongs to. */
function belongsTo(model: z.infer<typeof DemoModel>): string | undefined {
  const collection = demo.collections.find((candidate) => candidate.id === model.collection)?.name;
  const parts = [model.programme, collection].filter((part): part is string => typeof part === "string" && part !== "");
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

/** ModelCard's props for one call of tpl.modelCard(model, options). */
export function modelCardProps(args: readonly unknown[]): ModelCardProps {
  const [model, options] = ModelCardArgs.parse(args);
  const lang = options.lang ?? "el";
  return {
    id: model.id,
    brand: brandName(model.brand),
    collection: belongsTo(model),
    name: model.name,
    href: options.href ?? "#",
    type: localize(model.type, lang),
    facts: options.facts,
    status: options.status,
    image: demoImage(model.image ?? "", localize(model.alt, lang)),
    imageMode: model.media ?? "context",
    state: options.state,
  };
}
