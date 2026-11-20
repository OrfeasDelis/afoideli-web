import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { siteTranslator } from "@/components/prototype/messages";
import { NotFoundView } from "@/components/prototype/NotFoundView";
import { titleMeta } from "@/components/prototype/page-titles";
import { asLocale } from "@/components/site/i18n";
import { getSite } from "@/lib/content";

// Not found, inside the site's frame, in the language of the address asked for (the request's, which next-intl's middleware
// reads from the address): it names no canonical address and no language version.
export async function generateMetadata(): Promise<Metadata> {
  const locale = asLocale(await getLocale());
  return titleMeta(siteTranslator(locale, "site.notFound")("title"));
}

export default async function NotFound() {
  const locale = asLocale(await getLocale());
  const site = await getSite(locale);
  return <NotFoundView assist={site.assist} />;
}
