import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { GridDraftView } from "@/components/pages/drafts/GridDraftView";
import { pageLocale } from "@/components/pages/page-locale";

// DRAFT (branch experiment/quadro-grid): a listing in the manner of quadrodesign.it/en/bathroom, a large title and a
// short line, a quiet control row and a picture grid whose density the visitor sets with «+» and «−». Kept out of
// every menu and never indexed; the branch is discarded if the owner does not take it.
export const metadata: Metadata = { title: "Draft · grid", robots: { index: false, follow: false } };

type DraftProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const one = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

export default async function GridDraftPage({ params, searchParams }: DraftProps) {
  const locale = pageLocale((await params).locale);
  setRequestLocale(locale);
  const query = await searchParams;
  return <GridDraftView locale={locale} family={one(query.f)} view={one(query.v)} brand={one(query.b)} />;
}
