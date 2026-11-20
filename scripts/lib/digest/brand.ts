// A brand's record from its brand.json (scraping/README.md, "brand.json"): its name, legal name, website and summary as the
// file gives them, each source with the file it names in the brand folder and the date it was read. Pure; the shell writes
// it when a collection's digest finds no record, or on its own when the brand file is rewritten (--brand).
import type { z } from "zod";
import type { BrandSchema } from "../../../lib/content/schemas/records.ts";
import { listed } from "./context.ts";
import { refuse, type BrandSidecar } from "./schemas.ts";

export type SiteBrand = z.output<typeof BrandSchema>;

/** The record; `retrieved` dates a source the brand file leaves undated (the collection's retrieval), null for none. */
export function brandRecordOf(brand: BrandSidecar, brandFolder: string, retrieved: string | null): SiteBrand {
  const file = `${brandFolder}/brand.json`;
  return {
    id: brand.slug,
    slug: brand.slug,
    status: brand.status,
    sources: brand.sources.map((source, index) => {
      const mapped = source.document === undefined ? null : brand.documents[source.document];
      if (mapped === undefined) refuse(file, `sources[${index}].document`, `"${source.document}" is not one of the brand's documents (${listed(Object.keys(brand.documents))})`);
      const date = source.retrieved ?? retrieved ?? refuse(file, `sources[${index}].retrieved`, "give the date the source was read (YYYY-MM-DD)");
      return {
        label: source.label,
        file: mapped === null ? null : `${brandFolder}/${mapped}`,
        ...(source.url === undefined ? {} : { url: source.url }),
        ...(source.page === undefined ? {} : { page: source.page }),
        retrieved: date,
      };
    }),
    ...(brand.unknown.length === 0 ? {} : { unknown: [...brand.unknown] }),
    name: brand.name,
    ...(brand.legal === undefined ? {} : { legal: brand.legal }),
    ...(brand.website === undefined ? {} : { website: brand.website }),
    summary: brand.summary,
  };
}
