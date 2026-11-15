// Synthetic data for the Floor + Bath shell's tests (round 13, task 1): a small search index and a small menu, in Greek as the site
// lists them. No file is read; the real lists are built by components/prototype/Shell.tsx from the site's content.
import type { SearchEntry } from "@/components/ds/Search/search-index";
import type { MenuData } from "@/components/floor-bath/types";

export const INDEX: readonly SearchEntry[] = [
  { kind: "brand", name: "Kronos", meta: "", href: "/brands/kronos", image: null, extra: "" },
  { kind: "collection", name: "Pierre Vive", meta: "Florim · Πλακάκια", href: "/collections/pierre-vive", image: null, extra: "πέτρα" },
  { kind: "product", name: "Flow", meta: "Νιπτήρας", href: "/products/flow", image: null, extra: "" },
];

export const MENU: MenuData = {
  allProducts: { href: "/#categories", label: "Όλα τα προϊόντα" },
  columns: [
    [{ id: "tiles", title: { href: "/categories/tiles", label: "Πλακάκια" }, links: [{ href: "/categories/tiles/terrazzo", label: "Terrazzo" }] }],
    [{ id: "taps", title: { href: "/categories/taps", label: "Μπαταρίες" }, links: [] }],
  ],
  library: {
    title: "Βιβλιοθήκη",
    links: [
      { href: "/collections", label: "Συλλογές" },
      { href: "/brands", label: "Brands" },
    ],
  },
  spaces: { title: "Χώροι", links: [{ href: "/spaces/bathroom", label: "Μπάνιο" }] },
  showrooms: { title: "Showrooms", links: [{ href: "/showrooms/peristeri", label: "Περιστέρι ↗" }] },
  enquiry: { href: "/contact#enquiry", label: "Στείλτε αίτημα ↗" },
};
