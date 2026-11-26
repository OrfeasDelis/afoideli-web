// Fixture views for the configuration table and the code list (round 17, wave 5), shared by their tests: test values only.
import type { CodeListView, CollectionView, ConfigurationTableView } from "@/lib/content";
import { collection, photo } from "./collection-fixtures";

export const CONFIGURATIONS: ConfigurationTableView = {
  source: "Τεχνικό φύλλο δοκιμής",
  complete: false,
  note: "Σημείωση δοκιμής: οι σελίδες 4 έως 6 δεν έχουν διαβαστεί.",
  columns: [
    { key: "article", label: "Κωδικοί" },
    { key: "labels", label: "Έκδοση" },
    { key: "overflow", label: "Υπερχείλιση" },
  ],
  rows: [
    { cells: { article: "TEST240 prof. 40 + TEST4045", labels: "LONG LABEL TEST · OFF CENTER · Versione sinistra - Left version", overflow: "NO" } },
    { cells: { article: "TEST241 prof. 47", labels: null, overflow: "SI" } },
  ],
};

export const CODES: CodeListView = {
  source: "Φωτογραφίες δοκιμής",
  note: "Σημείωση κωδικών δοκιμής.",
  codes: [
    { code: "code101", images: [photo("code101")], pending: 0, captions: ["code101 + code102"] },
    { code: "code102", images: [], pending: 1, captions: ["code101 + code102"] },
    { code: "code103", images: [], pending: 2, captions: ["code103", "code103 + code101"] },
  ],
  builds: [
    { name: "3 στρώσεις", facts: ["Πάχος πλαισίου 5,4 cm", "Γυαλί δοκιμής 3 mm"] },
    { name: "2 στρώσεις", facts: ["Πάχος πλαισίου 4,2 cm"] },
  ],
};

/** A record of a family with no layout of its own (enclosures, since furniture and mirrors have theirs), no products, one opening photograph: the standard template. */
export const PAGE: CollectionView = collection({
  name: "Σειρά χωρίς προϊόντα",
  category: "enclosures",
  media: { hero: photo("hero"), card: photo("hero") },
  configurations: CONFIGURATIONS,
  codes: CODES,
  downloads: [{ label: "Φύλλο δοκιμής", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
});

