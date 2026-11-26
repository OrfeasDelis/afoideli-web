// The demo's search index (step 1.10): the entries the Search preview finds, as bundle.js's searchIndex(lang) gives
// them, read from the demo data instead of bundle.js, which the site never loads. The site's search holds brands,
// collections and products only (SITE_PLAN.md 2.11; DECISIONS.md 1.9), so the system's kitchen and category groups are
// left out; the rest keep the system's order, names, meta lines and match words, every link "#" as the system links
// its results, and each thumbnail at the address its vendored file is served at. The words are the site's raw text:
// the search folds them as it matches (search-text.ts). tests/parity/demo-views.test.ts proves the index equal to the
// system's on the site's groups, in both languages.
import type { SearchEntry } from "@/components/ui/Search";
import { demoImage } from "./assets";
import { brandName, demo, localize, type Lang } from "./data";
import { interfaceWord, registeredText } from "./words";

/** Words the system's index adds to every model, so that a search for a washbasin finds the demo's bathroom models. */
const MODEL_WORDS = "νιπτηρασ νιπτηρεσ washbasin";

/** A demo address's served thumbnail, or null when the demo gives none. */
function thumbnail(src: string | undefined): string | null {
  return src ? (demoImage(src, "")?.src ?? null) : null;
}

/** The collections: brand and category as the meta line; the summary and the look's name to match. */
function collectionEntries(lang: Lang): SearchEntry[] {
  return demo.collections.map((collection) => {
    const category = demo.categories.find((candidate) => candidate.id === collection.category);
    const look = collection.look ? interfaceWord(lang, `looks.${collection.look}`) : "";
    return {
      kind: "collection",
      name: collection.name,
      meta: `${brandName(collection.brand)} · ${category ? category[lang] || category.el : collection.category}`,
      href: "#",
      image: thumbnail((collection.media.card ?? collection.media.hero)?.src),
      extra: `${localize(collection.summary, lang)} ${look}`,
    };
  });
}

/** The decors of each collection, named after their collection, with nothing more to match. */
function decorEntries(lang: Lang): SearchEntry[] {
  return demo.collections.flatMap((collection) =>
    (collection.decors ?? []).map(
      (decor): SearchEntry => ({
        kind: "product",
        name: `${collection.name} ${decor.name}`,
        meta: `${brandName(decor.brand)} · ${localize(decor.type, lang)}`,
        href: "#",
        image: thumbnail(decor.image),
        extra: "",
      }),
    ),
  );
}

type DemoModel = (typeof demo.models)[number];

/** A model's thumbnail as the system picks it: its own image, else its gallery's first. */
function modelImage(model: DemoModel): string | undefined {
  if ("image" in model && model.image) return model.image;
  return "gallery" in model ? model.gallery?.[0]?.src : undefined;
}

/** The models: their type to match, with the system's washbasin words. */
function modelEntries(lang: Lang): SearchEntry[] {
  return demo.models.map((model) => {
    const type = localize(model.type, lang);
    return {
      kind: "product",
      name: model.name,
      meta: `${brandName(model.brand)} · ${type}`,
      href: "#",
      image: thumbnail(modelImage(model)),
      extra: `${type} ${MODEL_WORDS}`,
    };
  });
}

/** The brands, each with the system's meta word. */
function brandEntries(lang: Lang): SearchEntry[] {
  const meta = registeredText("template:searchPanel:metaBrand", lang);
  return Object.values(demo.brands).map((brand) => ({ kind: "brand", name: brand.name, meta, href: "#", image: null, extra: "" }));
}

/** The demo's search index in lang, on the site's groups, in the system's order. */
export function demoSearchIndex(lang: Lang): readonly SearchEntry[] {
  return [...collectionEntries(lang), ...decorEntries(lang), ...modelEntries(lang), ...brandEntries(lang)];
}
