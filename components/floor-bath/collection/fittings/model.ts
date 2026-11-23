// The fittings layout's rules (round 15), pure and tested (tests/floor-bath/collection-fittings-model.test.ts). The
// fittings page follows the order of the reference collection page the user chose (product-pages-drafts/faucets-schema.html),
// drawn in this site's own design: the hero to the window's edges, the head in two columns (the name and the designer
// beside the lead, the facts, the actions and the finishes), a row of photographs, the products grouped by use, files
// and showrooms, similar collections. These rules decide which group a product joins (read from its own type line: the
// records hold no group), which photograph goes where (each file once) and in which frame and slot, what the head states
// under the name and what it leaves to the fact list, the catalogue the head offers, the finishes a cell shows, and the
// page index. A part renders only when the record has data for it; nothing branches on a slug or a brand. Round 17: a type
// line, a key fact's label and a document's name are read in Greek and in English alike, so a product joins the same
// group on both pages; the page's own words are messages, given in the page's language.
import type { Translate } from "@/components/site/i18n";
import { GUTTER_UP, minWidth, PAGE_MAX, PHONE_UP, sizes, WIDE_UP } from "@/components/site/widths";
import type { Application, CardFinishView, CollectionView, DownloadView, EditorialView, ImageView, OptionView, ProductCard, SpecRowView } from "@/lib/content";
import { documentsLabel, familyOf, headStatements, optionsWord, stageImages, type HeadStatements, type ProductGrouping } from "../model";
import { openerShape } from "../shared/model";

/** A text without its accents, in lower case and with one sigma, so that «ΜΠΑΤΑΡΙΑ ΝΙΠΤΗΡΑ» reads as «μπαταρία νιπτήρα» does. */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("el").replace(/ς/gu, "σ");

// ---------------------------------------------------------------- the products by use

/** The uses a type line can name, in the page's fixed order, then the group of the types that name none. */
export type UseGroupId = "basin" | "bidet" | "shower" | "bath" | "kitchen" | "other";

interface UseRule {
  readonly id: Exclude<UseGroupId, "other">;
  /**
   * The use's word as a plain type line writes it, in Greek or in English: «νιπτήρα» or basin (and washbasin), «μπιντέ» or
   * bidet, «ντους» or «ντουζ-» or shower, «μπανιέρας» or bath (not bathroom), «κουζίνας» or kitchen and sink. The supplier's
   * English leaves the shower out of two lines whose Greek names it: «Ράγα ντους» is a slide rail and «Ντουζ υγιεινής WC»
   * a WC hydrobrush, so those words stand for it, and both languages group every product alike
   * (tests/site/fittings-groups-languages.test.ts).
   */
  readonly word: RegExp;
}

/**
 * The order of the reference page's groups. «Μπάνιου-ντους», bath-shower, is a shower; «μπάνιου» alone names no use. A use's
 * title is its key in site.collection.uses.
 */
const USE_RULES: readonly UseRule[] = [
  { id: "basin", word: /νιπτηρ|basin/u },
  { id: "bidet", word: /μπιντε|bidet/u },
  { id: "shower", word: /ντου[σζ]|shower|slide rail|hydrobrush/u },
  { id: "bath", word: /μπανιερ|\bbath(?!room)/u },
  { id: "kitchen", word: /κουζιν|kitchen|\bsink/u },
];

const OTHER = { id: "other" } as const;

/** The use a product's type line names: the first of the fixed order it names, else «other». */
export function useGroupOf(type: string): UseGroupId {
  const text = plain(type);
  return USE_RULES.find((rule) => rule.word.test(text))?.id ?? OTHER.id;
}

// ---------------------------------------------------------------- the products by piece (round 17)

/** The pieces a sanitary or radiator product can be, in the page's fixed order, then the group of those that name none. */
export type PieceId = "basin" | "wc" | "bidet" | "shower" | "bath" | "kitchen" | "radiator" | "other";

interface PieceRule {
  readonly id: Exclude<PieceId, "other">;
  /**
   * The piece's word as a plain name or type line writes it, in Greek or in English: «νιπτήρας» or (wash)basin, «λεκάνη» or
   * WC or toilet, «μπιντέ» or bidet, «ντους» or shower, «μπανιέρα» or bath (not bathroom), «κουζίνα» or kitchen and sink
   * (as the uses read them, so that a use a record lists always has its group), «θερμαντικό σώμα» or radiator.
   */
  readonly word: RegExp;
}

const PIECE_RULES: readonly PieceRule[] = [
  { id: "basin", word: /νιπτηρ|basin/u },
  { id: "wc", word: /λεκαν|\bwc\b|toilet/u },
  { id: "bidet", word: /μπιντε|bidet/u },
  { id: "shower", word: /ντου[σζ]|shower/u },
  { id: "bath", word: /μπανιερ|\bbath(?!room)/u },
  { id: "kitchen", word: /κουζιν|kitchen|\bsink/u },
  { id: "radiator", word: /θερμαντικ|radiator/u },
];

const firstPiece = (text: string): PieceId | undefined => PIECE_RULES.find((rule) => rule.word.test(plain(text)))?.id;

/**
 * The piece a product is: the first its name names, since a sanitary maker names the piece in the article's name («Back to
 * wall one hole bidet») where its type line may name a shelf of two («floor mounted wc & bidet»); else the first its type
 * line names; else «other». The name is the maker's in both languages and the type line is translated, so both pages read
 * the same piece.
 */
export function pieceOf(item: Pick<ProductCard, "name" | "type">): PieceId {
  return firstPiece(item.name) ?? firstPiece(item.type) ?? OTHER.id;
}

/** Every group a page can show: a use, a piece, a kind its maker names (round 17, wave 5), or the one group of a page that groups nothing. */
export type ProductGroupId = UseGroupId | PieceId | `type-${number}` | "all";

export interface ProductGroup {
  readonly id: ProductGroupId;
  readonly title: string;
  readonly items: readonly ProductCard[];
}

/** The groups in their fixed order, each holding, in the record's order, the products `groupsOf` puts in it. */
function grouped(items: readonly ProductCard[], order: readonly ProductGroupId[], groupsOf: (item: ProductCard) => readonly string[], t: Translate): readonly ProductGroup[] {
  return order.flatMap((id) => {
    const members = items.filter((item) => groupsOf(item).includes(id));
    return members.length === 0 ? [] : [{ id, title: t(`uses.${id}`), items: members }];
  });
}

// ---------------------------------------------------------------- the products by the kind their maker names (round 17, wave 5)

/** A 3D element as a plain type line names it, in Greek or in English: «τρισδιάστατο στοιχείο», "3D element". */
const THREE_D = /τρισδιαστατ|\b3d\b/u;

const isThreeD = (item: Pick<ProductCard, "type">): boolean => THREE_D.test(plain(item.type));

/**
 * Whether the products hold a 3D element (Faces & Figures' Body brick beside its tiles): a tile collection that sells one
 * is a set of pieces of different kinds, so its page groups them by the kind each type line names (`types`).
 */
export function holdsThreeDElement(items: readonly Pick<ProductCard, "type">[]): boolean {
  return items.some(isThreeD);
}

/** The one kind every 3D element joins, whatever its type line says, titled by the site.collection messages. */
const THREE_D_KIND = "\u0000threeD";

/**
 * The products by the kind their type line names, each kind titled by its type line as the record writes it (its first
 * product's), the kinds in the order their first product comes in the record; the 3D elements last, in one kind titled
 * «Τρισδιάστατα στοιχεία», each keeping its own type line on its card. The type lines are compared plain, so
 * «ΔΙΑΚΟΣΜΗΤΙΚΑ ΣΤΟΙΧΕΙΑ» joins «Διακοσμητικά στοιχεία».
 */
function byType(items: readonly ProductCard[], t: Translate): readonly ProductGroup[] {
  const kindOf = (item: ProductCard): string => (isThreeD(item) ? THREE_D_KIND : plain(item.type));
  const kinds = [...new Set(items.map(kindOf))];
  const ordered = [...kinds.filter((kind) => kind !== THREE_D_KIND), ...kinds.filter((kind) => kind === THREE_D_KIND)];
  return ordered.map((kind, index) => {
    const members = items.filter((item) => kindOf(item) === kind);
    const title = kind === THREE_D_KIND ? t("uses.threeD") : (members[0]?.type ?? kind);
    return { id: `type-${index + 1}` as const, title, items: members };
  });
}

/**
 * The products by the use their type names, in the fixed order with the rest last; each group keeps the record's order, and
 * a use no product names has none. `t` is the site.collection messages, which title the groups. Round 17: a family may
 * group its products by the piece each is (sanitary ware, radiators: `pieceOf`), or not at all (one group, `all`). A
 * record's own list of uses (S-04) puts the product in each of them, whichever the rule. Wave 5: or by the kind each type
 * line names (`types`, byType).
 */
export function productGroups(items: readonly ProductCard[], t: Translate, grouping: ProductGrouping = "uses"): readonly ProductGroup[] {
  if (grouping === "none") return items.length === 0 ? [] : [{ id: "all", title: t("products"), items }];
  if (grouping === "types") return byType(items, t);
  if (grouping === "pieces") {
    return grouped(items, [...PIECE_RULES.map((rule) => rule.id), OTHER.id], (item) => item.uses ?? [pieceOf(item)], t);
  }
  return grouped(items, [...USE_RULES.map((rule) => rule.id), OTHER.id], (item) => item.uses ?? [useGroupOf(item.type)], t);
}

/**
 * How many columns a group takes in the row of groups (round 17, wave 4, the owner's answer q-small-groups): a group of one
 * or two cells takes as many, so that small groups stand side by side in one row instead of each leaving empty cells; any
 * other group, and the one group of a page, takes the whole row (null). Lines of names stay under their group's cells.
 */
export function groupSpan(cells: number, groups: number): 1 | 2 | null {
  if (groups < 2) return null;
  return cells === 1 || cells === 2 ? cells : null;
}

/** A group's place on the page, which its jump link leads to. */
export function groupAnchor(id: ProductGroupId): string {
  return `products-${id}`;
}

/**
 * A product cell's image slot, for next/image: the page's column (the shell's margins: 18px each below 600px, 3vw from
 * it) shared by two cells to 760px, three from 761px and four from 1051px (collection-fittings-products.css), less the
 * grid's hairlines; at most 366px, four across in the widest column (1560px). The widths Chromium draws, rounded up.
 */
export const CELL_SIZES = sizes([[minWidth(PAGE_MAX), "366px"], [minWidth(WIDE_UP), "24vw"], [minWidth(PHONE_UP), "32vw"]], "calc(50vw - 19px)");

// ---------------------------------------------------------------- the photographs

/** The system's editorial frame, 3:2, which the opener takes below 1051px. */
const EDITORIAL_RATIO = 3 / 2;

/** Whether the hero is wider than that frame: it then keeps its own shape there, so nothing at its sides is cut. */
export function heroKeepsShape(image: Pick<ImageView, "width" | "height">): boolean {
  return image.width > image.height * EDITORIAL_RATIO;
}

/** Where each of the record's photographs goes on the fittings page; each file once. */
export interface FittingsPhotos {
  /** The hero, to the window's edges; null when the record has none or that frame does not suit it. */
  readonly opener: ImageView | null;
  /** One photograph left over: the head shows it under the name. */
  readonly head: ImageView | null;
  /** None, or two and more left over: the row. */
  readonly row: readonly ImageView[];
}

/**
 * The hero opens the page when the window-wide frame suits it (openerShape, the tile layout's rule too); one it does
 * not suit, a portrait, a square or a small file, opens nothing and is the first of the record's other photographs. Those,
 * each once and without the editorial's own (its section shows it): one alone stands under the name in the head, two and
 * more form the row. No photograph is lost. Round 17: when nothing opens the page and three or more are left over (Flaminia
 * App's square hero and three others), the first stands in the head, so that the first view holds a photograph, and the
 * others, two or more, form the row; two left over still form the row, so that none stands alone. Every taps record opens
 * on its hero, so its photographs go where they went. A family that does not open on its hero (`opens`, accessories) gives
 * it to the head by the same rules.
 */
export function fittingsPhotos(view: CollectionView, opens = true, heroInHead = false): FittingsPhotos {
  const hero = view.media.hero;
  const opener = opens && hero !== null && openerShape(hero) === "wide" ? hero : null;
  const editorial = view.editorial?.image ?? null;
  const rest = stageImages(view).filter((image) => image.src !== opener?.src && image.src !== editorial?.src);
  const [first, ...others] = rest;
  if (heroInHead && opener === null && hero !== null && first?.src === hero.src) return heroLeads(first, others, view.media.card);
  if (first !== undefined && (rest.length === 1 || (opener === null && others.length >= 2))) return { opener, head: first, row: others };
  return { opener, head: null, row: rest };
}

/**
 * Round 17, wave 5 (Family.heroInHead, bathroom furniture): a hero that does not open the page stands in the head, so that
 * the first view holds the series' room photograph; two photographs and more left over form the row; one left over that is
 * the record's card, the picture of the collection's listings, is not set alone in a row (Zebis Smile's card is also a
 * model's own photograph, which the grid shows); one that is not the card keeps the row it had, with the hero.
 */
function heroLeads(hero: ImageView, others: readonly ImageView[], card: ImageView | null): FittingsPhotos {
  if (others.length === 1 && others[0]?.src !== card?.src) return { opener: null, head: null, row: [hero, ...others] };
  return { opener: null, head: hero, row: others.length >= 2 ? others : [] };
}

/**
 * The frame of the head's photograph: the head's own 3:2 for a landscape one; the system's 4:5 for a square or portrait
 * one, such as a hero that does not open the page, so that it is not cut to a strip of its middle.
 */
export function headFrame(image: Pick<ImageView, "width" | "height">): "3x2" | "4x5" {
  return image.width > image.height ? "3x2" : "4x5";
}

/**
 * The head's photograph slot, for next/image: the page's column (as a product cell's) while the head is one column, to
 * 1050px; from 1051px five of its twelve columns, less a gap, beside the words (collection-fittings.css); at most 592px,
 * in the widest column (1560px). The widths Chromium draws, rounded up.
 */
export const HEAD_PHOTO_SIZES = sizes([[minWidth(PAGE_MAX), "592px"], [minWidth(WIDE_UP), "38vw"], [minWidth(GUTTER_UP), "94vw"]], "calc(100vw - 36px)");

/**
 * Round 17: the slot of the photograph of a head that stands in two columns from 761px (a head that opens the page, or a
 * family's whose `headSplit` is 761), as the standard head does since A-03.
 */
export const HEAD_PHOTO_SIZES_EARLY = sizes([[minWidth(PAGE_MAX), "592px"], [minWidth(PHONE_UP), "38vw"]], "calc(100vw - 36px)");

/**
 * Whether the editorial's section shows its own photograph: not when the opener shows the same file, which keeps its
 * place at the top (as the tile layout's opener keeps a file its about split would repeat); the editorial's words then
 * stand alone, so that the page shows each file once. An editorial without a photograph keeps its frame, as before.
 */
export function editorialShowsPhoto(editorial: Pick<EditorialView, "image">, photos: Pick<FittingsPhotos, "opener">): boolean {
  return editorial.image === null || editorial.image.src !== photos.opener?.src;
}

// ---------------------------------------------------------------- the head

/** The labels of a designer's key fact, plain, as Greek and English records write them. */
const DESIGNER_LABELS: readonly string[] = ["σχεδιαστησ", "σχεδιαστεσ", "σχεδιασμοσ", "designer", "designers", "design"];

/** The record's designer, from its key facts, or undefined. */
export function designerOf(view: Pick<CollectionView, "keyFacts">): SpecRowView | undefined {
  return view.keyFacts.find((fact) => DESIGNER_LABELS.includes(plain(fact.label)));
}

/** What the head states: the designer under the name, the facts and the fact sentences beside it. */
export interface FittingsStatements extends HeadStatements {
  /** Stated once, under the name, so the fact list leaves it out. */
  readonly designer?: SpecRowView;
}

/**
 * The head's statements (headStatements): the designer taken out of the facts to stand under the name, and the count of
 * finishes left to the finish list, which names each of them right under the facts.
 */
export function fittingsStatements(view: CollectionView, appLabel: (application: Application) => string, t: Translate): FittingsStatements {
  const { facts, notes } = headStatements(view, appLabel, t);
  const designer = designerOf(view);
  const listed = view.colours.length > 0 ? plain(optionsWord(view, familyOf(view.category), t)) : undefined;
  const kept = facts.filter(
    (fact) => plain(fact.label) !== listed && !countsTheList(fact, listed, view.colours.length) && (designer === undefined || plain(fact.label) !== plain(designer.label)),
  );
  const said = designer === undefined ? notes : notes.filter((note) => !creditsOnly(note, designer.value));
  return designer === undefined ? { facts: kept, notes: said } : { designer, facts: kept, notes: said };
}

/**
 * Round 17: a fact whose label names the finishes in more words («Κεραμικά φινιρίσματα», "Ceramic finishes") and whose
 * value is the number the finish list shows is the list's count, so the list says it; another number is the source's own
 * and stays.
 */
function countsTheList(fact: SpecRowView, listed: string | undefined, count: number): boolean {
  return listed !== undefined && plain(fact.label).includes(listed) && fact.value === String(count);
}

/**
 * Round 17: a fact sentence that is only the designer's credit, the name and one word («Σχέδιο Karim Rashid», "Design
 * Karim Rashid"), says what the head states under the name; a sentence that says more stays.
 */
function creditsOnly(note: string, designer: string): boolean {
  const text = plain(note);
  const name = plain(designer);
  if (!text.includes(name)) return false;
  const rest = text.replace(name, "").trim();
  return rest !== "" && !/\s/u.test(rest);
}

/**
 * A catalogue as the record names its document, in Greek or as the source writes it (and so in English): the word, at the
 * start of a word, so that a «τιμοκατάλογος», a price list, is none.
 */
const CATALOGUE = /(?:^|[^\p{L}])(?:καταλογ|catalog)/u;
/** A document that names itself a catalogue of prices or of spare parts is not the collection's catalogue. */
const PRICES_OR_PARTS = /(?:^|[^\p{L}])(?:τιμ|ανταλλακτικ|price|spare)/u;

/** The record's catalogue: the first document it names one, not a list of prices or of spare parts; undefined when it has none. */
export function catalogueOf(downloads: readonly DownloadView[]): DownloadView | undefined {
  return downloads.find((download) => {
    const label = plain(download.label);
    return CATALOGUE.test(label) && !PRICES_OR_PARTS.test(label);
  });
}

/**
 * The catalogue the head offers: only one that is a file to open. One the source sends on request is asked for through
 * the enquiry form, as the primary action is, so the head leaves it to the files list.
 */
export function headCatalogue(downloads: readonly DownloadView[]): DownloadView | undefined {
  const catalogue = catalogueOf(downloads);
  return catalogue !== undefined && catalogue.status === "available" && catalogue.url !== "" ? catalogue : undefined;
}

// ---------------------------------------------------------------- the head's finishes (round 17)

/**
 * The note every finish of the record shares, when it names the list rather than a finish: the same words under each,
 * with no digit, so not a code (Itaca's 27 colours each read «Φινιρίσματα κεραμικού νιπτήρα»). The list then takes it as
 * its title, said once, and no finish repeats it; undefined when the notes differ or any finish has none.
 */
export function sharedNote(options: readonly Pick<OptionView, "note">[]): string | undefined {
  const [first] = options;
  const note = first?.note;
  if (note === undefined || note === "" || /\d/u.test(note)) return undefined;
  return options.every((option) => option.note === note) ? note : undefined;
}

/**
 * How many finishes the head lists before «Εμφάνιση όλων (n)»: twelve, two columns of six. Every taps record lists twelve or
 * fewer (Nostromo 11, Aurelia 10, Octo X 6), so their heads are drawn as before; sanitary ware's ceramic colours run to 27.
 */
export const FINISHES_SHOWN = 12;

/** The finishes the head shows at first, and the rest that «Εμφάνιση όλων (n)» shows: none held back for `max` or fewer. */
export function finishesShown<T>(options: readonly T[], max: number = FINISHES_SHOWN): { readonly shown: readonly T[]; readonly rest: readonly T[] } {
  if (!Number.isInteger(max) || max < 1) throw new RangeError(`The head shows a positive whole number of finishes, not ${max}`);
  return options.length <= max ? { shown: options, rest: [] } : { shown: options.slice(0, max), rest: options.slice(max) };
}

// ---------------------------------------------------------------- a series of few products in one grid (round 17)

/**
 * How many cells stand across in a grid with no group (`none`, a series of a few accessories): as many as it has
 * products, two to four, so that a series of three fills its row with no empty cell and a series of two shows its
 * packshots at half the page. Null for four and more: the grid's own two, three and four across.
 */
export function fewAcross(count: number): 2 | 3 | null {
  return count === 2 || count === 3 ? count : null;
}

/**
 * Round 17, wave 5: the type line every product of the page shares, when it has two or more (Zebis Smile's twenty models
 * all read «ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ», the head's own category): a line that tells no cell apart, so no cell says it (CLAUDE.md: a
 * card is a name and one specific line). Undefined when the lines differ, or there is one product.
 */
export function sharedType(items: readonly Pick<ProductCard, "type">[]): string | undefined {
  const [first, ...others] = items;
  if (first === undefined || others.length === 0 || first.type.trim() === "") return undefined;
  return others.every((item) => item.type === first.type) ? first.type : undefined;
}

/** Round 17, wave 5 (Family.renders): the frame a grid of renders stands in, the system's editorial frame, 3:2. */
export const WIDE_RENDERS_RATIO = 3 / 2;

/**
 * A wide frame's image slot, for next/image: twice a cell's (CELL_SIZES), since the trim may draw a render up to twice the
 * size the frame alone draws it (trim.ts, TRIM_ZOOM), and the file must stay sharp at that size.
 */
export const WIDE_CELL_SIZES = sizes([[minWidth(PAGE_MAX), "732px"], [minWidth(WIDE_UP), "48vw"], [minWidth(PHONE_UP), "64vw"]], "calc(100vw - 38px)");

/**
 * Whether a grid's cells stand in the wide frame: in a family that asks for it, when every pictured product of the grid is
 * an isolated render (a grid never mixes card sizes, so one photograph keeps them all square).
 */
export function widensRenders(pictured: readonly Pick<ProductCard, "imageMode">[], renders: "square" | "wide" = "square"): boolean {
  return renders === "wide" && pictured.length > 0 && pictured.every((item) => item.imageMode === "isolated");
}

/** A cell's image slot in such a grid: the page's column shared by two or three cells from 761px, two below. */
export const FEW_CELL_SIZES: Readonly<Record<2 | 3, string>> = {
  2: sizes([[minWidth(PAGE_MAX), "735px"], [minWidth(PHONE_UP), "47vw"]], "calc(50vw - 19px)"),
  3: sizes([[minWidth(PAGE_MAX), "490px"], [minWidth(PHONE_UP), "32vw"]], "calc(50vw - 19px)"),
};

// ---------------------------------------------------------------- a cell's finishes

/** A cell shows four finishes, then counts the rest, as the reference does. */
export const FINISH_DOTS = 4;

export interface FinishDots {
  readonly shown: readonly CardFinishView[];
  /** How many more the product has, «+N». */
  readonly rest: number;
}

export function finishDots(finishes: readonly CardFinishView[], max: number = FINISH_DOTS): FinishDots {
  if (!Number.isInteger(max) || max < 1) throw new RangeError(`A cell shows a positive whole number of finishes, not ${max}`);
  const shown = finishes.slice(0, max);
  return { shown, rest: finishes.length - shown.length };
}

// ---------------------------------------------------------------- the sizes and the page index

/** Whether the record states a size row, on a surface or without one: the page shows them in a section of their own. */
export function hasSizeRows(view: Pick<CollectionView, "formats">): boolean {
  return Object.values(view.formats).some((rows) => rows.length > 0);
}

export type FittingsSectionId = "photos" | "charts" | "products" | "configurations" | "codes" | "sizes" | "configurator" | "editorial" | "documents" | "similar";

/**
 * The fittings page's sections, in its one order, after the head and before the enquiry band. Round 17, wave 6: the colour
 * charts (ChartRow.tsx) after the photographs, beside the head's list of the codes they print and before the products.
 */
export const FITTINGS_SECTION_ORDER: readonly FittingsSectionId[] = ["photos", "charts", "products", "configurations", "codes", "sizes", "configurator", "editorial", "documents", "similar"];

/** Round 17, wave 6: whether the record holds colour charts, which the page shows as a row (ChartRow.tsx). */
export function hasCharts(view: Pick<CollectionView, "charts">): boolean {
  return (view.charts?.length ?? 0) > 0;
}

export interface FittingsSectionEntry {
  readonly id: FittingsSectionId;
  readonly label: string;
}

/** What the page shows that the record alone does not decide: the row of photographs and the slots' parts. */
export interface FittingsPresence {
  readonly photos: boolean;
  readonly configurator: boolean;
  readonly similar: boolean;
}

/** The sections the page shows, in the one order, with the page index's labels (site.collection and site.common messages). */
export function fittingsSections(view: CollectionView, presence: FittingsPresence, t: Translate, common: Translate): readonly FittingsSectionEntry[] {
  const compositions = familyOf(view.category).products === "compositions";
  const labels: Readonly<Record<FittingsSectionId, string | null>> = {
    photos: presence.photos ? common("photos") : null,
    charts: hasCharts(view) ? t("charts") : null,
    products: view.products.items.length > 0 ? (compositions ? t("compositions") : t("products")) : null,
    configurations: view.configurations === undefined ? null : t("configurations"),
    codes: view.codes === undefined ? null : t("codes"),
    sizes: hasSizeRows(view) ? t("sizes") : null,
    configurator: presence.configurator ? common("configuration") : null,
    editorial: view.editorial === undefined ? null : common("theCollection"),
    documents: view.downloads.length > 0 || view.technical !== undefined ? documentsLabel(view, t) : null,
    similar: presence.similar ? t("similar") : null,
  };
  return FITTINGS_SECTION_ORDER.flatMap((id) => {
    const label = labels[id];
    return label === null ? [] : [{ id, label }];
  });
}
