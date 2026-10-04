// React output for the parity harness (SITE_PLAN.md 4.4, step 1.6): an element rendered to static markup inside
// next-intl, with the language and the messages the site uses. harness.ts re-exports renderReact and renderReactPage.
//
// The element renders inside <html><body>, as on a page (step 1.7): React moves what it hoists, such as the preload it
// adds for an image that loads eagerly, into <head>. Rendered alone, that <link> would land in front of the
// component's markup, where no page has it.
import { IntlErrorCode, NextIntlClientProvider, type IntlError } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import elMessages from "../../messages/el.json";
import enMessages from "../../messages/en.json";
import type { Lang } from "../fixtures/system-bundle.ts";

/** The site's messages in each language, as the site loads them (i18n/request.ts); tests read expected strings here. */
export const MESSAGES = { el: elMessages, en: enMessages } as const;
const DOCUMENT = /^<html[^>]*><head>([\s\S]*?)<\/head><body>([\s\S]*)<\/body><\/html>$/;

/** React's markup of one page: what it hoisted into <head>, and the body, which holds the element's own markup. */
export interface ReactPage {
  readonly head: string;
  readonly body: string;
}

/**
 * Fails the render on any next-intl error but an environment fallback. use-intl reports a missing time zone once, on
 * the first translation rendered on a server; the site's i18n/request.ts sets none either, and the warning changes
 * no markup unless dates are formatted.
 */
function failOnIntlError(error: IntlError): void {
  if (error.code === IntlErrorCode.ENVIRONMENT_FALLBACK) return;
  throw error;
}

export interface TestIntlProviderProps {
  readonly locale: Lang;
  readonly children?: ReactNode;
}

/**
 * next-intl's provider as the site's layout gives it to the components (app/[locale]/layout.tsx): the language and
 * messages/<locale>.json. A missing or malformed message throws instead of rendering its key. The behaviour tests of
 * step 1.9 render client components inside it too (tests/behaviour/render-client.tsx).
 */
export function TestIntlProvider({ locale, children }: TestIntlProviderProps): ReactElement {
  return (
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} onError={failOnIntlError}>
      {children}
    </NextIntlClientProvider>
  );
}

/**
 * Renders a React element as the body of a page, to static markup inside NextIntlClientProvider, with the language and
 * the messages/<locale>.json the site uses, so that ported components read their strings with useTranslations as they
 * will on the site. A missing or malformed message throws instead of rendering its key.
 */
export function renderReactPage(element: ReactElement, { locale }: { readonly locale: Lang }): ReactPage {
  const html = renderToStaticMarkup(
    <html lang={locale}>
      <body>
        <TestIntlProvider locale={locale}>{element}</TestIntlProvider>
      </body>
    </html>,
  );
  const page = DOCUMENT.exec(html);
  if (!page) throw new Error(`React did not render one document: ${html.slice(0, 120)}`);
  return { head: page[1], body: page[2] };
}

/** The element's own markup, as renderReactPage renders it into a page's body. */
export function renderReact(element: ReactElement, options: { readonly locale: Lang }): string {
  return renderReactPage(element, options).body;
}
