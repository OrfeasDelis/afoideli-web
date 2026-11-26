import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { manrope } from "@/app/fonts";
import { Toast } from "@/components/ui/Toast";
import { ErrorContactProvider } from "@/components/site/ErrorContact";
import { routing } from "@/i18n/routing";
import { getErrorContact } from "@/lib/content";
import { assertBuiltStage } from "@/lib/stage-guard";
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

// Every page is rendered for its request, so that it can carry its response's nonce: Next.js puts the nonce from
// proxy.ts's policy on every script while it renders, and a page prerendered at build time would be sent without it, its
// inline payload blocked (lib/security/headers.ts). Measured on the production server on this machine (2026-11-19): time
// to first byte went from 3 to 5 ms to 8 to 18 ms (median of 40) on Home, two collection pages and two product pages, and
// pages are no longer cacheable (Cache-Control: private, no-store). Next.js enforces dynamicParams = false only for routes
// it prerendered, so an unlisted slug reaches its page, and each page's own lookup answers Not found (every dynamic
// route was tried with unknown and Object.prototype names, tests/prototype/collection-routing.test.tsx among them). The
// pages therefore no longer export dynamicParams (round 18): it decided nothing. generateStaticParams stays as each
// route's list of the slugs it knows, which the tests read; it prebuilds nothing while this is set.
export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // Round 17 (R-40): a server whose stage or preview switch is not its build's serves no page (lib/stage-guard.ts); it
  // should not have started (instrumentation.ts), and this fails closed should it run anyway.
  assertBuiltStage();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Round 17, wave 8 (BR-14): the showrooms' phones and the email, for the error page shown when the site's frame itself
  // fails (app/[locale]/error.tsx), read here above its boundary. It never throws, and it reads the records alone when the
  // content fails its check (lib/content, getErrorContact).
  const contact = await getErrorContact(locale);

  // The font variable belongs on <html>: --font-sans is declared on :root and reads it there (step 1.4).
  // div.ad-page is the only child of <body> and everything renders inside it: bundle.css removes the body margin
  // only around it and makes it the `page` container that every component's container rules query.
  // NextIntlClientProvider renders no element; it gives client components the page's language and messages (step 1.9).
  // The page's one toast closes .ad-page, as the system's pages end with tpl.toast; any client component raises it with
  // showToast (components/ui/behaviour).
  return (
    <html lang={locale} className={manrope.variable}>
      <body>
        <NextIntlClientProvider>
          <ErrorContactProvider contact={contact}>
            <div className="ad-page">
              {children}
              <Toast />
            </div>
          </ErrorContactProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
