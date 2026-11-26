// A showroom page's structured data, given, by the owner's decision, only once the showroom's facts are confirmed: for
// a published showroom record alone. The content layer serves a showroom at the production stage only when its record
// is published (lib/content's publish gates), so the block is written at that stage alone, and never in review, where
// the records' facts are still being checked. A JSON-LD block is data, which the browser never runs, so the page
// policy's nonce is not needed; a "<" in it is escaped, so that no text can close the script element.
import type { ReactElement } from "react";
import { getSite, getStage, type ShowroomView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { getEnv } from "@/lib/env";
import { showroomStructuredData } from "./showroom-structured-data";

/** One JSON-LD block. */
export function JsonLd({ data }: { readonly data: Readonly<Record<string, unknown>> }): ReactElement {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />;
}

export async function ShowroomStructuredData({ room, locale }: { readonly room: ShowroomView; readonly locale: Locale }): Promise<ReactElement | null> {
  const origin = getEnv().SITE_URL;
  if (getStage() !== "production" || origin === null) return null;
  const site = await getSite(locale);
  return <JsonLd data={showroomStructuredData(room, site.company.name, origin)} />;
}
