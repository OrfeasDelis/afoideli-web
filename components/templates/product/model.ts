// The product sheet's model: one template for every product, so these rules are its whole logic, pure and tested
// (tests/templates/product-model.test.ts). The sheet has a fixed order: the title row, the photographs beside one
// column of blocks (the facts, the action, the options), then the technical data with the files, the related products
// and the enquiry band. A block or section appears only when the record has data for it; the facts state only what the
// record states, each once; nothing branches on a slug or a brand. Content arrives only through the view; the sheet's
// own words are messages (site.product), given in the page's language by the component. The sheet has no configurator
// slot.
import type { GalleryImage } from "@/components/ui/Gallery/types";
import type { SwatchOption } from "@/components/ui/Swatch";
import type { FinishChoice } from "@/components/site/finish-link";
import type { Translate } from "@/components/site/i18n";
import { productPictures } from "@/components/site/product-pictures";
import type { EnquiryType, OptionView, ProductView, SetScopeView, SpecRowView } from "@/lib/content";
import { arrangeFacts, familyOf, gripName, legendLine, primaryRequest, swatchOption, type HeadFact } from "../collection/model";

// ---------------------------------------------------------------- which blocks and sections

/** The blocks of the column beside the photographs, in their one order: the action under the facts, never held over the
 * options at the window's foot, so the first view carries it and covers nothing. */
export type PanelBlock = "facts" | "options" | "action";
export const PANEL_ORDER: readonly PanelBlock[] = ["facts", "action", "options"];

/** The sections under the sheet, in their one order, before the enquiry band. */
export type SheetSection = "documents" | "related";
export const SHEET_SECTION_ORDER: readonly SheetSection[] = ["documents", "related"];

/** The stage: the placeholder, one photograph in its frame, or the gallery with its thumbnails. */
export type StageMode = "pending" | "single" | "gallery";

export interface SheetPlan {
  readonly stage: StageMode;
  readonly panel: readonly PanelBlock[];
  readonly sections: readonly SheetSection[];
}

/** Two strings say the same when they match without regard to case or spacing. */
const keyOf = (text: string): string => text.toLocaleLowerCase("el").replace(/\s+/gu, " ").trim();

// ---------------------------------------------------------------- the facts

export interface SheetFacts {
  /** Label and value: the product's type, when the summary does not already say it, then its key facts. */
  readonly facts: readonly HeadFact[];
  /** The record's features, as it writes them, without one a fact already states. */
  readonly notes: readonly string[];
  /** What a set includes, what is sold separately and what the photograph shows besides it. */
  readonly scope?: SetScopeView;
  /** The model's versions and the measures the record prints for each. */
  readonly versions?: VersionTable;
}

function statesType(view: ProductView): boolean {
  return view.type.trim() !== "" && !keyOf(view.summary).includes(keyOf(view.type));
}

function hasScope(scope: SetScopeView): boolean {
  return scope.included.length > 0 || scope.separate.length > 0 || scope.shown.length > 0;
}

/** The facts, the notes, the scope and the versions; `t` is the site.product messages, which name the type's label. */
export function sheetFacts(view: ProductView, t: Translate): SheetFacts {
  const versions = productVersions(view);
  const own = versions === undefined ? view.keyFacts : view.keyFacts.filter((fact) => !versions.facts.includes(fact));
  const facts = arrangeFacts([...(statesType(view) ? [{ label: t("factType"), value: view.type }] : []), ...own]);
  const stated = new Set([keyOf(view.summary), ...facts.flatMap((fact) => [keyOf(fact.value), keyOf(`${fact.label} ${fact.value}`)])]);
  const notes = view.features.filter((line) => !stated.has(keyOf(line)));
  const scope = view.scope !== undefined && hasScope(view.scope) ? view.scope : undefined;
  return { facts, notes, ...(scope === undefined ? {} : { scope }), ...(versions === undefined ? {} : { versions: versions.table }) };
}

// ---------------------------------------------------------------- a model's versions

/** A model's versions as a table: the measures it prints for each (the columns) and each version's values. */
export interface VersionTable {
  readonly columns: readonly string[];
  readonly rows: readonly { readonly version: string; readonly values: readonly string[] }[];
}

/** A key fact printed for one version of the model: «Διαστάσεις, Yoku S 105», the measure, a comma, the version's name. */
const PER_VERSION = /^(.+?),\s+(.+)$/u;

/**
 * The key facts a record prints for each version of its model (Effe's Yoku S: «Διαστάσεις, Yoku S 105» to «…, Yoku S
 * 45»), as a table of versions by measure; undefined unless two facts or more name a version, a version being named
 * after the model (its name begins with the product's), so that «Ελάχιστη παροχή, δέσμη βροχής», a measure per jet,
 * stays a fact. A version the record does not print a measure for leaves its cell empty, never filled.
 */
export function productVersions(view: Pick<ProductView, "name" | "keyFacts">): { readonly table: VersionTable; readonly facts: readonly SpecRowView[] } | undefined {
  const model = view.name.toLocaleLowerCase("el");
  const facts = view.keyFacts.flatMap((fact) => {
    const match = PER_VERSION.exec(fact.label);
    const measure = match?.[1]?.trim();
    const version = match?.[2]?.trim();
    return measure !== undefined && version !== undefined && version.toLocaleLowerCase("el").startsWith(model) ? [{ fact, measure, version }] : [];
  });
  if (facts.length < 2) return undefined;
  const columns = [...new Set(facts.map((entry) => entry.measure))];
  const versions = [...new Set(facts.map((entry) => entry.version))];
  const rows = versions.map((version) => ({
    version,
    values: columns.map((measure) => facts.find((entry) => entry.version === version && entry.measure === measure)?.fact.value ?? ""),
  }));
  return { table: { columns, rows }, facts: facts.map((entry) => entry.fact) };
}

/**
 * A fact's value printed as bullets («•με υπερχείλιση •με πρόβλεψη για δύο/έξι οπές μπαταρίας», Flaminia's data
 * sheets), each item as printed, so the sheet sets each on a line of its own; null for a value that is not two bullets
 * or more, which stays as it is.
 */
export function bulletItems(value: string): readonly string[] | null {
  if (!value.includes("•")) return null;
  const items = value
    .split("•")
    .map((item) => item.trim())
    .filter((item) => item !== "");
  return items.length >= 2 && value.trim().startsWith("•") ? items : null;
}

/** A part of a code fact's value: printed, or left by the maker to be completed. */
export interface CodePart {
  readonly text: string;
  readonly slot: boolean;
}

/** The labels a record writes its code under, in Greek and in English. */
const CODE_LABELS: readonly string[] = ["κωδικός", "κωδικοί", "code", "codes"];
/** The parts a maker leaves to be completed in a code: «#», or a letter in lower case printed three times or more («tttt»). */
const CODE_SLOT = /#+|([a-z])\1{2,}/gu;

/**
 * A code printed as a pattern (Tubes's «TE# 1400 tttt», «ZATEL# xxxx»: the data sheet's «how to compose and complete
 * the model code»), split into the parts it prints and those left to be completed, so the sheet can mark the latter;
 * null for a fact that is no code, or a code with nothing to complete.
 */
export function codePattern(label: string, value: string): readonly CodePart[] | null {
  if (!CODE_LABELS.includes(label.trim().toLocaleLowerCase("el"))) return null;
  const parts: CodePart[] = [];
  let last = 0;
  for (const match of value.matchAll(CODE_SLOT)) {
    if (match.index > last) parts.push({ text: value.slice(last, match.index), slot: false });
    parts.push({ text: match[0], slot: true });
    last = match.index + match[0].length;
  }
  if (last < value.length) parts.push({ text: value.slice(last), slot: false });
  return parts.some((part) => part.slot) ? parts : null;
}

// ---------------------------------------------------------------- the options

/** One option group: its legend and its options, in the record's order. */
export interface FinishGroup {
  readonly legend: string;
  readonly options: readonly SwatchOption[];
}

/** An option without its note, when the note is said once, as its group's legend. */
function withoutNote({ value, name, swatch, status }: SwatchOption): SwatchOption {
  return { value, name, swatch, ...(status === undefined ? {} : { status }) };
}

/** The groups, in the order their names first appear, each holding its options in the record's order. */
function grouped(finishes: readonly OptionView[], nameOf: (finish: OptionView) => string, keepNote: boolean): readonly FinishGroup[] {
  return [...new Set(finishes.map(nameOf))].map((legend) => ({
    legend,
    options: finishes.filter((finish) => nameOf(finish) === legend).map((finish) => (keepNote ? swatchOption(finish) : withoutNote(swatchOption(finish)))),
  }));
}

/**
 * Whether the notes name the groups the supplier puts the options in (Cielo's «Βασικά χρώματα», «Le Terre di Cielo»;
 * «Φινιρίσματα κεραμικού νιπτήρα»): every option has one, every note is shared by another option, and none reads as a
 * code (a code carries a digit, as Fantini's «24 02 8436» or Zucchetti's «Z94125.X»).
 */
function notesNameGroups(finishes: readonly OptionView[]): boolean {
  const notes = finishes.map((finish) => finish.note);
  return notes.every((note) => note !== undefined && !/\d/u.test(note) && notes.filter((other) => other === note).length >= 2);
}

/**
 * The finishes as option groups: by the record's own group when it gives one; by their note when the notes name the
 * supplier's groups, so the group's name is said once, as the legend, and not under every option; else one group, each
 * option with its note (its code) under its name. The three states stay the swatch's.
 */
export function finishGroups(finishes: readonly OptionView[], t: Translate): readonly FinishGroup[] {
  if (finishes.length === 0) return [];
  const legend = t("finish");
  if (finishes.some((finish) => finish.group !== undefined)) return grouped(finishes, (finish) => finish.group ?? legend, true);
  if (notesNameGroups(finishes)) return grouped(finishes, (finish) => finish.note ?? "", false);
  return [{ legend, options: finishes.map(swatchOption) }];
}

/**
 * The articles sold separately that the product takes (a handle, a rosette: ProductView.separateOptions), as option
 * groups by their record's group, in the order the groups first appear: lists of their own, drawn after the finishes,
 * each holding its own choice (SheetOptions); each article keeps its note, its code. None for a product that takes none.
 */
export function separateGroups(view: Pick<ProductView, "separateOptions">): readonly FinishGroup[] {
  return grouped(view.separateOptions ?? [], (article) => article.group ?? "", true);
}

/** How many options each of several groups shows before «Εμφάνιση όλων (n)». */
export const GROUP_SHOWN = 4;

/** A group's chips: the swatch size and how many show before the rest (undefined: the swatch group's default). */
export interface GroupDisplay {
  readonly size?: "sm";
  readonly max?: number;
}

/**
 * One group keeps the swatch group's defaults (eight, then «Εμφάνιση όλων»). Several groups take the small chip and
 * show their first four each, so every group and the action stay on the first screen; a group of five shows all five
 * rather than hide one behind a button.
 */
export function groupDisplay(groupCount: number, optionCount: number): GroupDisplay {
  if (groupCount <= 1) return {};
  return optionCount > GROUP_SHOWN + 1 ? { size: "sm", max: GROUP_SHOWN } : { size: "sm" };
}

/** A size row as the sheet's table shows it: the size and its variant as printed, the codes by finish. */
export interface SizeRow {
  readonly size: string;
  /** The thickness, the record's anti-slip word and the supplier's label: «6 mm (2.0)», «9 mm Grip». */
  readonly variant: string;
  readonly codes: readonly string[];
  readonly note?: string;
}

/**
 * A finish's name in a code line; with its group when another finish has the same name. The content check (rule-3 in
 * lib/content/integrity/keys.ts) holds every code's key to a finish of the record, so the id stands only for a record
 * that has not passed it.
 */
function finishLabel(finishes: readonly OptionView[], id: string): string {
  const finish = finishes.find((candidate) => candidate.id === id);
  if (finish === undefined) return id;
  const shared = finishes.some((other) => other.id !== id && other.name === finish.name);
  const group = finish.group ?? finish.note;
  return shared && group !== undefined ? `${finish.name} (${group})` : finish.name;
}

export function sizeRows(view: ProductView): readonly SizeRow[] {
  const grip = gripName(view);
  const named = view.finishes.length > 1;
  const nameOf = (id: string): string => finishLabel(view.finishes, id);
  return view.formats.map((row) => ({
    size: row.format,
    variant: `${row.thickness}${row.grip === true ? ` ${grip}` : ""}${row.label === undefined ? "" : ` (${row.label})`}`,
    codes: Object.entries(row.codes).map(([id, code]) => (named ? `${nameOf(id)}: ${code}` : code)),
    ...(row.note === undefined ? {} : { note: row.note }),
  }));
}

/** The record's legend of the size table, as one line. */
export function sizeLegend(view: ProductView): string | undefined {
  return legendLine(view);
}

// ---------------------------------------------------------------- the stage

/** A photograph of the stage, with the caption the record gives it. */
export interface StagePicture extends GalleryImage {
  readonly caption?: string;
}

export interface StagePictures {
  /** The photographs that have a file, in the record's order. */
  readonly images: readonly StagePicture[];
  /** The finishes as the shared selection takes them, each with its photograph's place among `images`. */
  readonly finishes: readonly FinishChoice[];
}

export function stagePictures(view: ProductView): StagePictures {
  const { images, finishes } = productPictures(view.gallery, view.finishes);
  const captions = view.gallery.flatMap((image) => (image === null ? [] : [image.caption]));
  return {
    images: images.map((image, position) => {
      const caption = captions[position];
      return caption === undefined || caption === "" ? image : { ...image, caption };
    }),
    finishes,
  };
}

/**
 * Where the stage opens. On the first finish's photograph (`finish`), where a finish's photograph shows the product in
 * that finish; on the product's own first photograph (`product`) in a family whose finish photographs are samples of
 * the material (Family.finishPhotos, bathroom furniture), so that a washbasin's page opens on the washbasin.
 */
export function stageOpening(view: Pick<ProductView, "category">): "finish" | "product" {
  return familyOf(view.category ?? null).finishPhotos === "sample" ? "product" : "finish";
}

/**
 * The finishes as the swatch group shows them. In a family whose finish photographs are samples of the material, a
 * finish the record gives no swatch shows its own sample, the gallery picture its record ties it to, in its chip (the
 * design rules want the manufacturer's material image, never a painted colour); every other finish stays as its record
 * has it.
 */
export function sampledFinishes(view: Pick<ProductView, "category" | "finishes" | "gallery">): readonly OptionView[] {
  if (stageOpening(view) !== "product") return view.finishes;
  return view.finishes.map((finish) => {
    const sample = finish.swatch === null && finish.image !== undefined ? view.gallery[finish.image] : null;
    return sample === null || sample === undefined ? finish : { ...finish, swatch: sample.src };
  });
}

/**
 * Whether the stage reads its photographs with the trim test (TrimProbe), in a family whose renders stand in the wide
 * frame (Family.renders, bathroom furniture): a render small in a large plain ground fills the stage as far as only
 * ground is lost (Inda's washbasin tops), and a picture on a plain ground that the frame would crop is contained (a
 * Zebis model's dimensioned drawing among its room photographs); a photograph stays as the gallery draws it.
 */
export function probesStage(view: Pick<ProductView, "category">): boolean {
  return familyOf(view.category ?? null).renders === "wide";
}

/** The editorial frame's shape, width to height: a picture at least this wide fills it. */
const EDITORIAL = 3 / 2;

/**
 * The frame of the stage's one picture: the editorial 3:2, or the square frame for a family that asks for its own (wall
 * panels, stage: "own") when the one picture is contained (a drawing, an isolated product) and narrower than the
 * editorial frame, so that an upright drawing is not drawn small in a wide frame of stone.
 */
export function stageFrame(view: Pick<ProductView, "category" | "imageMode">, pictures: readonly Pick<StagePicture, "image">[]): "3x2" | "1x1" {
  const [only] = pictures;
  const own = familyOf(view.category ?? null).stage === "own" && view.imageMode === "isolated";
  return own && pictures.length === 1 && only !== undefined && only.image.width < only.image.height * EDITORIAL ? "1x1" : "3x2";
}

function stageMode(view: ProductView): StageMode {
  const count = view.gallery.filter((image) => image !== null).length;
  if (count === 0) return "pending";
  return count === 1 ? "single" : "gallery";
}

// ---------------------------------------------------------------- the plan

export function sheetPlan(view: ProductView, t: Translate): SheetPlan {
  const facts = sheetFacts(view, t);
  const panel: Readonly<Record<PanelBlock, boolean>> = {
    facts: facts.facts.length > 0 || facts.notes.length > 0 || facts.scope !== undefined || facts.versions !== undefined,
    options: view.finishes.length > 0 || view.formats.length > 0 || (view.separateOptions ?? []).length > 0,
    action: true,
  };
  const sections: Readonly<Record<SheetSection, boolean>> = {
    documents: view.downloads.length > 0 || view.technical !== undefined,
    related: view.related.length > 0,
  };
  return {
    stage: stageMode(view),
    panel: PANEL_ORDER.filter((block) => panel[block]),
    sections: SHEET_SECTION_ORDER.filter((section) => sections[section]),
  };
}

// ---------------------------------------------------------------- the request, the way back, the related products

/** The request the one action makes: samples where offered, else information, else the record's first. */
export function sheetRequest(view: ProductView): EnquiryType {
  return primaryRequest(view.enquiry.types, familyOf(null));
}


/** The related products' heading: the collection's, when every one of them belongs to the product's collection. */
export function relatedTitle(view: ProductView, t: Translate): string {
  const { collection } = view;
  if (collection === null) return t("relatedTitle");
  return view.related.every((card) => card.collection?.slug === collection.slug) ? t("fromCollection", { name: collection.name }) : t("relatedTitle");
}
