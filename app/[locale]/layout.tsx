import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { manrope } from "@/app/fonts";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // The font variable belongs on <html>: --font-sans is declared on :root and reads it there (step 1.4).
  return (
    <html lang={locale} className={manrope.variable}>
      <body>
        <div className="ad-page">{children}</div>
      </body>
    </html>
  );
}
