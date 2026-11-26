import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { ReactElement } from "react";
import { PreviewIndex, type PreviewPageProps } from "@/components/ds-preview";
import { routing } from "@/i18n/routing";
import { isPreviewEnabled } from "@/lib/preview";
// The gallery's own scaffolding (its frames, state labels and demo rows), after the site's styles/index.css, which the
// locale layout loads for every page: the gallery shows the components as the site draws them.
import "@/styles/preview.css";

// The component gallery's index, /ds-preview and /en/ds-preview: a link to every page of the gallery, for development
// and review only. In a build made with DS_PREVIEW off, and at the production stage (lib/preview.ts: the switch is the
// build's, whatever the server's environment), it answers Not found, as every page of the gallery does. It is never
// indexed.

interface PreviewIndexRouteProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Design system previews", robots: { index: false, follow: false } };
}

export default async function DsPreviewIndexPage({ params }: PreviewIndexRouteProps): Promise<ReactElement<PreviewPageProps>> {
  const { locale } = await params;
  if (!isPreviewEnabled() || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <PreviewIndex locale={locale} />;
}
