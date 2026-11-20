import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteTranslator } from "@/components/prototype/messages";
import { pageLocale } from "@/components/prototype/page-locale";
import { titleMeta } from "@/components/prototype/page-titles";

// Every address no page answers lands here and is Not found, so the 404 renders inside the site's frame (not-found.tsx
// next to the layout). Pages that exist win over a catch-all, which has the lowest priority in the router.
// The title is given here as well: the page's own metadata is what the browser keeps once the page has loaded. A page
// that is not found names no canonical address and no language version.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return titleMeta(siteTranslator(locale, "site.notFound")("title"));
}

export default function UnknownPage(): never {
  notFound();
}
