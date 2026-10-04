// The Ceramica Cielo Itaca washbasin configurator's logic, pure: type → cabinet type and width → colour and finish →
// fittings. Itaca's washbasins are separate products in the data (an on-top, a pedestal, a round freestanding one and six
// with a cabinet), so a choice of type, cabinet and width is a lookup of the product, and the colours and finishes are
// those that product lists. A choice never builds a code: the supplier prints one for the oval washbasin (with or without
// overflow) and six for the symmetrical cabinet without saying which is which, and for the rest none, so the summary
// says «Κατόπιν ερωτήματος» (the source is silent), as the content rules say.
//
// Options the choices so far rule out stay in their step, unavailable, with the choice that rules them out as the reason
// («Δεν διατίθεται με την επιλογή «Κρεμαστό»»). A step that does not apply to the product (the cabinet's finish, the
// overflow) is left out. The fittings are documented for the oval washbasin only; for the others the option is unknown.
import type { DownloadView } from "@/components/ds/Downloads";
import type { SwatchOption } from "@/components/ds/Swatch";
import type { ImageView } from "@/components/ds/types";
import type { Query } from "./query";
import type { StepView, SummaryView } from "./types";

export const ITACA_PATH = "/collections/ceramica-cielo-itaca";
export const ITACA_KEYS = ["t", "c", "w", "cc", "cf", "o", "a", "af"] as const;
export type ItacaKey = (typeof ITACA_KEYS)[number];

export interface ItacaSwatch {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}
export interface ItacaImage extends ItacaSwatch {
  readonly alt: string;
}
export interface ItacaFinish {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly group: string;
  readonly swatch: ItacaSwatch | null;
}
export interface ItacaProduct {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  /** As the supplier prints it («mobile cm 87 x 33,5 x 85 h»). */
  readonly dimensions: string;
  readonly articleCodes: readonly string[];
  readonly sourceUrl: string;
  readonly image: ItacaImage | null;
  /** The finish ids the product lists, with the photograph that shows the finish, when the source has one. */
  readonly finishes: readonly { readonly id: string; readonly image: ItacaImage | null }[];
  readonly downloads: readonly DownloadView[];
}
export interface ItacaData {
  readonly name: string;
  readonly designer: string;
  readonly sourceUrl: string;
  readonly finishes: Readonly<Record<string, ItacaFinish>>;
  readonly groupLabels: Readonly<Record<string, string>>;
  readonly products: Readonly<Record<string, ItacaProduct>>;
  /** The oval washbasin's printed codes, by overflow. */
  readonly overflowCodes: { readonly without: string; readonly with: string };
  /** The symmetrical cabinet's printed codes, which the source does not map to finish or side. */
  readonly symmetricalCodes: readonly string[];
}

export const TYPES = [
  { id: "on-top", label: "Επικαθήμενος νιπτήρας", product: "343" },
  { id: "pedestal", label: "Νιπτήρας με κολώνα", product: "344" },
  { id: "round", label: "Στρογγυλός ελεύθερος νιπτήρας", product: "345" },
  { id: "cabinet", label: "Ελεύθερος νιπτήρας με έπιπλο", product: null },
] as const;
export const CABINETS = [
  { id: "floor", label: "Επιδαπέδιο", widths: { "90": "350", "128": "352" } },
  { id: "suspended", label: "Κρεμαστό", widths: { "90": "351", "128": "353" } },
  { id: "central", label: "Κεντρικό επιδαπέδιο", widths: null, product: "354" },
  { id: "symmetrical", label: "Συμμετρικό", widths: null, product: "382" },
] as const;
export const WIDTHS = ["90", "128"] as const;
const ON_TOP = "343";
const SYMMETRICAL = "382";
const FITTING = "355";
const GROUP_CERAMIC = "ceramic";
const GROUP_FITTING = "fitting";
const CABINET_GROUPS: readonly string[] = ["lacquer", "wood"];
const ASK = "Κατόπιν ερωτήματος";

type TypeId = (typeof TYPES)[number]["id"];
type CabinetId = (typeof CABINETS)[number]["id"];
type Width = (typeof WIDTHS)[number];

export interface ItacaSelection {
  readonly t: string;
  readonly c: string | null;
  readonly w: string | null;
  /** The ceramic colour's finish id. */
  readonly cc: string;
  /** The cabinet's finish id (lacquer or wood), or null where the product has no cabinet. */
  readonly cf: string | null;
  /** with or without overflow, for the oval washbasin only. */
  readonly o: string | null;
  /** none, fit (the documented fitting) or ask (the source is silent). */
  readonly a: string;
  readonly af: string | null;
}
export interface ItacaResolved extends ItacaSelection {
  readonly type: TypeId;
  readonly cabinet: CabinetId | null;
  readonly product: ItacaProduct;
  readonly fitting: ItacaProduct;
}

function first<T>(items: readonly T[], what: string): T {
  const [head] = items;
  if (head === undefined) throw new Error(`Itaca data has no ${what}`);
  return head;
}
function productOf(data: ItacaData, id: string): ItacaProduct {
  const product = data.products[id];
  if (product === undefined) throw new Error(`Itaca data has no product ${id}`);
  return product;
}
const isIn = <T extends string>(list: readonly T[], value: string | undefined): value is T => list.some((entry) => entry === value);
const typeOf = (id: TypeId): (typeof TYPES)[number] => first(TYPES.filter((entry) => entry.id === id), `type ${id}`);
const cabinetOf = (id: CabinetId): (typeof CABINETS)[number] => first(CABINETS.filter((entry) => entry.id === id), `cabinet ${id}`);

/** The ids of the finishes a product lists in the given groups, in the data's order. */
function finishIds(data: ItacaData, product: ItacaProduct, groups: readonly string[]): readonly string[] {
  return product.finishes.filter((entry) => groups.includes(data.finishes[entry.id]?.group ?? "")).map((entry) => entry.id);
}

function lookup(type: TypeId, cabinet: CabinetId | null, width: Width | null): string {
  if (type !== "cabinet" || cabinet === null) return typeOf(type).product ?? ON_TOP;
  const entry = cabinetOf(cabinet);
  return entry.widths === null ? entry.product : entry.widths[width ?? "90"];
}

/** A query value when it is one of the ids, else the first id. */
function oneOf(ids: readonly string[], value: string | undefined, what: string): string {
  return value !== undefined && ids.includes(value) ? value : first(ids, what);
}

/** The selection a query stands for: every key that is not a real option of what comes before it is replaced by a default. */
export function resolveItaca(data: ItacaData, query: Query): ItacaResolved {
  const type = isIn(TYPES.map((entry) => entry.id), query.t) ? query.t : "on-top";
  const cabinet: CabinetId | null = type === "cabinet" ? (isIn(CABINETS.map((entry) => entry.id), query.c) ? query.c : "floor") : null;
  const stepped = cabinet === "floor" || cabinet === "suspended";
  const width: Width | null = stepped ? (isIn(WIDTHS, query.w) ? query.w : "90") : null;
  const product = productOf(data, lookup(type, cabinet, width));
  const cc = oneOf(finishIds(data, product, [GROUP_CERAMIC]), query.cc, `ceramic colour of ${product.id}`);
  const cabinetFinishes = finishIds(data, product, CABINET_GROUPS);
  const cf = cabinetFinishes.length === 0 ? null : oneOf(cabinetFinishes, query.cf, `cabinet finish of ${product.id}`);
  const o = product.id === ON_TOP ? (query.o === "with" ? "with" : "without") : null;
  const fitting = productOf(data, FITTING);
  const fitOffered = product.id === ON_TOP;
  const a = query.a === "fit" && fitOffered ? "fit" : query.a === "ask" && !fitOffered ? "ask" : "none";
  const af = a === "fit" ? oneOf(finishIds(data, fitting, [GROUP_FITTING]), query.af, "fitting finish") : null;
  return { t: type, c: cabinet, w: width, cc, cf, o, a, af, type, cabinet, product, fitting };
}

export function selectionOf(resolved: ItacaResolved): ItacaSelection {
  const { t, c, w, cc, cf, o, a, af } = resolved;
  return { t, c, w, cc, cf, o, a, af };
}

/** A selection as a query: the keys it has no value for (a step the product does not have) are left out. */
export function selectionQuery(selection: ItacaSelection): Query {
  const entries = ITACA_KEYS.flatMap((key) => {
    const value = selection[key];
    return value === null ? [] : [[key, value] as const];
  });
  return Object.fromEntries(entries);
}

/** The selection after a choice: the choice is applied to the current selection and what no longer fits is replaced. */
export function chooseItaca(data: ItacaData, query: Query, key: ItacaKey, value: string): ItacaSelection {
  const current = selectionQuery(selectionOf(resolveItaca(data, query)));
  return selectionOf(resolveItaca(data, { ...current, [key]: value }));
}

/** The address of a selection. */
export function itacaHref(selection: ItacaSelection): string {
  return `${ITACA_PATH}?${new URLSearchParams(selectionQuery(selection)).toString()}`;
}

const unavailable = (label: string): { readonly status: "unavailable"; readonly note: string } => ({
  status: "unavailable",
  note: `Δεν διατίθεται με την επιλογή «${label}»`,
});

/** The words of the choice that decides the product, for a reason: «Επικαθήμενος νιπτήρας», «Κρεμαστό 90». */
function choiceLabel(resolved: ItacaResolved): string {
  if (resolved.cabinet === null) return typeOf(resolved.type).label;
  const cabinet = cabinetOf(resolved.cabinet).label;
  return resolved.w === null ? cabinet : `${cabinet} ${resolved.w}`;
}

function finishOption(data: ItacaData, id: string, note?: string): SwatchOption {
  const finish = data.finishes[id];
  if (finish === undefined) throw new Error(`Itaca data has no finish ${id}`);
  const swatch: ImageView = finish.swatch === null ? null : { ...finish.swatch, alt: "" };
  return { value: id, name: finish.name, swatch, note: note ?? finish.code };
}

function ceramicStep(data: ItacaData, resolved: ItacaResolved): StepView {
  const listed = new Set(finishIds(data, resolved.product, [GROUP_CERAMIC]));
  const everyId = Object.values(data.finishes).filter((finish) => finish.group === GROUP_CERAMIC).map((finish) => finish.id);
  const reason = unavailable(choiceLabel(resolved));
  return {
    id: "cc",
    legend: "Χρώμα κεραμικού",
    size: "lg",
    value: resolved.cc,
    options: everyId.map((id) => (listed.has(id) ? finishOption(data, id) : { ...finishOption(data, id), ...reason })),
  };
}

function cabinetFinishStep(data: ItacaData, resolved: ItacaResolved): StepView {
  const note = (id: string): string => `${data.finishes[id]?.code ?? ""} · ${data.groupLabels[data.finishes[id]?.group ?? ""] ?? ""}`;
  return {
    id: "cf",
    legend: "Φινίρισμα επίπλου",
    size: "lg",
    value: resolved.cf,
    options: finishIds(data, resolved.product, CABINET_GROUPS).map((id) => finishOption(data, id, note(id))),
  };
}

export function itacaSteps(data: ItacaData, resolved: ItacaResolved): readonly StepView[] {
  const noCabinet = resolved.cabinet === null;
  const wideCabinet = resolved.cabinet === "floor" || resolved.cabinet === "suspended";
  const typeLabel = typeOf(resolved.type).label;
  const cabinetLabel = resolved.cabinet === null ? "" : cabinetOf(resolved.cabinet).label;
  const fitOffered = resolved.product.id === ON_TOP;
  const steps: StepView[] = [
    { id: "t", legend: "Τύπος", value: resolved.t, options: TYPES.map((entry) => ({ value: entry.id, name: entry.label, swatch: null })) },
    {
      id: "c",
      legend: "Έπιπλο",
      value: resolved.c,
      options: CABINETS.map((entry) => ({ value: entry.id, name: entry.label, swatch: null, ...(noCabinet ? unavailable(typeLabel) : {}) })),
    },
    {
      id: "w",
      legend: "Πλάτος",
      value: resolved.w,
      options: WIDTHS.map((entry) => ({ value: entry, name: entry, swatch: null, ...(wideCabinet ? {} : unavailable(noCabinet ? typeLabel : cabinetLabel)) })),
    },
    ceramicStep(data, resolved),
  ];
  if (resolved.cf !== null) steps.push(cabinetFinishStep(data, resolved));
  if (resolved.o !== null) {
    steps.push({
      id: "o",
      legend: "Υπερχείλιση",
      value: resolved.o,
      options: [
        { value: "without", name: "Χωρίς υπερχείλιση", swatch: null },
        { value: "with", name: "Με υπερχείλιση", swatch: null },
      ],
    });
  }
  steps.push({
    id: "a",
    legend: "Αξεσουάρ",
    value: resolved.a,
    options: [
      { value: "none", name: "Χωρίς αξεσουάρ", swatch: null },
      fitOffered
        ? { value: "fit", name: "Με αξεσουάρ για οβάλ νιπτήρα", swatch: null }
        : { value: "ask", name: "Με αξεσουάρ", swatch: null, status: "unknown" },
    ],
  });
  if (resolved.a === "fit") {
    steps.push({
      id: "af",
      legend: "Φινίρισμα αξεσουάρ",
      size: "lg",
      value: resolved.af,
      options: finishIds(data, resolved.fitting, [GROUP_FITTING]).map((id) => finishOption(data, id)),
    });
  }
  return steps;
}

function codeOf(data: ItacaData, resolved: ItacaResolved): string | null {
  if (resolved.product.id !== ON_TOP) return null;
  return resolved.o === "with" ? data.overflowCodes.with : data.overflowCodes.without;
}

/** What the source does not say, said once: never filled in. */
function silences(data: ItacaData, resolved: ItacaResolved, code: string | null): string {
  const contents = `Τι περιλαμβάνεται και τι πωλείται χωριστά: ${ASK}.`;
  if (code !== null) return contents;
  if (resolved.product.id === SYMMETRICAL) {
    return `Κωδικοί όπως τυπώνονται: ${data.symmetricalCodes.join(", ")}. Η πηγή δεν αντιστοιχίζει κάθε κωδικό σε φινίρισμα ή πλευρά. ${contents}`;
  }
  return `Κωδικός: ${ASK}. ${contents}`;
}

/** The photograph of the choice: the colour's own, else the cabinet finish's, else the product's, with its caption. */
function pictureOf(resolved: ItacaResolved): { readonly image: ItacaImage | null; readonly caption: string } {
  const entries = resolved.product.finishes;
  const own = entries.find((entry) => entry.id === resolved.cc)?.image ?? entries.find((entry) => entry.id === resolved.cf)?.image ?? null;
  if (own !== null) return { image: own, caption: own.alt };
  const image = resolved.product.image;
  const base = image === null ? "" : `${image.alt}. `;
  return { image, caption: `${base}Η πηγή δεν έχει φωτογραφία σε αυτό το φινίρισμα.` };
}

function finishValue(data: ItacaData, id: string | null): string {
  const finish = id === null ? undefined : data.finishes[id];
  return finish === undefined ? "" : `${finish.name} · ${finish.code}`;
}

export function itacaSummary(data: ItacaData, resolved: ItacaResolved): SummaryView {
  const { product } = resolved;
  const picture = pictureOf(resolved);
  const code = codeOf(data, resolved);
  const accessory =
    resolved.a === "fit" ? `Αξεσουάρ για οβάλ νιπτήρα · ${finishValue(data, resolved.af)}` : resolved.a === "ask" ? `Με αξεσουάρ · ${ASK}` : "Χωρίς αξεσουάρ";
  const choices: { label: string; value: string }[] = [
    { label: "Τύπος", value: typeOf(resolved.type).label },
    ...(resolved.cabinet === null ? [] : [{ label: "Έπιπλο", value: cabinetOf(resolved.cabinet).label }]),
    ...(resolved.w === null ? [] : [{ label: "Πλάτος", value: resolved.w }]),
    { label: "Χρώμα κεραμικού", value: finishValue(data, resolved.cc) },
    ...(resolved.cf === null ? [] : [{ label: "Φινίρισμα επίπλου", value: finishValue(data, resolved.cf) }]),
    ...(resolved.o === null ? [] : [{ label: "Υπερχείλιση", value: resolved.o === "with" ? "Με υπερχείλιση" : "Χωρίς υπερχείλιση" }]),
    { label: "Αξεσουάρ", value: accessory },
  ];
  const selection = choices.map((row) => row.value).join(" · ");
  const id = `ceramica-cielo-itaca:${product.id}:${[resolved.cc, resolved.cf, resolved.o, resolved.a, resolved.af].filter(Boolean).join(":")}`;
  return {
    brand: `Ceramica Cielo · ${data.name}`,
    title: product.name,
    kind: `Σχεδιασμός ${data.designer}`,
    code,
    image: picture.image,
    imageMode: "context",
    caption: picture.caption,
    rows: [...choices, { label: "Διαστάσεις", value: product.dimensions }],
    lists: [],
    notes: [silences(data, resolved, code)],
    downloads: product.downloads,
    selection,
    save: {
      id,
      kind: "selection",
      name: `${data.name} · ${product.name}`,
      brand: "Ceramica Cielo",
      ...(picture.image === null ? {} : { image: picture.image.src }),
      sel: selection,
      href: itacaHref(selectionOf(resolved)),
    },
    enquiry: { id, label: `${data.name} · ${product.name} · ${selection}${code === null ? "" : ` · ${code}`}` },
    sourceUrl: product.sourceUrl,
  };
}
