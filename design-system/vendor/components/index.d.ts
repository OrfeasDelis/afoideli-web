/**
 * AFOI DELI Floor + Bath — data contracts and the window.AfoiDeli API (documentation, not type-checked).
 * The bundle is dependency-free JavaScript: templates take catalogue data and return HTML strings;
 * AfoiDeli.init(root) attaches behaviour. These shapes are what a CMS (e.g. WordPress catalogue post types) must provide.
 * Sample data: data/catalogue-demo.json (also AfoiDeli.demo).
 */

/** Greek first; English mirrors it. A plain string is used for both languages (manufacturer names, codes). */
export type Lang = "el" | "en";
export type Localized = string | { el: string; en?: string };

/** A fact the visitor sees only if a source document states it. Every record lists its sources. */
export interface Source { label: string; file: string }

export interface Brand { id: string; name: string; legal?: string }

export interface Category {
  id: string;
  el: string;
  en: string;
  subs: { id: string; el: string; en: string }[];
}

export interface Image {
  src: string;
  alt: Localized;
  /** What the photograph shows, by role: [role, product, size], e.g. ["wall", "Pierre Vive Morvan Noble", "120×280"]. */
  shown?: [string, string, string][];
}

export interface Colour { id: string; name: string; swatch: string | null }

export interface Surface { id: string; name: string; desc?: Localized; thickness?: number[]; image?: string }

/** One documented size row: only combinations printed in the supplier's code tables. */
export interface FormatRow {
  format: string;          // "120×280" (cm)
  thickness: number;       // mm
  codes: Record<string, string>; // colour id -> code, e.g. { loire: "PV001" }
  grip?: boolean;          // anti-slip "Grip" variant
  label?: string;          // e.g. "2.0" (20 mm outdoor)
  note?: string;
}

export interface Download {
  label: Localized;
  type: "PDF" | "DWG" | "DXF" | "3DS" | "ZIP" | string;
  size: string;            // "9,4 MB" or "—"
  lang: string;            // "IT · EN"
  source: string;          // manufacturer
  status: "available" | "request";
  url: string;             // empty when sent on request
}

export interface Collection {
  id: string;
  kind: "collection";
  name: string;            // exactly as the manufacturer writes it
  brand: string;           // Brand.id
  category: string;        // Category.id
  sub?: string | null;     // sub-category id
  summary: Localized;      // one specific line for the card
  intro?: Localized;       // two sentences at most for the page
  facts: { el: string[]; en: string[] }; // two to four distinguishing facts
  colours: Colour[];
  surfaces?: Surface[];
  formats?: Record<string, FormatRow[]>; // surface id -> rows
  material?: Record<string, Record<string, { src: string; swatch: string }>>; // colour -> surface -> images
  decors?: Model[];
  applications?: ("floor" | "wall" | "outdoor" | "pool" | "worktop")[];
  thickness?: number[];
  formatGroups?: ("slab" | "tile" | "small" | "brick")[];
  media: Record<string, Image>; // "card" (4:5) is required for listings
  technical?: TechTable;
  downloads?: Download[];
  /** Source contradictions or open questions: shown only in review builds. */
  flags?: string[];
  sources: Source[];
}

export interface Option {
  id: string;
  name: Localized;
  swatch: string | null;   // the manufacturer's material image, never a painted colour
  status: "documented" | "unavailable" | "unknown";
  note?: Localized;
}

export interface ScopeItem { el: string; en?: string }
export interface SetScope { included: ScopeItem[]; separate: ScopeItem[]; shown: ScopeItem[] }

export interface Model {
  id: string;
  kind: "model";
  name: string;
  programme?: string | null;
  brand: string;
  category?: string;
  type: Localized;         // function and installation line
  summary?: Localized;
  features?: Localized[];
  keyFacts?: { label: Localized; value: Localized }[];
  finishes?: Option[];
  gallery?: Image[];
  image?: string;          // listing image when there is no gallery
  media?: "context" | "isolated";
  format?: string; thickness?: number; codes?: string;
  scope?: SetScope;
  downloads?: Download[];
  /** Facts the sources don't give: kept for the content register, never rendered. */
  unknown?: string[];
  sources?: Source[];
}

export interface Programme {
  id: string;
  kind: "programme";
  name: string;
  brand: string;
  category: "kitchens" | string;
  summary: Localized;
  composition: { id: string; label: Localized; width: number; fit: Localized | null }[]; // widths in mm, as dimensioned by the manufacturer
  dims: { height: number; depth: number; moduleNominal?: string };
  facts: { label: Localized; value: Localized }[];
  integrates: { el: string[]; en: string[] };
  shown: [string, string, string][];
  media: { hero: Image; detail?: Image; drawing?: Image };
  sources: Source[];
}

export interface Showroom {
  id: string;
  name: Localized;
  address: { el: string[]; en: string[] };
  phones: string[];
  email: string;
  hours: { el: string; en: string; t: string; tEn?: string }[];
  maps: string;
}

/** An entry in the enquiry shortlist: identity plus the exact selection. Never a quantity or price. */
export interface SavedItem {
  id: string;
  kind: "collection" | "selection" | "model" | "programme";
  name: string;
  brand: string;
  image?: string;
  sel?: string;            // "Loire · Noble · 120×280 cm · 6 mm"
}

/** Multi-column performance data. A row with span: true merges one value across all columns. */
export interface TechTable {
  columns: string[];       // e.g. ["6 mm", "9 mm", "9 mm Grip", "20 mm"]
  rows: { label: Localized; norm: string; values: string[]; span?: boolean }[];
  source?: string;         // "Κατάλογος Pierre Vive, σ.134–135"
}

export interface Facet { id: string; label: string; options: { id: string; label: string }[] }

export interface AfoiDeliApi {
  version: string;
  /** Templates: data in, HTML string out. */
  tpl: {
    collectionCard(c: Collection, opts?: { lang?: Lang; href?: string; facets?: Record<string, string[]>; state?: string; eager?: boolean; pos?: string; noImage?: boolean; nameOverride?: string; maxSwatches?: number; swatches?: boolean }): string;
    modelCard(m: Model, opts?: { lang?: Lang; facts?: string[]; state?: string }): string;
    swatchGroup(list: Option[] | Colour[], opts?: { lang?: Lang; legend?: string; checked?: string; max?: number }): string;
    tabs(items: { id: string; label: string }[], current: string, opts?: { label?: string }): string;
    filterBar(cfg: { lang?: Lang; facets: Facet[]; inlineSheet?: boolean }): string;
    explorer(c: Collection, opts?: { lang?: Lang; colour?: string; surface?: string }): string;
    formatMatrix(c: Collection, opts?: { lang?: Lang }): string;
    specs(rows: { label: Localized; value: Localized }[], opts?: { lang?: Lang; compact?: boolean }): string;
    techTable(tech: TechTable, opts?: { lang?: Lang }): string;
    gallery(images: Image[], opts?: { lang?: Lang }): string;
    infoPanel(m: Model, opts?: { lang?: Lang }): string;
    scope(scope: SetScope, opts?: { lang?: Lang }): string;
    downloads(list: Download[], opts?: { lang?: Lang }): string;
    editorial(o: { lang?: Lang; image: Image; eyebrow: Localized; title: Localized; body: Localized; shown?: [string, string, string][]; link?: Localized; reverse?: boolean; ratio?: string; pos?: string }): string;
    composition(k: Programme, opts?: { lang?: Lang }): string;
    enquiryForm(opts?: { lang?: Lang; type?: "info" | "samples" | "project" | "showroom"; context?: string[]; showroom?: string; title?: string; message?: string }): string;
    showroomCard(r: Showroom, opts?: { lang?: Lang }): string;
    header(opts?: { lang?: Lang; active?: string; drawerId?: string; searchId?: string; listId?: string }): string;
    mobileNav(opts?: { lang?: Lang; id?: string; open?: boolean; inline?: boolean }): string;
    footer(opts?: { lang?: Lang }): string;
    shortlistDrawer(opts?: { lang?: Lang; id?: string; open?: boolean; inline?: boolean }): string;
    [name: string]: (...args: any[]) => string;
  };
  /** Reference page compositions used by the proof layouts (WordPress: archive and single templates). */
  pages: {
    category(o?: { lang?: Lang; inline?: boolean }): string;
    collection(o?: { lang?: Lang; inline?: boolean }): string;
    model(o?: { lang?: Lang; inline?: boolean }): string;
    kitchen(o?: { lang?: Lang; inline?: boolean }): string;
  };
  /** Attach behaviour (filters, radio groups, explorer, gallery, search, shortlist, enquiry validation) inside root. */
  init(root?: ParentNode): ParentNode;
  /** Render html into el, then init it. */
  mount(el: Element, html: string): ParentNode;
  /** The enquiry shortlist (kept in memory here; production keeps it in localStorage behind try/catch). */
  store: { items: SavedItem[]; add(item: SavedItem): void; remove(id: string): void; has(id: string): boolean; toggle(item: SavedItem): boolean };
  /** document receives "ad:shortlist" CustomEvents ({type: "add" | "remove", item, items}) whenever the shortlist changes. */
  icon(name: string, cls?: string): string;
  i18n: Record<Lang, Record<string, any>>;
  config: { preventScroll: boolean };
  /** Review dataset; strip in production. */
  demo: unknown;
}

declare global { interface Window { AfoiDeli: AfoiDeliApi } }
