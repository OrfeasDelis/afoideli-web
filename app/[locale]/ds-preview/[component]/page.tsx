import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { ReactElement } from "react";
import { findPreview, PREVIEWS, type PreviewPageProps } from "@/components/ds-preview";
import { routing } from "@/i18n/routing";
import { isPreviewEnabled } from "@/lib/preview";
// The gallery's own scaffolding (its frames, state labels and demo rows), after the site's styles/index.css, which the
// locale layout loads for every page: the gallery shows the components as the site draws them.
import "@/styles/preview.css";

// A page of the component gallery, for development and review only: /ds-preview/<name> renders a page of
// components/ds-preview, one of the original design package's 24 component previews rebuilt from components/ui, or the
// overlays page; ../page.tsx is the index. In a build made with DS_PREVIEW off, and at the production stage
// (lib/preview.ts: the switch is the build's, whatever the server's environment), it lists no page and answers Not
// found, also for a page rendered on demand; it answers Not found for a name it has no page of too. It is never indexed.

interface PreviewRouteProps {
  readonly params: Promise<{ readonly locale: string; readonly component: string }>;
}

export function generateStaticParams(): { component: string }[] {
  return isPreviewEnabled() ? PREVIEWS.map(({ name }) => ({ component: name })) : [];
}

export async function generateMetadata({ params }: PreviewRouteProps): Promise<Metadata> {
  const { component } = await params;
  return { title: findPreview(component)?.title, robots: { index: false, follow: false } };
}

export default async function DsPreviewPage({ params }: PreviewRouteProps): Promise<ReactElement<PreviewPageProps>> {
  const { locale, component } = await params;
  const preview = isPreviewEnabled() ? findPreview(component) : undefined;
  if (preview === undefined || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { Page } = preview;
  return <Page locale={locale} />;
}
