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
// The site's one stylesheet: styles/index.css imports every sheet of styles/ in cascade order (the tokens, the base, the
// components, the chrome and the pages), for every page of the site and the component gallery alike.
import "@/styles/index.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Every page is rendered for its request, so that it can carry its response's nonce: Next.js puts the nonce from
// proxy.ts's policy on every script while it renders, and a page prerendered at build time would be sent without it, its
// inline payload blocked (lib/security/headers.ts). The cost, measured on a local production server (median of 40
// requests on Home, two collection pages and two product pages): a time to first byte of 8 to 18 ms, against 3 to 5 ms
// prerendered, and pages that cannot be cached (Cache-Control: private, no-store). No page exports dynamicParams:
// Next.js enforces dynamicParams = false only for the routes it prerendered, so it would decide nothing here. An
// unlisted slug reaches its page, whose own lookup answers Not found (tests/pages/collection-routing.test.tsx tries the
// names every object has; tests/app/route-exports.test.ts keeps dynamicParams out). generateStaticParams is each route's
// list of the slugs it knows, which the tests read; it prebuilds nothing while this is set.
export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // A server whose stage or preview switch is not its build's serves no page (lib/stage-guard.ts): it should not have
  // started (instrumentation.ts), and this fails closed should it run anyway.
  assertBuiltStage();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // The showrooms' phones and the email, for the error page shown when the site's frame itself fails
  // (app/[locale]/error.tsx), read here above its boundary. It never throws, and it reads the records alone when the
  // content fails its check (lib/content, getErrorContact).
  const contact = await getErrorContact(locale);

  // The font variable belongs on <html>: --font-sans is declared on :root (styles/tokens.css) and reads it there.
  // div.ad-page is the only child of <body> and everything renders inside it: styles/base.css makes it the page's text
  // root and the `page` container that every component's container rules query.
  // NextIntlClientProvider renders no element; it gives client components the page's language and messages.
  // The page's one toast is the last child of .ad-page, where the original design package's pages put theirs; any
  // client component raises it with showToast (components/ui/behaviour).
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
