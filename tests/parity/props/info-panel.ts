// tpl.infoPanel's arguments as InfoPanel's props (step 1.9). The template takes the system's Model and the language; the
// panel takes resolved view data. Three things the template writes itself become view data:
// - the finish group's legend, «Επένδυση» / "Cladding", which names one model's options and so is content
//   (messages/register.json, template:infoPanel:finishLegend);
// - the name in the primary action: the template drops «Dave Cabinet » from its demo model's name, «Ζητήστε πληροφορίες
//   για Highline», so the view gives the name the action uses;
// - what the save button saves: the system's SavedItem as the template builds it (the model, its first gallery image,
//   its first finish as the selection), plus the model's page, which the site's saved list keeps.
// The visit link's address is the template's "#"; the primary action is the system's button unless a test gives the
// enquiry form's address.
import * as z from "zod";
import type { SavedItem } from "@/components/ds/behaviour";
import type { InfoPanelProps } from "@/components/ds/InfoPanel";
import { brandName, localize, registeredText } from "../component-parity.ts";
import { Lang, LangOption, Localized, SystemImage } from "./schemas.ts";
import { DemoOption, swatchOption } from "./swatch.ts";

/** The fields of the system's Model that tpl.infoPanel reads; it reads the first finish, so a model has one. */
const DemoModel = z.object({
  id: z.string(),
  name: z.string(),
  programme: z.string().nullable().optional(),
  brand: z.string(),
  type: Localized,
  summary: Localized.optional(),
  features: z.array(Localized),
  finishes: z.array(DemoOption).min(1),
  gallery: z.array(SystemImage).optional(),
  image: z.string().optional(),
});
type DemoModel = z.infer<typeof DemoModel>;

const InfoPanelArgs = z.tuple([DemoModel, LangOption]);

/** The demo model's shortening in the template's primary action. */
const DEMO_PREFIX = "Dave Cabinet ";

/** The model's page: a path on this site, as the saved list requires (SITE_PLAN.md 3.9). */
export function modelPage(id: string): string {
  return `/products/${encodeURIComponent(id)}`;
}

/** What the panel's save button saves: tpl.infoPanel's item, plus the model's page. */
function savedModel(model: DemoModel, lang: Lang): SavedItem {
  const image = model.gallery?.[0]?.src ?? model.image;
  const item: SavedItem = {
    id: model.id,
    kind: "model",
    name: model.name,
    brand: brandName(model.brand),
    href: modelPage(model.id),
    sel: localize(model.finishes[0].name, lang),
  };
  return image ? { ...item, image } : item;
}

/** InfoPanel's props for one call of tpl.infoPanel(model, { lang }). */
export function infoPanelProps(args: readonly unknown[]): InfoPanelProps {
  const [model, { lang }] = InfoPanelArgs.parse(args);
  return {
    brand: brandName(model.brand),
    name: model.name,
    actionName: model.name.replace(DEMO_PREFIX, ""),
    programme: model.programme ?? undefined,
    type: localize(model.type, lang),
    summary: localize(model.summary, lang),
    features: model.features.map((feature) => localize(feature, lang)),
    optionGroups: [
      {
        legend: registeredText("template:infoPanel:finishLegend", lang),
        options: model.finishes.map((finish) => swatchOption(finish, lang)),
        defaultValue: model.finishes[0].id,
      },
    ],
    item: savedModel(model, lang),
    visitHref: "#",
  };
}
