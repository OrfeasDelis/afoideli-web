// The parts of a scraped record (scraping/schemas/FIELDS.md) that the importer reads, and the Greek wording a supplier
// folder brings. Every other field of a scraped record is ignored.

export interface L {
  readonly el: string;
  readonly en: string;
}

export type SpecLabels = Readonly<Record<string, L>>;

export interface ScrapedSource {
  readonly label: string;
  readonly url: string | null;
  readonly file: string | null;
  readonly page: string | null;
  readonly retrieved: string;
}

export interface ScrapedFinish {
  readonly id: string;
  readonly name: string;
  readonly code: string | null;
  readonly optionCode: string | null;
  readonly baseMaterial: string | null;
  readonly swatchFile: string | null;
  readonly imageFile: string | null;
  readonly status: "documented" | "unavailable" | "unknown";
}

export interface ScrapedImage {
  readonly file: string;
  readonly role: string;
  readonly caption: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly rights: string;
}

export interface ScrapedDownload {
  readonly kind: string;
  readonly label: string;
  readonly type: "PDF" | "DWG" | "DXF" | "3DS" | "ZIP";
  readonly url: string | null;
  readonly file: string | null;
  readonly sizeBytes: number | null;
  readonly languages: readonly string[];
}

export interface ScrapedTechnical {
  readonly columns: readonly string[];
  readonly source: string;
  readonly rows: readonly { readonly label: string; readonly norm: string | null; readonly values: readonly string[] }[];
}

interface ScrapedRecord {
  readonly id: string;
  readonly slug: string;
  readonly status: string;
  readonly sources: readonly ScrapedSource[];
  readonly unknown: readonly string[];
  readonly flags: readonly string[];
}

export interface ScrapedBrand extends ScrapedRecord {
  readonly name: string;
  readonly legal: string;
  readonly website: string;
}

export interface ScrapedCollection extends ScrapedRecord {
  readonly category: string;
  readonly sub: string | null;
  readonly brand: string;
  readonly name: string;
  readonly designer: string | null;
  readonly colours: readonly ScrapedFinish[];
  readonly downloads: readonly ScrapedDownload[];
}

export interface ScrapedProduct extends ScrapedRecord {
  readonly category: string;
  readonly brand: string;
  readonly collection: string | null;
  readonly name: string;
  readonly code: string;
  readonly designer: string | null;
  readonly type: { readonly en: string; readonly el: string | null };
  readonly summary: unknown;
  readonly printedDescription: string | null;
  readonly specs: Readonly<Record<string, string | null>>;
  readonly features: readonly string[];
  readonly components: readonly { readonly code: string; readonly role: string; readonly note: string | null }[];
  readonly finishes: readonly ScrapedFinish[];
  readonly technical: ScrapedTechnical | null;
  readonly images: readonly ScrapedImage[];
  readonly downloads: readonly ScrapedDownload[];
  readonly retrieved: string;
}

// ---------------------------------------------------------------- the wording a supplier folder brings

/** English in, Greek out: exact strings first, then patterns. A string neither covers stops the import. */
export interface Table {
  readonly exact: Readonly<Record<string, string>>;
  readonly patterns?: readonly (readonly [RegExp, (match: RegExpExecArray) => string])[];
}

export interface Picture {
  /** The photograph's file inside the supplier folder. */
  readonly file: string;
  readonly width: number;
  readonly height: number;
  /** sharp's cover position, the part of the photograph that is kept. */
  readonly position: string;
  readonly alt: L;
}

export interface SupplierCopy {
  readonly brandSummary: L;
  readonly collection: {
    readonly summary: L;
    readonly intro: L;
    /** The collection's printed facts, in both languages; the finish counts come from the records. */
    readonly facts: (colours: readonly ScrapedFinish[]) => readonly L[];
    readonly card: Picture;
    readonly hero: Picture;
  };
  /** A printed base material, in both languages. */
  readonly baseMaterials: Readonly<Record<string, L>>;
  readonly types: Table;
  readonly descriptions: Table;
  /** Spec keys whose printed value is a measurement and stays as printed. */
  readonly measuredSpecs: readonly string[];
  readonly specValues: Readonly<Record<string, Table>>;
  readonly features: Table;
  readonly downloadLabels: Table;
  readonly technicalSources: Table;
  readonly technicalLabels: Table;
  readonly componentRoles: Table;
}

export interface MapContext {
  readonly copy: SupplierCopy;
  /** The supplier folder from the repo root, such as scraping/FANTINI/NOSTROMO: a source's file is written under it. */
  readonly folder: string;
  readonly brandLegal: string;
  readonly specLabels: SpecLabels;
}
