// The view models: what templates receive from @/lib/content. Every Localized is a string in the page's language,
// numbers are formatted for it, references are resolved one level deep to cards and every address is a final href: a
// template never sees a stored record, another record's id, a file path or a language branch. Field names follow the
// original design package's types (design-system/vendor/components/index.d.ts) where it has one (Collection, Model as
// the product, Option, FormatRow, TechTable, Download in its {size, lang, url} shape, SetScope, Showroom). A record's
// sources are in no view: the content check reads them (a published record names one) and no template renders them, so
// a source document's file name never reaches a page.
//
// Conventions:
//   - An image is an ImageView, or null when its record declares it without a file (the template shows the dot-grid
//     placeholder and its label). An optional image the record does not declare is undefined: the section is absent.
//   - In the review stage a null inside a declared row (format rows, technical rows, key facts) reads "[PLACEHOLDER]";
//     the production gates keep such nulls out of published records.
//   - Optional copy the record leaves out is undefined; optional lists are empty.
import type {
  Application,
  DownloadStatus,
  DownloadType,
  EnquiryType,
  FormatGroup,
  ImageMode,
  OptionStatus,
  PageKey,
  ProductUse,
  RoutedType,
} from "./constants.ts";
import type { Alternates } from "./routes.ts";

export type { Alternates } from "./routes.ts";

export interface List<T> {
  readonly items: readonly T[];
  readonly total: number;
}

/** Filters and order for the listings; `brand` and `collection` are record ids. */
export interface ListQuery {
  readonly brand?: string;
  readonly collection?: string;
  readonly category?: string;
  readonly sort?: "recommended" | "az";
  /** Products only: each card with the finishes its record documents, as its collection's page lists them. */
  readonly finishes?: boolean;
}

// ---------------------------------------------------------------- parts

export interface SeoView {
  /** The page's own title; the site's titleTemplate is applied by the metadata step. */
  readonly title: string;
  readonly description: string;
}

/** A resolved link: an internal href built by routes.ts, or an external address. */
export interface LinkView {
  readonly label: string;
  readonly href: string;
  readonly external: boolean;
}

export interface NavItemView extends LinkView {
  readonly id: string;
}

/** Another record, one level deep: enough to name it and link to it. */
export interface RefView {
  readonly slug: string;
  readonly name: string;
  readonly href: string;
}

/** A «Στη φωτογραφία» row: `role` is the dictionary key (ds.roles), `size` as printed or null when none applies. */
export interface ShownView {
  readonly role: string;
  readonly product: string;
  readonly size: string | null;
  readonly href?: string;
}

export interface ImageView {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly caption?: string;
  /** CSS object-position for cover crops. */
  readonly position?: string;
  readonly shown?: readonly ShownView[];
}

/**
 * A colour or a finish (the original design package's Option). `swatch` is the manufacturer's material image, never a
 * colour.
 */
export interface OptionView {
  readonly id: string;
  readonly name: string;
  readonly swatch: string | null;
  readonly status: OptionStatus;
  readonly note?: string;
  /** What the option belongs to (a door type, the part of a composition it finishes); left out when the list has one kind. */
  readonly group?: string;
  /** A product finish's photograph, as its position in the product's `gallery`; left out when the finish shows none. */
  readonly image?: number;
  /** The colour chart that prints the option, by its id in the collection's `charts`; left out when none does. */
  readonly chart?: string;
}

export interface SurfaceView {
  readonly id: string;
  readonly name: string;
  readonly desc?: string;
  /** Each thickness with its unit, e.g. "6 mm" (non-breaking space). */
  readonly thickness: readonly string[];
}

export interface MaterialView {
  readonly src: string | null;
  readonly swatch: string | null;
}

/**
 * A row of the formats (the original design package's FormatRow): `format` as the supplier prints it (no unit), in the
 * page's language where the record gives its printed English words in Greek, `thickness` with its unit, codes by option
 * id.
 */
export interface FormatRowView {
  readonly format: string;
  readonly thickness: string;
  readonly codes: Readonly<Record<string, string>>;
  readonly grip?: boolean;
  readonly label?: string;
  readonly note?: string;
}

export interface FormatLegendView {
  readonly badge: string;
  readonly meaning: string;
}

/** A key fact: a label and its value. */
export interface SpecRowView {
  readonly label: string;
  readonly value: string;
}

export interface TechRowView {
  readonly label: string;
  readonly norm: string;
  readonly values: readonly string[];
  readonly span?: boolean;
}

export interface TechTableView {
  readonly columns: readonly string[];
  readonly rows: readonly TechRowView[];
  readonly source: string;
}

/**
 * A download as the downloads list shows it: `size` "9,4 MB" or "—", `lang` "IT · EN" or "—", `url` empty when sent on
 * request.
 */
export interface DownloadView {
  readonly label: string;
  readonly type: DownloadType;
  readonly size: string;
  readonly lang: string;
  readonly source: string;
  readonly status: DownloadStatus;
  readonly url: string;
}

export interface SetScopeView {
  readonly included: readonly string[];
  readonly separate: readonly string[];
  readonly shown: readonly string[];
}

export interface EditorialView {
  readonly eyebrow?: string;
  readonly title: string;
  readonly body: string;
  readonly image: ImageView | null;
  readonly link?: LinkView;
}

/** A record page's own form: the request types it offers and its anchor, "#enquiry". */
export interface EnquiryView {
  readonly types: readonly EnquiryType[];
  readonly href: string;
}

/** What every routed page view carries: its own href, its addresses in both languages and its metadata. */
export interface PageCommon {
  readonly href: string;
  readonly alternates: Alternates;
  readonly seo: SeoView;
}

// ---------------------------------------------------------------- cards

export interface BrandCard {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly summary: string;
  readonly href: string;
  readonly image: ImageView | null;
}

/**
 * What a brand record says of its maker's mark: whether the mark can stand in paper on an ink ground, true where the
 * record says nothing. Its slug is the one the brand's logo file and page go by.
 */
export interface BrandMark {
  readonly slug: string;
  readonly onInk: boolean;
}

export interface CollectionCard {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: RefView;
  readonly summary: string;
  readonly facts: readonly string[];
  readonly colours: readonly OptionView[];
  readonly applications: readonly Application[];
  readonly image: ImageView | null;
  readonly href: string;
}

/** A product's finish as its card shows it: its name, and the manufacturer's material image or null. */
export interface CardFinishView {
  readonly name: string;
  readonly swatch: string | null;
}

/**
 * What a ModelCard shows. `imageMode` is the original design package's Model.media: isolated images are contained,
 * never cropped.
 */
export interface ProductCard {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: RefView;
  readonly collection: RefView | null;
  readonly type: string;
  /** The product's one-sentence summary, as the record gives it (a composition's door line is read from it). */
  readonly summary: string;
  /**
   * The facts that tell the product apart, as a source states them: its record's card facts (a wall panel's finish
   * thickness and mill spacing); left out where the record gives none.
   */
  readonly facts?: readonly string[];
  /** The uses the product's record lists, in its order; left out when it lists none. */
  readonly uses?: readonly ProductUse[];
  /**
   * On the cards of its collection's page (the fittings layout's cells) and of lists that ask for them
   * (ListQuery.finishes): the finishes the product's own record documents, in its order; left out when it documents
   * none, and on every other card.
   */
  readonly finishes?: readonly CardFinishView[];
  readonly image: ImageView | null;
  readonly imageMode: ImageMode;
  readonly href: string;
}

// ---------------------------------------------------------------- record pages

export interface BrandView extends PageCommon {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly legal?: string;
  readonly website?: string;
  readonly summary: string;
  readonly body: readonly string[];
  readonly editorial?: EditorialView;
  readonly media: { readonly card?: ImageView | null; readonly hero?: ImageView | null };
  readonly back: LinkView;
  readonly collections: List<CollectionCard>;
  readonly products: List<ProductCard>;
  readonly enquiry: EnquiryView;
}

/**
 * Configurations as a sheet prints them (Antonio Lupi's Street, for one): the columns in the page's language, each
 * row's cells by column key, as printed (null where the row prints none). `complete` false: rows are still unread, and
 * `note` says which.
 */
export interface ConfigurationTableView {
  readonly source: string;
  readonly complete: boolean;
  readonly note: string | null;
  readonly columns: readonly { readonly key: string; readonly label: string }[];
  readonly rows: readonly { readonly cells: Readonly<Record<string, string | null>> }[];
}

/**
 * Model codes printed in photograph captions (Antonio Lupi's Collage, for one): each code as printed, the photographs
 * on file that show it, how many are not on file yet, and the printed captions of all of them; the builds of the sheet.
 */
export interface CodeListView {
  readonly source: string;
  readonly note: string | null;
  readonly codes: readonly { readonly code: string; readonly images: readonly ImageView[]; readonly pending: number; readonly captions: readonly string[] }[];
  readonly builds: readonly { readonly name: string; readonly facts: readonly string[] }[];
}

/**
 * A colour chart the maker prints as a picture (Zebis's Smile, for one): the picture, captioned with the chart's
 * printed heading, and the codes it prints, as the collection's options name them, in their order.
 */
export interface ChartView {
  readonly id: string;
  readonly image: ImageView;
  readonly codes: readonly string[];
}

export interface CollectionView extends PageCommon {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: RefView;
  readonly back: LinkView;
  /** The taxonomy category the record names (tiles, taps, kitchens…), or null; the page's family is read from it. */
  readonly category: string | null;
  /** The sub-category the record names, or null. */
  readonly sub: string | null;
  readonly summary: string;
  readonly intro: string;
  readonly facts: readonly string[];
  readonly keyFacts: readonly SpecRowView[];
  readonly colours: readonly OptionView[];
  readonly surfaces: readonly SurfaceView[];
  /** Keyed by surface id, or "_" when the collection has no surfaces. */
  readonly formats: Readonly<Record<string, readonly FormatRowView[]>>;
  readonly formatLegend: readonly FormatLegendView[];
  /** Colour id, then surface id (or "_"). */
  readonly material: Readonly<Record<string, Readonly<Record<string, MaterialView>>>>;
  readonly applications: readonly Application[];
  readonly thickness: readonly string[];
  readonly formatGroups: readonly FormatGroup[];
  readonly media: {
    readonly card: ImageView | null;
    readonly hero: ImageView | null;
    readonly portraits?: readonly [ImageView | null, ImageView | null];
    readonly wide?: ImageView | null;
  };
  readonly editorial?: EditorialView;
  readonly technical?: TechTableView;
  readonly configurations?: ConfigurationTableView;
  readonly codes?: CodeListView;
  /** The colour charts the maker prints as pictures; left out when the record holds none. */
  readonly charts?: readonly ChartView[];
  readonly downloads: readonly DownloadView[];
  readonly enquiry: EnquiryView;
  readonly products: List<ProductCard>;
}

export interface ProductView extends PageCommon {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: RefView;
  readonly collection: RefView | null;
  /** To the collection, or to the brand when the product has none. */
  readonly back: LinkView;
  /** The taxonomy category the record names, or null: the sheet's trail leads through its page. */
  readonly category?: string | null;
  readonly type: string;
  readonly summary: string;
  readonly features: readonly string[];
  readonly formats: readonly FormatRowView[];
  readonly formatLegend: readonly FormatLegendView[];
  /** The product's own finishes, never an article sold separately that it takes. */
  readonly finishes: readonly OptionView[];
  /**
   * The articles sold separately that the product takes (a handle, a rosette: ProductOption.separate), in the record's
   * order, each with its group, the list the sheet draws it in; never among `finishes`, so that nothing that counts,
   * lists, filters or searches a product's finishes reads them. Left out when the product takes none.
   */
  readonly separateOptions?: readonly OptionView[];
  /** The name of each part of a combined finish, in the page's language; left out when the record names none. */
  readonly finishParts?: readonly string[];
  readonly keyFacts: readonly SpecRowView[];
  readonly technical?: TechTableView;
  readonly scope?: SetScopeView;
  readonly downloads: readonly DownloadView[];
  readonly enquiry: EnquiryView;
  readonly gallery: readonly (ImageView | null)[];
  readonly media: {
    readonly card: ImageView | null;
    readonly pair?: readonly [ImageView | null, ImageView | null];
    readonly wide?: ImageView | null;
  };
  readonly detail?: { readonly statement: string; readonly body: string; readonly image: ImageView | null };
  readonly statement?: string;
  readonly imageMode: ImageMode;
  readonly related: readonly ProductCard[];
}

export interface HoursView {
  readonly days: string;
  readonly daysShort?: string;
  readonly time: string;
}

/**
 * A showroom, resolved (the original design package's Showroom): `address` is the lines of the page's language;
 * `bookHref` presets Contact.
 */
export interface ShowroomView extends PageCommon {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly address: readonly string[];
  readonly phones: readonly string[];
  readonly email: string;
  readonly hours: readonly HoursView[];
  readonly maps: string;
  readonly intro?: string;
  readonly description: readonly string[];
  readonly media: {
    readonly card?: ImageView | null;
    readonly hero?: ImageView | null;
    readonly portraits?: readonly [ImageView | null, ImageView | null];
    readonly wide?: ImageView | null;
  };
  readonly back: LinkView;
  readonly enquiry: EnquiryView;
  readonly bookHref: string;
}

/** A Moodboard story. `anchor` is the id its block takes on the Moodboard page, where links to the story lead. */
export interface StoryView {
  readonly id: string;
  readonly anchor: string;
  readonly eyebrow?: string;
  readonly title: string;
  readonly body: string;
  readonly image: ImageView | null;
  readonly wide?: ImageView | null;
  /** The «Στη φωτογραφία» list when the image has no shown rows. */
  readonly related: readonly RefView[];
  readonly credits: readonly { readonly role: string; readonly name: string }[];
}

// ---------------------------------------------------------------- site and pages

export interface SiteView {
  readonly company: {
    readonly name: string;
    readonly since: number | null;
    readonly email: string;
    readonly web: string;
    readonly vat: string | null;
    readonly gemi: string | null;
  };
  readonly navigation: {
    readonly header: readonly NavItemView[];
    readonly footer: readonly { readonly title: string; readonly items: readonly NavItemView[] }[];
  };
  readonly footer: { readonly line: string; readonly social: readonly { readonly label: string; readonly url: string }[] };
  readonly assist: { readonly title: string; readonly body: string };
  /** The enquiry forms' consent sentence, with its {privacy} marker where the Privacy page's link goes. */
  readonly enquiry: { readonly consent: string };
  readonly seo: { readonly titleTemplate: string; readonly description: string; readonly image: ImageView | null };
}

export interface PageViewBase<K extends PageKey> extends PageCommon {
  readonly key: K;
  /** On Home, the page's statement. */
  readonly title: string;
  readonly intro?: string;
}

export interface TileView {
  readonly label: string;
  readonly caption: string;
  readonly image: ImageView | null;
  readonly href: string;
}

/** Home's wide feature: lead and facts are read from the subject record, so nothing is written twice. */
export interface FeatureView {
  readonly title: string;
  readonly image: ImageView | null;
  readonly caption: string;
  readonly subject: { readonly name: string; readonly href: string; readonly lead: string; readonly facts: readonly SpecRowView[] };
}

export interface HomePageView extends PageViewBase<"home"> {
  readonly opener: { readonly image: ImageView | null; readonly caption: string; readonly link?: LinkView };
  readonly lead?: string;
  readonly actions: { readonly primary: LinkView; readonly secondary: LinkView };
  readonly tiles: { readonly title: string; readonly link?: LinkView; readonly items: readonly TileView[] };
  /** The chosen collections as cards; `total` counts every collection served, for the header's count. */
  readonly collections: { readonly title: string; readonly items: readonly CollectionCard[]; readonly total: number };
  readonly feature: FeatureView;
  readonly showrooms: { readonly title: string };
}

export interface AboutPageView extends PageViewBase<"about"> {
  readonly opener?: ImageView | null;
  readonly blocks: readonly EditorialView[];
  readonly facts: readonly SpecRowView[];
}

export interface ContactPageView extends PageViewBase<"contact"> {
  readonly enquiry: { readonly defaultType: EnquiryType };
}

/** The privacy notice, by section; the page shows only once it has one. */
export interface PrivacyPageView extends PageViewBase<"privacy"> {
  readonly sections: readonly { readonly title: string; readonly paragraphs: readonly string[] }[];
}

export interface PageViews {
  readonly home: HomePageView;
  readonly brands: PageViewBase<"brands">;
  readonly collections: PageViewBase<"collections">;
  readonly products: PageViewBase<"products">;
  readonly moodboard: PageViewBase<"moodboard">;
  readonly showrooms: PageViewBase<"showrooms">;
  readonly about: AboutPageView;
  readonly contact: ContactPageView;
  readonly privacy: PrivacyPageView;
}

export type PageView<K extends PageKey> = PageViews[K];

// ---------------------------------------------------------------- search and routes

/** One search result: name, meta line, address and thumbnail; `extra` is more text to match. */
export interface SearchEntry {
  readonly kind: "brand" | "collection" | "product";
  readonly name: string;
  readonly meta: string;
  readonly href: string;
  readonly image: string | null;
  readonly extra: string;
}

/** A route of the site for the sitemap: a page by key, or a record page by slug, with its addresses. */
export interface RouteEntry {
  readonly type: "page" | RoutedType;
  readonly key: string;
  readonly alternates: Alternates;
}
