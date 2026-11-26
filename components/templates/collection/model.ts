// The collection page's rules, shared by every layout, pure and tested (tests/templates/collection-model.test.ts,
// collection-families-model.test.ts). A section renders only when the record has data for it, in one fixed order; the
// head states only what the record states. How a family's pages differ comes from the record's category through
// FAMILIES, never from a slug or a brand. The page's own words are messages (site.collection), passed in as a
// translator (`t`) in the page's language; what the rules read of a record's own wording (a count's noun, a key fact's
// label) they read in Greek and in English alike.
import type { ExplorerFormatRow, RangeExplorerProps } from "@/components/ui/RangeExplorer";
import type { FormatMatrixProps } from "@/components/ui/FormatMatrix";
import type { SwatchOption } from "@/components/ui/Swatch";
import { doorTypeNames } from "@/components/pages/poetica-editorial";
import type { CountUnit, Translate } from "@/components/site/i18n";
import { PHONE_UP, WIDE_UP } from "@/components/site/widths";
import type { Application, CollectionView, EnquiryType, FormatRowView, ImageView, OptionView, SpecRowView } from "@/lib/content";

// ---------------------------------------------------------------- families

/**
 * Which layout a family's collection pages take: the standard template, or a layout of the family's own
 * (CollectionPage.tsx holds the registry). A new layout is a new member here, a family naming it in FAMILIES, and its
 * entry in the registry.
 */
export type CollectionLayout = "standard" | "tile" | "fittings" | "kitchen";

/**
 * How a family's products are grouped where its layout groups them: by the use a tap's type line names (a basin, a
 * shower), by the piece a product is (a washbasin, a WC, a bidet, a radiator), or in one grid with no group (a series
 * of a few pieces). `types`, by the kind each type line names, is set by no family: the tile layout chooses it for a
 * tile collection that also sells a 3D element (tile/model.ts, tileGrouping). The rules are fittings/model.ts,
 * productGroups.
 */
export type ProductGrouping = "uses" | "pieces" | "none" | "types";

/**
 * How a family's collection pages show what the record holds; everything else is the same for every family. A family
 * that differs from DEFAULT_FAMILY has an entry in FAMILIES, under the record's category.
 */
export interface Family {
  /**
   * The layout its collection pages take (the registry in CollectionPage.tsx), by what leads the family's pages: `tile`
   * where material photographs lead (tiles, radiators, wellness, natural materials, parquet, «Σκίαστρα», wall panels),
   * `fittings` where product photographs lead (taps, sanitary ware, accessories, bathroom furniture, mirrors),
   * `kitchen` for kitchens, and `standard` for a category FAMILIES does not list.
   */
  readonly layout: CollectionLayout;
  /**
   * The products as cards, or as the compositions' photographs in an editorial sequence (kitchens: they are made to
   * measure, so by the owner's decision the page shows what can be built and offers nothing to pick).
   */
  readonly products: "cards" | "compositions";
  /**
   * What the record's options are, which names them on the page (familyWord) and decides how the range shows them:
   * colours (tiles, natural materials, parquet, «Σκίαστρα»), finishes (every other family), or door types (kitchens:
   * one paragraph names them, with no swatch to pick, since a kitchen's materials are chosen with the showroom's
   * designers).
   */
  readonly options: "colours" | "finishes" | "door-types";
  /**
   * The request the page's one action prefers among those the record offers (primaryRequest). Samples win wherever the
   * record offers them, so the material families' `samples` restates that rule; kitchens prefer a design appointment
   * (`showroom`), every other family information.
   */
  readonly prefers: EnquiryType;
  /** Whether the head shows the record's fact sentences (not for kitchens: theirs describe the maker's doors). */
  readonly sentences: boolean;
  /**
   * How the products are grouped. On the fittings layout: by use (taps, the default), by piece (sanitary ware), or in
   * one grid (accessories, whose series hold a few pieces; bathroom furniture; mirrors). On the tile layout: by piece
   * for radiators, so that the radiators come before their shelves, towel rails and thermostats; one grid otherwise,
   * unless the collection also sells a 3D element (tile/model.ts, tileGrouping).
   */
  readonly groups: ProductGrouping;
  /**
   * Whether the hero opens the page across the window, when that frame suits it (shared/model.ts, openerShape). Not for
   * accessories, whose hero is a still life of the series' pieces on a plain ground and stands whole in the head
   * instead, nor for natural materials, whose page opens on the material's name: their makers' photographs are stills
   * of one colour, no collection's opening photograph.
   */
  readonly opens: boolean;
  /**
   * How a product without a photograph is drawn: as a line of its name under the cards of its group or grid
   * (shared/ProductLines.tsx), so that a frame never stands empty; or, for kitchens, whose compositions keep it, as a
   * cell with the placeholder.
   */
  readonly pictureless: "cells" | "lines";
  /**
   * From which window width a fittings head with a photograph stands in two columns: 1051px (the default, kept by
   * taps), or 761px (sanitary ware, accessories, bathroom furniture, mirrors), as the standard head does, so that a
   * 1024px window holds the photograph beside the words and the action rather than a column wide under them. A head
   * that opens the page with its own photograph always splits from 761px (fittings/FittingsHead.tsx).
   */
  readonly headSplit: typeof PHONE_UP | typeof WIDE_UP;
  /**
   * The frame of a product grid whose every picture is an isolated render: the model card's square (left out), or the
   * 3:2 editorial frame (bathroom furniture: washbasin tops rendered far wider than tall in the middle of a large plain
   * ground sit small in a square). There each render is trimmed of its own ground where the trim test finds only ground
   * to trim (fittings/trim.ts), and stays contained otherwise. A grid of photographs keeps the square: a grid never
   * mixes card sizes.
   */
  readonly renders?: "square" | "wide";
  /**
   * What a product finish's photograph shows: the product in that finish (left out: taps and sanitary ware, whose
   * product page opens on its first finish's photograph), or a sample of the material (bathroom furniture: lacquers,
   * woods, stones and ceramics, each a square sample). With samples the product page opens on the product's own first
   * photograph with no finish chosen, since the first finish's sample may not be what that photograph shows, and a
   * finish the record gives no swatch shows its sample in its chip.
   */
  readonly finishPhotos?: "product" | "sample";
  /**
   * Whether a hero too narrow to open the page across the window stands in the head beside the name, so that the first
   * view holds the series' room photograph (bathroom furniture). A lone photograph left over that is the record's card,
   * the picture of the collection's listings, is then not set alone in a row (fittings/model.ts, heroLeads). Left out,
   * such a hero joins the record's other photographs.
   */
  readonly heroInHead?: boolean;
  /**
   * How the tile layout's range band frames a colour's picture: a 4:5 slab (the default), or a slat for parquet, whose
   * colour pictures are long strips of a plank (1000×227), shown whole and contained in the widest frame (21:9).
   */
  readonly slab: "slab" | "slat";
  /**
   * A collection of exactly one product: the product as a card in the grid (the default), or folded into the head with
   * a link to its own page («Σκίαστρα»: such a collection is its one element, so a grid of one card would repeat the
   * page).
   */
  readonly single: "card" | "fold";
  /**
   * The frame of the product sheet's one picture: the 3:2 editorial frame (the default), or, for wall panels, the
   * square frame when the picture is contained (a pattern's drawing) and narrower than 3:2, so that an upright drawing
   * is not drawn small in a wide stage (product/model.ts, stageFrame).
   */
  readonly stage: "editorial" | "own";
}

const DEFAULT_FAMILY: Family = {
  layout: "standard",
  products: "cards",
  options: "finishes",
  prefers: "info",
  sentences: true,
  groups: "uses",
  opens: true,
  pictureless: "lines",
  headSplit: WIDE_UP,
  slab: "slab",
  single: "card",
  stage: "editorial",
};

/**
 * The families that differ from the default, by the record's category; a category with no entry takes DEFAULT_FAMILY
 * and the standard template. Each entry spreads DEFAULT_FAMILY, so that a trait added to Family reaches every family.
 */
const FAMILIES: Readonly<Partial<Record<string, Family>>> = {
  // Tiles lead with their material: the tile layout (tile/), the colours as slabs on the range band.
  tiles: { ...DEFAULT_FAMILY, layout: "tile", options: "colours", prefers: "samples" },
  // Taps: the fittings layout (fittings/), the products grouped by the use each type line names.
  taps: { ...DEFAULT_FAMILY, layout: "fittings" },
  // Sanitary ware: the fittings layout (the head with the designer and the finishes, the products in cells with their
  // finishes), its products grouped by the piece each is.
  sanitary: { ...DEFAULT_FAMILY, layout: "fittings", groups: "pieces", pictureless: "lines", headSplit: PHONE_UP },
  // Accessories: the fittings layout, a series of a few pieces in one grid of cells, each a packshot on the cell's
  // ground, and the series' still life in the head beside the words, never cut to a band across the window.
  accessories: { ...DEFAULT_FAMILY, layout: "fittings", groups: "none", opens: false, pictureless: "lines", headSplit: PHONE_UP },
  // Radiators: the tile layout (the opener, the about split with the designer, the glazes as slabs on the band), their
  // products grouped by piece, the radiators before their shelves, towel rails and thermostats, and a group with no
  // photograph listed by name.
  radiators: { ...DEFAULT_FAMILY, layout: "tile", groups: "pieces", pictureless: "lines" },
  // Wellness: the tile layout: the opener, the materials as slabs on the band, the models as cards of the maker's
  // drawings; each model's versions and their measures are on its own page.
  wellness: { ...DEFAULT_FAMILY, layout: "tile", pictureless: "lines" },
  // Kitchens are made to measure, so by the owner's decision their page offers no material to pick and no door
  // descriptions, and its action books a design appointment. Their own layout (kitchen/KitchenLayout.tsx) takes the
  // tile layout's opener and parts in a kitchen's order: the compositions first, then the door types and the words.
  kitchens: { ...DEFAULT_FAMILY, layout: "kitchen", products: "compositions", options: "door-types", prefers: "showroom", sentences: false, groups: "none", pictureless: "cells" },
  // Natural materials: the tile layout, their colours as slabs. The material leads: the page opens on its name, never
  // on a photograph (Euval Matheria's maker has none, and a colour's still life is no collection's opening photograph),
  // and a record's photographs stand in the about split and the row.
  "natural-materials": { ...DEFAULT_FAMILY, layout: "tile", options: "colours", prefers: "samples", opens: false },
  // Parquet: the tile layout, its colours as slats in the widest frame, its named formats in the band's sizes tab.
  parquet: { ...DEFAULT_FAMILY, layout: "tile", options: "colours", prefers: "samples", slab: "slat" },
  // «Σκίαστρα»: the tile layout, their colours as slabs; a collection that is one element folds it into the head
  // (Mutina Emisferi).
  shading: { ...DEFAULT_FAMILY, layout: "tile", options: "colours", prefers: "samples", single: "fold" },
  // Wall panels: the tile layout: the line's opening photograph, its facts, its patterns as cards of the maker's
  // drawings, each pattern's page showing its drawing in a frame of its own orientation.
  "wall-panels": { ...DEFAULT_FAMILY, layout: "tile", prefers: "samples", stage: "own" },
  // Bathroom furniture: the fittings layout. The series' room photograph opens the page, or stands in the head when too
  // narrow for the window; the head names the designer and the finishes the series prints; the pieces stand in one
  // grid, a grid of renders in the wide frame; a series the maker prints without pieces shows its sheet's
  // configurations (Antonio Lupi Street). A piece's finish photograph is a sample, so its page opens on the piece.
  furniture: { ...DEFAULT_FAMILY, layout: "fittings", groups: "none", headSplit: PHONE_UP, renders: "wide", finishPhotos: "sample", heroInHead: true },
  // Mirrors: the fittings layout: the opening photograph across the window, the head, then the codes as the maker
  // prints them (Antonio Lupi Collage), each a card with its photograph, or its name while it has none.
  mirrors: { ...DEFAULT_FAMILY, layout: "fittings", groups: "none", headSplit: PHONE_UP },
};

export function familyOf(category: string | null): Family {
  return (category === null ? undefined : FAMILIES[category]) ?? DEFAULT_FAMILY;
}

// ---------------------------------------------------------------- which sections

export type SectionId = "range" | "sizes" | "products" | "configurations" | "codes" | "configurator" | "editorial" | "documents";

/**
 * The standard layout's one order, after the head and the section nav and before the enquiry band (the other layouts
 * keep theirs: TILE_SECTION_ORDER, FITTINGS_SECTION_ORDER, KITCHEN_SECTION_ORDER).
 */
export const SECTION_ORDER: readonly SectionId[] = ["range", "sizes", "products", "configurations", "codes", "configurator", "editorial", "documents"];

export interface SectionEntry {
  readonly id: SectionId;
  /** The section nav's label. */
  readonly label: string;
}

/** What the page receives besides the record: the configurator slot's presence. */
export interface PageSlots {
  readonly configurator: boolean;
}

/** A kitchen's door types, from its finish groups: no carcass, no thickness, each once. */
export function doorTypes(view: CollectionView): readonly string[] {
  return doorTypeNames(view.colours.map((colour) => colour.group ?? "")).filter((name) => name !== "");
}

/** Whether the record has a material close-up for at least one colour and surface. */
function hasMaterial(view: CollectionView): boolean {
  return Object.values(view.material).some((bySurface) => Object.values(bySurface).some((image) => image.src !== null));
}

/** The range explorer (colour × surface with close-up and sizes) needs colours, surfaces and material images. */
export function showsExplorer(view: CollectionView, family: Family): boolean {
  return family.options !== "door-types" && view.colours.length > 0 && view.surfaces.length > 0 && hasMaterial(view);
}

/** How many surfaces have size rows: the rows are keyed by a surface's id, or by "_" in a record without surfaces. */
function sizedSurfaces(view: CollectionView): number {
  const keys = view.surfaces.length > 0 ? view.surfaces.map((surface) => surface.id) : ["_"];
  return keys.filter((key) => (view.formats[key] ?? []).length > 0).length;
}

/**
 * Whether the page shows the format matrix: when the record has size rows for two or more surfaces, and when it has
 * rows that no range explorer lists, so that a size the record states is never left off the page.
 */
export function showsSizes(view: CollectionView, family: Family): boolean {
  const sized = sizedSurfaces(view);
  return sized >= 2 || (sized === 1 && !showsExplorer(view, family));
}

export function showsRange(view: CollectionView, family: Family): boolean {
  if (family.options === "door-types") return doorTypes(view).length > 0;
  return view.colours.length > 0 || view.surfaces.length > 0;
}

/** Each family's word for its options: its key in site.collection.options. */
const OPTION_KEYS: Readonly<Record<Family["options"], string>> = { colours: "options.colours", finishes: "options.finishes", "door-types": "options.doorTypes" };

/** The family's own word for its options («Χρώματα», «Φινιρίσματα», «Πόρτες και υλικά»), from the site.collection messages. */
export function familyWord(family: Family, t: Translate): string {
  return t(OPTION_KEYS[family.options]);
}

/**
 * The options' word: the group every option of the record shares, when they share one (the source's own term, Giant's
 * «Υφές»), else the family's. A kitchen's groups name several door types, so it keeps its family's word.
 */
export function optionsWord(view: Pick<CollectionView, "colours">, family: Family, t: Translate): string {
  const groups = new Set(view.colours.map((colour) => colour.group ?? ""));
  const [shared] = groups;
  return family.options !== "door-types" && groups.size === 1 && shared !== undefined && shared !== "" ? shared : familyWord(family, t);
}

/** The range section's heading: the options' word, «και επιφάνειες» when the record names surfaces. */
export function rangeTitle(view: CollectionView, family: Family, t: Translate): string {
  const word = optionsWord(view, family, t);
  return family.options !== "door-types" && view.surfaces.length > 0 ? t("withSurfaces", { word }) : word;
}

/** The products' unit and heading, by family; `units` is the site.units messages. */
export function productUnits(family: Family, t: Translate, units: Translate): CountUnit & { readonly title: string } {
  return family.products === "compositions"
    ? { one: units("compositions.one"), other: units("compositions.other"), title: t("compositions") }
    : { one: units("products.one"), other: units("products.other"), title: t("products") };
}

/** What the technical data and files section reads of a record: a collection's, or a product's on its sheet. */
export type DocumentsView = Pick<CollectionView, "downloads" | "technical" | "enquiry">;

/** «Τεχνικά στοιχεία και αρχεία», or the one of the two the record has. */
export function documentsTitle(view: Omit<DocumentsView, "enquiry">, t: Translate): string {
  const files = view.downloads.length > 0;
  if (view.technical === undefined) return t("files");
  return files ? t("technicalDataAndFiles") : t("technicalData");
}

/** The page index's word for technical data and files, or the one of the two the record has. */
export function documentsLabel(view: Omit<DocumentsView, "enquiry">, t: Translate): string {
  if (view.technical === undefined) return t("files");
  return view.downloads.length > 0 ? t("technicalAndFiles") : t("technical");
}

/** The sections the record has data for, in the one order, with the section nav's labels (`common`: the site.common messages). */
export function collectionSections(view: CollectionView, slots: PageSlots, t: Translate, common: Translate): readonly SectionEntry[] {
  const family = familyOf(view.category);
  const present: Readonly<Record<SectionId, string | null>> = {
    range: showsRange(view, family) ? optionsWord(view, family, t) : null,
    sizes: showsSizes(view, family) ? t("sizes") : null,
    products: view.products.items.length > 0 ? (family.products === "compositions" ? t("compositions") : t("products")) : null,
    // A sheet's configurations and a list of codes as printed (ConfigurationsSection.tsx, CodesSection.tsx).
    configurations: view.configurations === undefined ? null : t("configurations"),
    codes: view.codes === undefined ? null : t("codes"),
    configurator: slots.configurator ? common("configuration") : null,
    editorial: view.editorial === undefined ? null : common("theCollection"),
    documents: view.downloads.length > 0 || view.technical !== undefined ? documentsLabel(view, t) : null,
  };
  return SECTION_ORDER.flatMap((id) => {
    const label = present[id];
    return label === null ? [] : [{ id, label }];
  });
}

// ---------------------------------------------------------------- the head

export interface HeadFact {
  readonly label: string;
  readonly value: string;
  /** A long value takes the list's whole width. */
  readonly wide: boolean;
}

export interface HeadStatements {
  /** Label and value: what the record states as a fact, a count or a measure. */
  readonly facts: readonly HeadFact[];
  /** The record's fact sentences, as it writes them. */
  readonly notes: readonly string[];
}

/** A value longer than this takes the fact list's whole width. */
const WIDE_VALUE = 26;
/** «4 χρώματα», "2 surface finishes": a count and its noun, of one word or two (Kore's English line is the supplier's two). */
const COUNTED = /^(\d+(?:[.,]\d+)?)\s+(\p{L}+(?:\s\p{L}+)?)$/u;
/** «6 / 9 / 20 mm»: a thickness. */
const THICKNESS = /^[\d.,\s/]+mm$/u;
/** «160×320 cm»: a size. */
const SIZE = /^[\d.,\s×x/]+cm$/u;

const capitalised = (word: string): string => word.charAt(0).toLocaleUpperCase("el") + word.slice(1);
const keyOf = (label: string): string => label.toLocaleLowerCase("el");

/**
 * A fact line as label and value when it is a measure or a count; null when it is a sentence. A measure is read first, so
 * «20 mm» is a thickness, never a count of «mm». The measures' labels are the site.collection messages.
 */
function lineFact(line: string, t: Translate): { readonly label: string; readonly value: string } | null {
  if (THICKNESS.test(line)) return { label: t("thickness"), value: line };
  if (SIZE.test(line)) return { label: t("size"), value: line };
  const counted = COUNTED.exec(line);
  if (counted?.[1] !== undefined && counted[2] !== undefined) return { label: capitalised(counted[2]), value: counted[1] };
  return null;
}

/** The thicknesses as one value: «6 / 9 / 20 mm» when they share the unit, else each with its own. */
export function thicknessValue(values: readonly string[]): string {
  const unit = /\s(\S+)$/u;
  const units = new Set(values.map((value) => unit.exec(value)?.[1] ?? ""));
  if (units.size !== 1 || units.has("")) return values.join(" / ");
  const [only] = units;
  return `${values.map((value) => value.replace(unit, "")).join(" / ")} ${only}`;
}

/**
 * Facts as a fact list shows them (the collection head's, and the product sheet's): each label once, the first given
 * wins; the short facts fill the cells first and the long ones, each a whole row, follow them, so no cell stands alone.
 */
export function arrangeFacts(candidates: readonly SpecRowView[]): readonly HeadFact[] {
  const kept = candidates.reduce<readonly HeadFact[]>(
    (list, fact) => (list.some((other) => keyOf(other.label) === keyOf(fact.label)) ? list : [...list, { ...fact, wide: fact.value.length > WIDE_VALUE }]),
    [],
  );
  return [...kept.filter((fact) => !fact.wide), ...kept.filter((fact) => fact.wide)];
}

/**
 * What the head states: the record's key facts; its fact lines that are counts or measures; its thicknesses when no line
 * gives them; its applications; and how many products it holds. Each label once, the first given wins. The other fact
 * lines are the notes, unless the family keeps them off the page.
 */
export function headStatements(view: CollectionView, appLabel: (application: Application) => string, t: Translate): HeadStatements {
  const family = familyOf(view.category);
  const lines = view.facts.map((line) => ({ line, fact: lineFact(line, t) }));
  const total = view.products.total;
  const candidates: readonly SpecRowView[] = [
    ...view.keyFacts,
    ...lines.flatMap(({ fact }) => (fact === null ? [] : [fact])),
    ...(view.thickness.length > 0 ? [{ label: t("thickness"), value: thicknessValue(view.thickness) }] : []),
    ...(view.applications.length > 0 ? [{ label: t("use"), value: view.applications.map(appLabel).join(" · ") }] : []),
    ...(total > 0 ? [{ label: family.products === "compositions" ? t("compositions") : t("products"), value: String(total) }] : []),
  ];
  const facts = arrangeFacts(candidates);
  const stated = new Set([...facts.map((fact) => keyOf(fact.value)), ...view.applications.map((application) => keyOf(appLabel(application)))]);
  const notes = family.sentences ? lines.flatMap(({ line, fact }) => (fact === null && !stated.has(keyOf(line)) ? [line] : [])) : [];
  return { facts, notes };
}

/** The labels the head states a fact under, lower case: its key facts and its fact lines that are measures or counts. */
function statedLabels(view: CollectionView, t: Translate): ReadonlySet<string> {
  const lines = view.facts.flatMap((line) => {
    const fact = lineFact(line, t);
    return fact === null ? [] : [fact.label];
  });
  return new Set([...view.keyFacts.map((fact) => fact.label), ...lines].map(keyOf));
}

/** A record's labels for its sizes and for its codes, as Greek and English records write them. */
const SIZE_LABELS: readonly string[] = ["μέγεθος", "μεγέθη", "size", "sizes"];
const CODE_LABELS: readonly string[] = ["κωδικός", "κωδικοί", "code", "codes"];
/** The view writes a code the source does not give as this marker (lib/content, formatRowView). */
const NO_CODE = "[PLACEHOLDER]";

/**
 * Whether the page shows a code: a size row's, or a colour's printed as its note (Matheria's «82.10»): a note with a
 * digit is a code, as the option groups read it (product/model.ts, notesNameGroups).
 */
function hasCodes(view: CollectionView): boolean {
  const rowCodes = Object.values(view.formats).some((rows) => rows.some((row) => Object.values(row.codes).some((code) => code !== "" && code !== NO_CODE)));
  return rowCodes || view.colours.some((colour) => colour.note !== undefined && /\d/u.test(colour.note));
}

/**
 * Whether the page shows codes in a section of their own: a sheet's configurations (ConfigurationsSection) or a list of
 * codes as printed (CodesSection), as a record without products prints them (Antonio Lupi Street, Collage).
 */
function listsCodes(view: Pick<CollectionView, "configurations" | "codes">): boolean {
  return (view.configurations?.rows.length ?? 0) > 0 || (view.codes?.codes.length ?? 0) > 0;
}

/** Whether the page shows technical data: the technical table, or the builds a list of codes prints from its sheet. */
function showsTechnical(view: Pick<CollectionView, "technical" | "codes">): boolean {
  return view.technical !== undefined || (view.codes?.builds.length ?? 0) > 0;
}

/** What the line names, in its order, each with whether the page shows it. */
function shownKinds(view: CollectionView, family: Family, t: Translate): readonly (readonly [string, boolean])[] {
  const labels = statedLabels(view, t);
  const options: readonly (readonly [string, boolean])[] =
    family.options === "door-types" ? [] : [[optionsWord(view, family, t).toLocaleLowerCase("el"), view.colours.length > 0 || view.surfaces.length > 0]];
  return [
    ...options,
    [t("missing.sizes"), sizedSurfaces(view) > 0 || SIZE_LABELS.some((label) => labels.has(label))],
    [t("missing.codes"), hasCodes(view) || CODE_LABELS.some((label) => labels.has(label)) || listsCodes(view)],
    [t("missing.technical"), showsTechnical(view)],
    [t("missing.files"), view.downloads.length > 0],
  ];
}

/**
 * Said under the actions: the kinds of data the page does not show because the source does not give them, by name, and
 * nothing when it shows every kind. A record whose products hold their own sizes, codes and files says nothing either.
 * `common` is the site.common messages, which give the word that joins the last two.
 */
export function missingNote(view: CollectionView, t: Translate, common: Translate): string | undefined {
  if (view.products.total > 0) return undefined;
  const absent = shownKinds(view, familyOf(view.category), t).flatMap(([name, shown]) => (shown ? [] : [name]));
  if (absent.length === 0) return undefined;
  const list = absent.length === 1 ? (absent[0] ?? "") : `${absent.slice(0, -1).join(", ")} ${common("and")} ${absent[absent.length - 1]}`;
  return t("missingNote", { list: capitalised(list) });
}

/** The request the page's one action makes: samples where offered, else the family's preference, else information. */
export function primaryRequest(types: readonly EnquiryType[], family: Family): EnquiryType {
  if (types.includes("samples")) return "samples";
  if (types.includes(family.prefers)) return family.prefers;
  return types.includes("info") ? "info" : (types[0] ?? "info");
}

/** The photographs of the stage: the hero, the portraits, the wide one, then the card when it differs; each once. */
export function stageImages(view: CollectionView): readonly ImageView[] {
  const candidates = [view.media.hero, ...(view.media.portraits ?? []), view.media.wide, view.media.card];
  return candidates.reduce<readonly ImageView[]>(
    (kept, image) => (image === null || image === undefined || kept.some((other) => other.src === image.src) ? kept : [...kept, image]),
    [],
  );
}

// ---------------------------------------------------------------- the range and the sizes, as components/ui takes them

/** A swatch chip's and a close-up's image size in pixels: next/image needs one; the stylesheet sizes the frame. */
export const SWATCH_PIXELS = 96;
const CLOSE_UP = { width: 960, height: 1200 } as const;

export function swatchOption(option: OptionView): SwatchOption {
  return {
    value: option.id,
    name: option.name,
    swatch: option.swatch === null ? null : { src: option.swatch, width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" },
    status: option.status,
    ...(option.note === undefined ? {} : { note: option.note }),
  };
}

/**
 * The record's name for its anti-slip rows: the legend's badge that is a word, not a measure («Grip»). A record whose
 * legend names none is shown with «Grip», which Kronos prints too.
 */
export function gripName(view: Pick<CollectionView, "formatLegend">): string {
  return view.formatLegend.find((item) => item.badge !== "" && !/\d/u.test(item.badge))?.badge ?? "Grip";
}

function matrixRow(row: FormatRowView, grip: string): ExplorerFormatRow {
  return {
    format: row.format,
    thickness: row.thickness,
    codes: row.codes,
    ...(row.grip === true ? { grip } : {}),
    ...(row.label === undefined ? {} : { label: row.label }),
  };
}

/** The record's legend as the one line under the explorer's size list (and the product sheet's size table). */
export function legendLine(view: Pick<CollectionView, "formatLegend">): string | undefined {
  const parts = view.formatLegend.map((item) => (item.badge === "" ? item.meaning : `${item.badge}: ${item.meaning}`));
  return parts.length === 0 ? undefined : parts.join(" · ");
}

export function explorerProps(view: CollectionView): RangeExplorerProps {
  const grip = gripName(view);
  const image = (src: string | null, size: { readonly width: number; readonly height: number }) => (src === null ? null : { src, ...size, alt: "" });
  const legend = legendLine(view);
  return {
    id: view.id,
    name: view.name,
    brand: view.brand.name,
    href: view.href,
    colours: view.colours.map(({ id, name }) => ({ id, name })),
    surfaces: view.surfaces.map(({ id, name, desc }) => ({ id, name, description: desc ?? "" })),
    formats: Object.fromEntries(Object.entries(view.formats).map(([surface, rows]) => [surface, rows.map((row) => matrixRow(row, grip))])),
    material: Object.fromEntries(
      Object.entries(view.material).map(([colour, bySurface]) => [
        colour,
        Object.fromEntries(
          Object.entries(bySurface).map(([surface, pair]) => [
            surface,
            { closeUp: image(pair.src, CLOSE_UP), swatch: image(pair.swatch, { width: SWATCH_PIXELS, height: SWATCH_PIXELS }) },
          ]),
        ),
      ]),
    ),
    ...(legend === undefined ? {} : { legend }),
  };
}

export function matrixProps(view: CollectionView): FormatMatrixProps {
  const grip = gripName(view);
  const surfaces = view.surfaces.length > 0 ? view.surfaces.map(({ id, name }) => ({ id, name })) : [{ id: "_", name: view.name }];
  return {
    surfaces,
    formats: Object.fromEntries(Object.entries(view.formats).map(([surface, rows]) => [surface, rows.map((row) => matrixRow(row, grip))])),
    legend: view.formatLegend.map((item) => (item.badge === "" ? { meaning: item.meaning } : { badge: item.badge, meaning: item.meaning })),
  };
}
