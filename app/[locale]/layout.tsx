import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { manrope } from "@/app/fonts";
import { Toast } from "@/components/ds/Toast";
import { routing } from "@/i18n/routing";
// The three global stylesheets, imported once and in this order (SITE_PLAN.md 4.1): the tokens generated from
// tokens.json, the design system's bundle.css unchanged, then the site's own rules.
import "@/design-system/generated/tokens.css";
// The site's one added colour, the clay behind the request areas (DECISIONS.md, round 8 and 9).
import "@/design-system/site/tokens.css";
import "@/design-system/vendor/components/bundle.css";
import "@/styles/site.css";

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
  // div.ad-page is the only child of <body> and everything renders inside it: bundle.css removes the body margin
  // only around it and makes it the `page` container that every component's container rules query.
  // NextIntlClientProvider renders no element; it gives client components the page's language and messages (step 1.9).
  // The page's one toast closes .ad-page, as the system's pages end with tpl.toast; any client component raises it with
  // showToast (components/ds/behaviour).
  return (
    <html lang={locale} className={manrope.variable}>
      <body>
        <NextIntlClientProvider>
          <div className="ad-page">
            {children}
            <Toast />
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
