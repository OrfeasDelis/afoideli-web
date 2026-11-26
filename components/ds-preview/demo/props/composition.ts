// tpl.composition's and tpl.modulesSvg's arguments as CompositionModule's and ModulesDrawing's props. The templates
// take the package's Programme (design-system/vendor/components/index.d.ts) and the language; the components take the
// programme as a view would give it, in one language. Three readings. The package draws a barbecue's lid over the unit
// whose id is "central" and a tap over "corner-b"; a view names the fitting each unit is drawn with instead
// (CompositionUnit.mark). The caption under the front view and the drawing's credit are content
// (messages/register.json: template:composition:drawingNote and drawingCredit); here they are the package's own text.
// And «Στη φωτογραφία» links every product to "#", as tpl.shown does (shown.ts). Records are read with z.object, which
// keeps the fields a template reads; options with z.strictObject.
import * as z from "zod";
import type { CompositionModuleProps, CompositionUnit, ModulesDrawingProps } from "@/components/ui/CompositionModule";
import { brandName, localize, localizeList } from "../data";
import { registeredText } from "../words";
import { demoImage } from "../assets";
import { Lang, LangOption, Localized, LocalizedList, SystemImage } from "../schemas";
import { ShownRows, shownItems } from "./shown";

const SystemUnit = z.object({ id: z.string(), label: Localized, width: z.number(), fit: Localized.nullable() });

/** What tpl.modulesSvg reads of a programme: its units and their height. */
const Drawable = z.object({ composition: z.array(SystemUnit), dims: z.object({ height: z.number() }) });

/** The package's Programme, as far as tpl.composition reads it. */
const SystemProgramme = Drawable.extend({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  summary: Localized,
  facts: z.array(z.object({ label: Localized, value: Localized })),
  integrates: LocalizedList,
  shown: ShownRows,
  media: z.object({ hero: SystemImage, drawing: SystemImage }),
});

const CompositionArgs = z.tuple([SystemProgramme, LangOption]);
const ModulesArgs = z.tuple([Drawable, Lang]);

/** The fitting the package draws over a unit, by the unit's id (bundle.js, tpl.modulesSvg). */
const MARKS: Readonly<Record<string, CompositionUnit["mark"]>> = { central: "barbecue", "corner-b": "sink" };

/** Where tpl.composition anchors the photograph: a fixed object-position, which a view gives with its image. */
const HERO_POSITION = "50% 62%";

function unitViews(drawable: z.infer<typeof Drawable>, lang: Lang): readonly CompositionUnit[] {
  return drawable.composition.map((unit) => {
    const view = { label: localize(unit.label, lang), width: unit.width, fit: unit.fit ? localize(unit.fit, lang) : null };
    const mark = MARKS[unit.id];
    return mark === undefined ? view : { ...view, mark };
  });
}

/** ModulesDrawing's props for one call of tpl.modulesSvg(programme, lang). */
export function modulesDrawingProps(args: readonly unknown[]): ModulesDrawingProps {
  const [drawable, lang] = ModulesArgs.parse(args);
  return { composition: unitViews(drawable, lang), dims: { height: drawable.dims.height } };
}

/** CompositionModule's props for one call of tpl.composition(programme, { lang }). */
export function compositionProps(args: readonly unknown[]): CompositionModuleProps {
  const [programme, { lang }] = CompositionArgs.parse(args);
  const { hero, drawing } = programme.media;
  const drawingImage = demoImage(drawing.src, localize(drawing.alt, lang));
  if (drawingImage === null) throw new Error(`${programme.id}: tpl.composition always shows a drawing; this one has no file`);
  const total = programme.composition.reduce((sum, unit) => sum + unit.width, 0);
  return {
    id: programme.id,
    brand: brandName(programme.brand),
    name: programme.name,
    summary: localize(programme.summary, lang),
    facts: programme.facts.map((fact) => ({ label: localize(fact.label, lang), value: localize(fact.value, lang) })),
    integrates: localizeList(programme.integrates, lang),
    shown: shownItems(programme.shown),
    composition: unitViews(programme, lang),
    dims: { height: programme.dims.height },
    media: {
      hero: demoImage(hero.src, localize(hero.alt, lang), HERO_POSITION),
      drawing: { image: drawingImage, caption: registeredText("template:composition:drawingCredit", lang) },
    },
    note: registeredText("template:composition:drawingNote", lang, { total: String(total) }),
  };
}
