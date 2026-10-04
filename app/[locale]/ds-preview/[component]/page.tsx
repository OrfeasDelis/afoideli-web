import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { ReactElement } from "react";
import { findPreview, PREVIEWS, type PreviewPageProps } from "@/components/ds-preview";
import { routing } from "@/i18n/routing";
import { isPreviewEnabled } from "@/lib/preview";

// The preview route (SITE_PLAN.md 4.2 and 4.3), for development and review only: /ds-preview/<name> renders a page of
// components/ds-preview. While DS_PREVIEW is off (lib/preview.ts) it lists no page and answers Not found; it answers
// Not found for a name it has no page of too. It is never indexed. Step 1.10 completes it with the system's previews.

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
