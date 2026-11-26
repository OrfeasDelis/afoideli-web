// Synthetic data for the shell's tests (components/shell): a small search index and a small menu, in Greek as the site
// lists them. No file is read; the real lists are built by the page frame (components/pages/PageFrame.tsx) from the content.
import { vi } from "vitest";
import type { SearchEntry } from "@/components/ui/Search/search-index";
import type { MenuData } from "@/components/site/types";
import { searchDocument, type SearchEntry as DocumentEntry } from "@/lib/search/document";

export const INDEX: readonly SearchEntry[] = [
  { kind: "brand", name: "Kronos", meta: "", href: "/brands/kronos", image: null, extra: "" },
  { kind: "collection", name: "Pierre Vive", meta: "Florim · Πλακάκια", href: "/collections/pierre-vive", image: null, extra: "πέτρα" },
  { kind: "product", name: "Flow", meta: "Νιπτήρας", href: "/products/flow", image: null, extra: "" },
];

/**
 * The search fields load their list from an address when first used, so that no page carries it. Each test file gets an
 * address of its own (the browser-side loader keeps what it loaded for the visit, which here is the test file), and the
 * page's fetch answers it with INDEX's document; `stubSearchDocument` returns the stub, to count the requests. Undo with
 * vi.unstubAllGlobals.
 */
export function stubSearchDocument(href: string, entries: readonly DocumentEntry[] = INDEX): ReturnType<typeof vi.fn> {
  const body = JSON.stringify(searchDocument(entries, []));
  const fetch = vi.fn(async (url: string) =>
    url === href ? new Response(body, { status: 200, headers: { "Content-Type": "application/json" } }) : new Response("Not Found", { status: 404 }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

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
