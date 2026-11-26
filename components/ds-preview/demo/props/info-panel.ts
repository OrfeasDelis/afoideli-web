// tpl.infoPanel's arguments as InfoPanel's props. The template takes the package's Model and the language; the
// panel takes resolved view data. Three things the template writes itself become view data:
// - the finish group's legend, «Επένδυση» / "Cladding", which names one model's options and so is content
//   (messages/register.json, template:infoPanel:finishLegend);
// - the name in the primary action: the template drops «Dave Cabinet » from its demo model's name, «Ζητήστε πληροφορίες
//   για Highline», so the view gives the name the action uses;
// - what the save button saves: the package's SavedItem as the template builds it (the model, its first gallery image,
//   its first finish as the selection), in the preview route's form: its page is "#", as the template's links and the
//   cards' items lead, and its image is the address its vendored file is served at, never the asset store's
//   /_blob/<id>, which the image optimizer refuses. The saved list keeps only items whose address is a path of the
//   site (components/ui/behaviour/saved-list.ts), so it drops this one when the next page loads and nothing the panel
//   saves reaches a page loaded after it; the tests compare the item with the package's by the file it shows.
// The visit link's address is the template's "#"; the primary action is a plain button, which does nothing, unless a
// test gives the enquiry form's address.
import * as z from "zod";
import type { SavedItem } from "@/components/ui/behaviour";
import type { InfoPanelProps } from "@/components/ui/InfoPanel";
import { demoImage } from "../assets";
import { brandName, localize } from "../data";
import { registeredText } from "../words";
import { Lang, LangOption, Localized, SystemImage } from "../schemas";
import { DemoOption, swatchOption } from "./swatch";

/** The fields of the package's Model that tpl.infoPanel reads; it reads the first finish, so a model has one. */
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

/** What the panel's save button saves: tpl.infoPanel's item in the route's form, leading to "#", its image served. */
function savedModel(model: DemoModel, lang: Lang): SavedItem {
  const image = demoImage(model.gallery?.[0]?.src ?? model.image ?? "", "")?.src;
  const item: SavedItem = {
    id: model.id,
    kind: "model",
    name: model.name,
    brand: brandName(model.brand),
    href: "#",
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
