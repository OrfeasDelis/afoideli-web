// tpl.downloads's arguments as Downloads's props: each document in the package's shape
// (design-system/vendor/components/index.d.ts Download), its title in the page's language as L() reads it. The site's
// data layer gives its stored downloads this same shape, with the size and the languages formatted and the file's final
// address.
import * as z from "zod";
import type { DownloadsProps } from "@/components/ui/Downloads";
import { localize } from "../data";
import { LangOption, Localized } from "../schemas";

const DownloadsArgs = z.tuple([
  z.array(
    z.strictObject({
      label: Localized,
      type: z.enum(["PDF", "DWG", "DXF", "3DS", "ZIP"]),
      size: z.string(),
      lang: z.string(),
      source: z.string(),
      status: z.enum(["available", "request"]),
      url: z.string(),
    }),
  ),
  LangOption,
]);

/**
 * Downloads's props for one call of tpl.downloads(list, { lang }), each file at the address `address(url)` gives: the
 * template's own, the demo's /_blob/<id>, unless a caller gives the address the file is served at (assets.ts, demoFile).
 */
export function downloadsProps(args: readonly unknown[], address: (url: string) => string = (url) => url): DownloadsProps {
  const [list, { lang }] = DownloadsArgs.parse(args);
  return { items: list.map((download) => ({ ...download, label: localize(download.label, lang), url: address(download.url) })) };
}
