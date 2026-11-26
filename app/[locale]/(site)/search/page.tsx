import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { siteTranslator } from "@/components/pages/messages";
import { pageHref } from "@/components/pages/nav";
import { pageLocale } from "@/components/pages/page-locale";
import { pageMeta } from "@/components/pages/page-titles";
import { readQuery, searchResults } from "@/components/pages/search-results";
import { SearchResultsView } from "@/components/pages/SearchResultsView";

// The search's results page (BR-02, wave 8): every match of ?q=…, matched on the server from the same document the header's
// field loads (components/pages/search-results.ts). A page of results is never indexed, whatever the stage.
type SearchProps = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ params }: Pick<SearchProps, "params">): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  return { ...pageMeta(siteTranslator(locale, "ds")("search"), pageHref("search", "el"), locale), robots: { index: false, follow: false } };
}

export default async function SearchPage({ params, searchParams }: SearchProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const results = await searchResults(locale, readQuery((await searchParams).q));
  return <SearchResultsView results={results} />;
}
